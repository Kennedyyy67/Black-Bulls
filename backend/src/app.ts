/**
 * The GovPath API as an Express app with no listener, so it runs both as a local
 * server (src/server.ts) and as a Vercel Function (api/index.ts).
 */
import express, { type NextFunction, type Request, type RequestHandler, type Response } from "express";
import cookieParser from "cookie-parser";
import { SERVICES, CATEGORY_LABELS } from "./data/services.js";
import { DISTRICTS } from "./data/barangays.js";
import type { Office } from "./data/types.js";
import { ask } from "./lib/answer.js";
import { allOffices, officeById, serviceById, serviceDTO } from "./lib/directory.js";
import { commuteRoute } from "./lib/commute.js";
import { JEEPNEY_ROUTES } from "./data/jeepney-routes.js";
import { route, type Mode } from "./lib/routing.js";
import { currentWeather } from "./lib/weather.js";
import { audit, ConflictError, db, refresh, save, storageMode } from "./lib/store.js";
import {
  clearSession,
  createUser,
  EmailTakenError,
  checkLogin,
  ensureAdmin,
  findUserByEmail,
  issueSession,
  publicUser,
  rateLimit,
  requireAdmin,
  requireUser,
  sessionMiddleware,
} from "./lib/auth.js";

/**
 * Wrap an async handler: forward errors to Express (v4 doesn't), and when a save
 * loses a race with another instance, reload the data and run the handler once more.
 */
function ah(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(async (err) => {
      if (err instanceof ConflictError && !res.headersSent) {
        try {
          await refresh();
          await fn(req, res, next);
          return;
        } catch (again) {
          return next(again);
        }
      }
      next(err);
    });
  };
}

/** one-time boot (load data, seed admin); retried on the next request if it fails */
let booting: Promise<void> | null = null;
function boot(): Promise<void> {
  booting ??= (async () => {
    if ((process.env.VERCEL || process.env.NODE_ENV === "production") && !process.env.GOVPATH_SESSION_SECRET) {
      console.warn("[auth] GOVPATH_SESSION_SECRET is not set — sessions are signed with a key stored in the database.");
    }
    await refresh();
    await ensureAdmin();
  })().catch((err) => {
    booting = null;
    throw err;
  });
  return booting;
}

export const app = express();

app.disable("x-powered-by");
// behind Vercel's edge the client IP arrives in X-Forwarded-For; locally only trust the Vite proxy
app.set("trust proxy", process.env.VERCEL ? true : "loopback");
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());

const api = express.Router();

// make every request see the latest shared data (a 304 round-trip when unchanged).
// Reads (and /ask, which only reads) keep working from the last data this instance saw when storage is down;
// writes still fail, so nothing is saved against stale data.
let storageDownUntil = 0;
api.use(
  ah(async (req, _res, next) => {
    const readOnly = req.method === "GET" || req.path === "/ask";
    if (readOnly && Date.now() < storageDownUntil) return next(); // don't make every read wait for the same timeout
    try {
      await boot();
      if (req.path !== "/route" && req.path !== "/health" && req.path !== "/weather") await refresh();
    } catch (err) {
      if (!readOnly) throw err;
      storageDownUntil = Date.now() + 15_000;
      console.warn(`[store] storage unavailable, serving the last known data (${(err as Error).message})`);
    }
    next();
  }),
);
api.use(sessionMiddleware);

// ── Public: directory, services, Q&A, routing ────────────────────────────────

api.get("/health", (_req, res) => {
  res.json({ ok: true, services: SERVICES.length, offices: allOffices().length, jeepneyRoutes: JEEPNEY_ROUTES.length, storage: storageMode });
});

api.get("/services", (_req, res) => {
  res.json({ categories: CATEGORY_LABELS, services: SERVICES.map(serviceDTO) });
});

api.get("/services/:id", (req, res) => {
  const s = serviceById(req.params.id);
  if (!s) return void res.status(404).json({ error: "No service with that id." });
  res.json({ service: serviceDTO(s), office: officeById(s.officeId) });
});

api.get("/offices", (_req, res) => {
  res.json({ districts: DISTRICTS, offices: allOffices() });
});

// generous per-IP limits: a venue's shared Wi-Fi puts many people behind one address
const askLimit = rateLimit(240, 60_000, "Too many questions at once. Please wait a minute and try again.");
const routeLimit = rateLimit(90, 60_000, "Too many route requests. Please wait a minute and try again.");

api.post("/ask", askLimit, (req, res) => {
  const question = typeof req.body?.question === "string" ? req.body.question.slice(0, 500) : "";
  if (!question.trim()) return void res.status(400).json({ error: "Type a question first." });
  const lastServiceId = typeof req.body?.lastServiceId === "string" ? req.body.lastServiceId : null;
  const barangayId = typeof req.body?.barangayId === "string" ? req.body.barangayId : null;
  const lang = req.body?.language;
  const language = lang === "en" || lang === "fil" || lang === "hil" ? lang : null;
  const reply = ask({ question, lastServiceId, barangayId, language });
  // The same reply's words in all three languages, so the page can switch an answer already on screen
  // when the reader changes language. Language only picks the wording, never the matched service.
  const each = (l: "en" | "fil" | "hil") => (l === reply.language ? reply : ask({ question, lastServiceId, barangayId, language: l }));
  const all = { en: each("en"), fil: each("fil"), hil: each("hil") };
  res.json({
    ...reply,
    intros: { en: all.en.intro, fil: all.fil.intro, hil: all.hil.intro },
    ...(reply.type !== "answer" && {
      suggestionsBy: Object.fromEntries(Object.entries(all).map(([l, r]) => [l, r.type === "answer" ? [] : r.suggestions])),
    }),
  });
});

function parsePoint(v: unknown): [number, number] | null {
  if (typeof v !== "string") return null;
  const [a, b] = v.split(",").map(Number);
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 90 || Math.abs(b) > 180) return null;
  return [a, b];
}

api.get(
  "/route",
  routeLimit,
  ah(async (req, res) => {
    const from = parsePoint(req.query.from);
    const to = parsePoint(req.query.to);
    const mode: Mode = req.query.mode === "foot" || req.query.mode === "commute" ? req.query.mode : "car";
    if (!from || !to) return void res.status(400).json({ error: "Expected from=lat,lng and to=lat,lng." });
    if (mode === "commute") {
      if (Math.hypot((from[0] - to[0]) * 110_600, (from[1] - to[1]) * 109_300) < 30)
        return void res.status(400).json({ error: "You're already at the office." });
      const ride = commuteRoute(from, to);
      if (!ride)
        return void res.status(404).json({
          error: "No mapped jeepney route links these two places within walking distance. Try Car or Walk.",
        });
      return void res.json(ride);
    }
    res.json(await route(from, to, mode));
  }),
);

api.get(
  "/weather",
  ah(async (_req, res) => {
    res.json(await currentWeather());
  }),
);

// ── Accounts ─────────────────────────────────────────────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const authLimit = rateLimit(12, 60_000);

api.get("/auth/me", (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
});

api.post(
  "/auth/signup",
  authLimit,
  ah(async (req, res) => {
    const email = String(req.body?.email ?? "").trim();
    const password = String(req.body?.password ?? "");
    if (email.length > 254 || !EMAIL_RE.test(email)) return void res.status(400).json({ error: "Enter a valid email address.", field: "email" });
    if (password.length < 8)
      return void res.status(400).json({ error: "Use at least 8 characters for your password.", field: "password" });
    // bcrypt reads only the first 72 bytes, so a longer password would silently match any password that starts the same
    if (Buffer.byteLength(password) > 72)
      return void res.status(400).json({ error: "Use at most 72 characters for your password (fewer if it has accents or symbols).", field: "password" });
    if (findUserByEmail(email))
      return void res.status(409).json({ error: "An account with this email already exists. Log in instead.", field: "email" });
    let user;
    try {
      user = await createUser(email, password);
    } catch (err) {
      if (err instanceof EmailTakenError)
        return void res.status(409).json({ error: "An account with this email already exists. Log in instead.", field: "email" });
      throw err;
    }
    issueSession(res, user);
    res.status(201).json({ user: publicUser(user) });
  }),
);

api.post(
  "/auth/login",
  authLimit,
  ah(async (req, res) => {
    const email = String(req.body?.email ?? "").trim();
    const password = String(req.body?.password ?? "");
    const user = await checkLogin(email, password);
    if (!user) return void res.status(401).json({ error: "That email and password don't match an account." });
    issueSession(res, user);
    res.json({ user: publicUser(user) });
  }),
);

// Signing out ends the session everywhere, not just in this browser: a copied cookie stops working too.
// The cookie is cleared only once that is saved, so a failed sign-out leaves the person visibly signed in.
api.post(
  "/auth/logout",
  ah(async (req, res) => {
    // looked up again: a save conflict reloads the data and runs this a second time
    const user = req.user && db.users.find((u) => u.id === req.user!.id);
    if (user) {
      user.sessionVersion = (user.sessionVersion ?? 0) + 1;
      await save();
    }
    clearSession(res);
    res.json({ ok: true });
  }),
);

// ── Saved checklist (signed-in only) ─────────────────────────────────────────

function checklistFor(userId: string) {
  return (db.checklists[userId] ??= []);
}

/** a barangay hall id that exists, otherwise null (the client's value is never stored as-is) */
function knownHall(v: unknown): string | null {
  return typeof v === "string" && officeById(v)?.kind === "barangay" ? v : null;
}

function checklistView(userId: string) {
  return checklistFor(userId)
    .map((item) => {
      const s = serviceById(item.serviceId);
      if (!s) return null;
      const office = s.officeId === "barangay" ? officeById(item.barangayId ?? null) : officeById(s.officeId);
      return { ...item, service: serviceDTO(s), office };
    })
    .filter(Boolean);
}

api.get("/checklist", requireUser, (req, res) => {
  res.json({ items: checklistView(req.user!.id) });
});

api.post(
  "/checklist",
  requireUser,
  ah(async (req, res) => {
    const serviceId = String(req.body?.serviceId ?? "");
    if (!serviceById(serviceId)) return void res.status(400).json({ error: "Unknown service." });
    const list = checklistFor(req.user!.id);
    const barangayId = knownHall(req.body?.barangayId);
    const existing = list.find((i) => i.serviceId === serviceId);
    if (existing) {
      if (barangayId) existing.barangayId = barangayId;
    } else {
      list.unshift({ serviceId, checked: [], barangayId, addedAt: new Date().toISOString() });
    }
    await save();
    res.status(existing ? 200 : 201).json({ items: checklistView(req.user!.id) });
  }),
);

api.patch(
  "/checklist/:serviceId",
  requireUser,
  ah(async (req, res) => {
    const list = checklistFor(req.user!.id);
    const item = list.find((i) => i.serviceId === req.params.serviceId);
    if (!item) return void res.status(404).json({ error: "That service isn't on your checklist." });
    const s = serviceById(item.serviceId)!;
    if (Array.isArray(req.body?.checked)) {
      const valid = new Set(s.requirements.map((r) => r.label));
      item.checked = (req.body.checked as unknown[]).filter((x): x is string => typeof x === "string" && valid.has(x));
    }
    if (typeof req.body?.barangayId === "string" || req.body?.barangayId === null) item.barangayId = knownHall(req.body.barangayId);
    await save();
    res.json({ items: checklistView(req.user!.id) });
  }),
);

api.delete(
  "/checklist/:serviceId",
  requireUser,
  ah(async (req, res) => {
    db.checklists[req.user!.id] = checklistFor(req.user!.id).filter((i) => i.serviceId !== req.params.serviceId);
    await save();
    res.json({ items: checklistView(req.user!.id) });
  }),
);

// ── Admin: office data ───────────────────────────────────────────────────────

/** a pin outside this box is almost always a typo or swapped coordinates (the city is about 10.65–10.78, 122.48–122.63) */
const IloiloArea = { lat: [10.4, 11.0], lng: [122.3, 122.9] } as const;

const EDITABLE: Array<keyof Office> =["name", "shortName", "address", "phone", "lat", "lng", "note", "lastVerified"];

api.get("/admin/overview", requireAdmin, (_req, res) => {
  res.json({
    offices: allOffices(),
    services: SERVICES.map(serviceDTO),
    users: db.users.length,
    audit: db.audit.slice(0, 25),
  });
});

api.patch(
  "/admin/offices/:id",
  requireAdmin,
  ah(async (req, res) => {
    const office = officeById(req.params.id);
    if (!office) return void res.status(404).json({ error: "No office with that id." });
    const patch: Partial<Office> = {};
    for (const key of EDITABLE) {
      if (!(key in (req.body ?? {}))) continue;
      const v = req.body[key];
      if (key === "lat" || key === "lng") {
        const n = Number(v);
        const [lo, hi] = key === "lat" ? IloiloArea.lat : IloiloArea.lng;
        const name = key === "lat" ? "Latitude" : "Longitude";
        if (v === null || v === "" || !Number.isFinite(n))
          return void res.status(400).json({ error: `${name} must be a number.`, field: key });
        if (n < lo || n > hi)
          return void res.status(400).json({ error: `${name} must be between ${lo} and ${hi} (the Iloilo area). Check it isn't swapped or mistyped.`, field: key });
        (patch as Record<string, unknown>)[key] = n;
      } else if (key === "lastVerified") {
        if (v !== null && !/^\d{4}-\d{2}-\d{2}$/.test(String(v)))
          return void res.status(400).json({ error: "Use a YYYY-MM-DD date.", field: key });
        patch.lastVerified = v;
      } else {
        const s = String(v ?? "").trim();
        if ((key === "name" || key === "address") && !s)
          return void res.status(400).json({ error: "This field can't be empty.", field: key });
        (patch as Record<string, unknown>)[key] = s.slice(0, 400);
      }
    }
    // a pin sent back unchanged (an edit to some other field) keeps its status; only a pin that really moved is approximate again
    const moved = (patch.lat !== undefined && patch.lat !== office.lat) || (patch.lng !== undefined && patch.lng !== office.lng);
    if (moved) patch.coordSource = "approximate";
    else {
      delete patch.lat;
      delete patch.lng;
    }
    db.officeOverrides[office.id] = { ...(db.officeOverrides[office.id] ?? {}), ...patch };
    audit(req.user!.email, "office.update", office.id);
    await save();
    res.json({ office: officeById(office.id) });
  }),
);

api.post(
  "/admin/services/:id/verify",
  requireAdmin,
  ah(async (req, res) => {
    const s = serviceById(req.params.id);
    if (!s) return void res.status(404).json({ error: "No service with that id." });
    const date = new Date().toISOString().slice(0, 10);
    db.serviceVerifications[s.id] = { date, by: req.user!.email };
    audit(req.user!.email, "service.verify", s.id);
    await save();
    res.json({ service: serviceDTO(s) });
  }),
);

app.use("/api", api);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found." }));

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  // a body the parser rejects (broken JSON, over the size limit) is the caller's mistake, not a server fault
  const status = (err as { status?: number }).status;
  if (status && status >= 400 && status < 500) {
    res.status(status).json({ error: status === 413 ? "That request is too large." : "That request could not be read. Check what you sent." });
    return;
  }
  console.error(err);
  if (err instanceof ConflictError) {
    res.status(409).json({ error: err.message });
    return;
  }
  res.status(500).json({ error: "Something went wrong on our side. Please try again." });
});

export default app;
