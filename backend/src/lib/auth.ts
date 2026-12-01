import type { NextFunction, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { audit, db, save, sessionSecret, type User } from "./store.js";

export const COOKIE = "gp_session";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export interface PublicUser {
  id: string;
  email: string;
  role: User["role"];
}

export function publicUser(u: User): PublicUser {
  return { id: u.id, email: u.email, role: u.role };
}

export function findUserByEmail(email: string): User | undefined {
  const e = email.trim().toLowerCase();
  return db.users.find((u) => u.email === e);
}

export async function createUser(email: string, password: string, role: User["role"] = "resident"): Promise<User> {
  const user: User = {
    id: randomUUID(),
    email: email.trim().toLowerCase(),
    passwordHash: await bcrypt.hash(password, 10),
    role,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  db.checklists[user.id] = [];
  audit(user.email, "account.create", user.id);
  await save();
  return user;
}

export async function verifyPassword(user: User, password: string): Promise<boolean> {
  return bcrypt.compare(password, user.passwordHash);
}

export function issueSession(res: Response, user: User): void {
  const token = jwt.sign({ sub: user.id }, sessionSecret(), { expiresIn: "30d" });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: (process.env.NODE_ENV === "production" || !!process.env.VERCEL) && process.env.GOVPATH_INSECURE_COOKIE !== "1",
    maxAge: MAX_AGE_MS,
    path: "/",
  });
}

export function clearSession(res: Response): void {
  res.clearCookie(COOKIE, { path: "/" });
}

declare module "express-serve-static-core" {
  interface Request {
    user?: User;
  }
}

/** attaches req.user when a valid session cookie is present; never rejects */
export function sessionMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try {
      const payload = jwt.verify(token, sessionSecret()) as { sub: string };
      req.user = db.users.find((u) => u.id === payload.sub);
    } catch {
      /* expired or tampered — treat as anonymous */
    }
  }
  next();
}

export function requireUser(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: "Sign in to use your saved checklist." });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: "Sign in as an admin to manage office data." });
    return;
  }
  if (req.user.role !== "admin") {
    res.status(403).json({ error: "This account doesn't have admin access." });
    return;
  }
  next();
}

/** in-memory fixed-window limiter for the auth endpoints */
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(max: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const h = hits.get(key);
    if (!h || h.reset < now) {
      hits.set(key, { n: 1, reset: now + windowMs });
      return next();
    }
    if (++h.n > max) {
      res.status(429).json({ error: "Too many attempts. Please wait a minute and try again." });
      return;
    }
    next();
  };
}

/**
 * Seed one admin so office data can be managed out of the box.
 * Locally a documented demo password is used; in production (Vercel or NODE_ENV=production)
 * an admin is only created when GOVPATH_ADMIN_PASSWORD is set, so no public default exists.
 */
export async function ensureAdmin(): Promise<void> {
  if (db.users.some((u) => u.role === "admin")) return;
  const email = process.env.GOVPATH_ADMIN_EMAIL ?? "admin@govpath.local";
  const production = !!process.env.VERCEL || process.env.NODE_ENV === "production";
  const password = process.env.GOVPATH_ADMIN_PASSWORD ?? (production ? null : "govpath-admin-2027");
  if (!password) {
    console.warn("[auth] GOVPATH_ADMIN_PASSWORD is not set — no admin account was created.");
    return;
  }
  if (findUserByEmail(email)) return;
  await createUser(email, password, "admin");
  console.log(`[auth] seeded admin account ${email} (set GOVPATH_ADMIN_PASSWORD to change the default)`);
}
