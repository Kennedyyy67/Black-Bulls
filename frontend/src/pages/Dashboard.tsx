import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnswerCard, checklistDone, requiredProgress, type AnswerData } from "../components/AnswerCard";
import { SignInSheet } from "../components/auth/SignInSheet";
import { ChatSettings } from "../components/ChatSettings";
import { BriefAnswer, BRIEF_INTENTS } from "../components/BriefAnswer";
import { Icon, Spinner } from "../components/Icon";
import { LogoMark } from "../components/Logo";
import { OfficeMap, type MapLayers } from "../components/OfficeMap";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { GuideChooser, GuideResume, GuideSheet, GUIDE_STEPS, guideOffice, type AnswerView, type GuideProgress } from "../components/guide";
import { api, ApiError } from "../lib/api";
import {
  ILOILO_CENTER,
  LANGUAGE_NAME,
  SAMPLE_START,
  coordLabel,
  formatDate,
  formatDistance,
  formatDuration,
  hasPin,
  haversine,
} from "../lib/format";
import { NEED_LABEL, suggestProviders } from "../lib/providers";
import { useMediaQuery } from "../lib/useMediaQuery";
import { useSession } from "../lib/session";
import { useToast } from "../lib/toast";
import { motionReduced, useChatSettings } from "../lib/chatSettings";
import { fill, replyText, useChatText, type ReplyText } from "../lib/chatStrings";
import { useLanguage } from "../lib/i18n";
import type { ChecklistItem, Language, Office, RouteResult, TravelMode } from "../lib/types";
import "../styles/ask.css";

type Msg =
  | { id: string; role: "user"; text: string }
  | {
      id: string;
      role: "bot";
      kind: "text";
      text: string;
      suggestions?: string[];
      tone?: "warn" | "error";
      retry?: string;
      took?: number;
      fresh?: boolean;
    }
  | {
      id: string;
      role: "bot";
      kind: "answer";
      intro: string;
      language: Language;
      data: AnswerData;
      /** requirement labels ticked as ready; routing to the office waits until all are */
      ready?: string[];
      /** how the answer is shown; answers saved before the guide existed have none and show in full */
      view?: AnswerView;
      guide?: GuideProgress;
      took?: number;
      fresh?: boolean;
    }
  | { id: string; role: "bot"; kind: "typing"; lines?: string[] };
type AnswerMsg = Extract<Msg, { kind: "answer" }>;

interface Start {
  point: [number, number];
  label: string;
  kind: "gps" | "sample" | "picked";
}

interface RouteState {
  status: "idle" | "loading" | "ready";
  result?: RouteResult;
  officeId?: string;
}

/** Starter questions in all three languages residents use; the label carries the category colour instead of an icon. */
const STARTERS: Array<{ q: string; cat: string; tone: string; lang: string }> = [
  { q: "Paano mag-apply ng barangay clearance para sa personal use?", cat: "Barangay", tone: "barangay", lang: "Filipino" },
  { q: "Pila ang bayad sa PSA birth certificate?", cat: "Civil records", tone: "civil", lang: "Hiligaynon" },
  { q: "NBI clearance for first-time jobseekers", cat: "NBI", tone: "nbi", lang: "English" },
  { q: "Ano ang kailangan para sa student permit?", cat: "LTO", tone: "lto", lang: "Filipino" },
];
const MORE: Array<[string, string]> = [
  ["Cedula", "Diin makuha ang cedula?"],
  ["Business permit", "How do I renew my business permit?"],
  ["CENOMAR", "What do I need for a CENOMAR?"],
  ["PhilHealth", "How do I register for PhilHealth?"],
  ["SSS number", "How do I get an SSS number?"],
];

/** Next questions offered under an answer. Each names its service, so it resolves without the previous turn. */
const FOLLOW: Record<string, string[]> = {
  "psa-birth-certificate": ["Can I get a PSA birth certificate online?", "How much is a CENOMAR?"],
  "psa-cenomar": ["How much is a PSA birth certificate?", "How do I get a digital national ID?"],
  "iloilo-barangay-clearance-personal": ["Barangay certification for first-time jobseekers", "NBI clearance for first-time jobseekers"],
  "iloilo-barangay-certification-first-time-jobseeker": ["NBI clearance for first-time jobseekers", "How do I register for SSS?"],
  "nbi-clearance-first-time-jobseeker": ["Barangay certification for first-time jobseekers", "How much is a PSA birth certificate?"],
  "nbi-clearance-regular": ["NBI clearance for first-time jobseekers", "Barangay clearance requirements"],
  "lto-student-driver-permit": ["How do I get a non-professional driver's license?", "Diin makuha ang cedula?"],
  "lto-non-professional-driver-license": ["Professional driver's license requirements", "Ano ang kailangan para sa student permit?"],
  "lto-professional-driver-license": ["How do I get a non-professional driver's license?", "Regular NBI clearance requirements"],
  "iloilo-ctc-individual": ["How do I renew my business permit?", "Barangay clearance requirements"],
  "iloilo-business-permit-new": ["Register a business name with DTI", "Diin makuha ang cedula?"],
  "iloilo-business-permit-renewal": ["New business permit requirements", "Diin makuha ang cedula?"],
  "dti-business-name-registration-sole-proprietor": ["New business permit requirements", "How do I register for SSS?"],
  "philsys-digital-national-id": ["Replace a damaged national ID", "How do I register for PhilHealth?"],
  "philsys-national-id-replacement-damaged": ["How do I get a digital national ID?", "How much is a PSA birth certificate?"],
  "philhealth-membership-registration": ["How do I update my PhilHealth records?", "How do I register for SSS?"],
  "philhealth-member-data-update": ["How do I register for PhilHealth?", "How do I get a UMID card?"],
  "sss-membership-registration": ["How do I get a UMID card?", "How do I register for PhilHealth?"],
  "sss-umid-card-service": ["How do I register for SSS?", "How do I update my PhilHealth records?"],
};

/**
 * What the thinking row says. It opens on a neutral line; the API replies well before that line
 * is done, so the rest is picked to fit the reply: small talk doesn't pretend to search for offices.
 */
/** the status lines the thinking row plays, in the reply's language */
function thinkLines(r: ReplyText) {
  return {
    answer: [r.reading, r.searching, r.matching, r.checking],
    record: [r.reading, r.opening, r.checking],
    smalltalk: [r.reading, r.writing],
    nomatch: [r.reading, r.searching, r.noGuess],
    error: [r.reading],
  };
}

// The thinking row always plays out in full, however fast the reply comes back:
// every status line gets its turn, and the reply lands only at the end of a route-mark loop.
const STEP_MS = 700; // time each status line stays up
const MARK_LOOP_MS = 1400; // one loop of the route mark; keep in step with --ask-mark-loop in ask.css

const CHAT_KEY = "gp_chat_v1";
const BRGY_KEY = "gp_barangay";
const uid = () => Math.random().toString(36).slice(2, 10);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reduceMotion = motionReduced;

/** Waits until every status line has shown and the mark's loop is done; returns how long the reply took, in seconds. */
async function settle(t0: number, lines: readonly string[]): Promise<number> {
  const elapsed = performance.now() - t0;
  const MIN_THINK_MS = lines.length * STEP_MS;
  // past the minimum, wait for the loop in progress to finish rather than cutting it off
  const target = reduceMotion() ? 0 : Math.ceil(Math.max(MIN_THINK_MS, elapsed) / MARK_LOOP_MS) * MARK_LOOP_MS;
  const left = target - elapsed;
  if (left > 0) await wait(left);
  return Math.round((performance.now() - t0) / 100) / 10;
}

/** Runs fn now, or once the landing → chat loader (html.ask-intro) has lifted. */
function whenIntroDone(fn: () => void) {
  const root = document.documentElement;
  if (!root.classList.contains("ask-intro")) return fn();
  const mo = new MutationObserver(() => {
    if (root.classList.contains("ask-intro")) return;
    mo.disconnect();
    fn();
  });
  mo.observe(root, { attributes: true, attributeFilter: ["class"] });
}

/** Greets by the resident's own clock: morning 5–11, afternoon 12–5 pm, evening from 6 pm until 5 am. */
function greeting(now = new Date()): "morning" | "afternoon" | "evening" {
  const h = now.getHours();
  return h >= 5 && h < 12 ? "morning" : h >= 12 && h < 18 ? "afternoon" : "evening";
}

/** The greeting, kept current if the page stays open across the hour. */
function useGreeting() {
  const [text, setText] = useState(() => greeting());
  useEffect(() => {
    const id = window.setInterval(() => setText(greeting()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return text;
}

/** Real questions the placeholder cycles through on the start screen, to show what can be asked. */
const PLACEHOLDERS = [
  "Ask about a requirement, fee, or office",
  "e.g. Pila ang cedula?",
  "e.g. What do I need for an NBI clearance?",
  "e.g. Paano kumuha ng barangay clearance?",
  "e.g. Where do I renew my business permit?",
];
const PLACEHOLDER_MS = 3200;

function loadChat(): { msgs: Msg[]; activeId: string | null; lastServiceId: string | null } {
  try {
    const raw = sessionStorage.getItem(CHAT_KEY);
    if (raw) {
      const v = JSON.parse(raw);
      // the old build stored a greeting bubble; the start screen replaces it
      if (Array.isArray(v.msgs)) return { ...v, msgs: v.msgs.filter((m: Msg) => m.id !== "greeting") };
    }
  } catch {
    /* ignore */
  }
  return { msgs: [], activeId: null, lastServiceId: null };
}

function locate(): Promise<[number, number]> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("unsupported"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve([p.coords.latitude, p.coords.longitude]),
      (e) => reject(e),
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 },
    );
  });
}

/** GovPath's thinking mark: a route that draws itself from a dot to a pin. */
function RouteMark() {
  return (
    <span className="ask-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path className="ask-mark-trail" d="M5 18C9 18 9 12 12 12S15 6 19 6" />
        <circle className="ask-mark-start" cx="5" cy="18" r="2.5" />
        <circle className="ask-mark-end" cx="19" cy="6" r="2.9" />
      </svg>
    </span>
  );
}

function Thinking({ lines }: { lines: string[] }) {
  const [i, setI] = useState(0);
  const last = useRef(lines.length - 1);
  last.current = lines.length - 1;
  useEffect(() => {
    // steps through the lines, holding on the last one if the reply is slow
    const t = setInterval(() => setI((x) => Math.min(x + 1, last.current)), STEP_MS);
    return () => clearInterval(t);
  }, []);
  const at = Math.min(i, lines.length - 1);
  return (
    <div className="ask-who is-thinking" role="status">
      <span className="sr-only">GovPath is thinking</span>
      <span className="ask-ic">
        <RouteMark />
      </span>
      <span className="ask-status" aria-hidden="true">
        {lines.slice(Math.max(0, at - 1), at + 1).map((line, n, arr) => (
          <span key={line} className={`ask-line ${n < arr.length - 1 ? "is-out" : ""}`}>
            <span className="ask-shimmer">{line}…</span>
          </span>
        ))}
      </span>
    </div>
  );
}

/** Header over every reply. On a new reply the thinking mark turns into the avatar. */
function BotHead({ fresh, note }: { fresh?: boolean; note: string }) {
  return (
    <div className={`ask-who ${fresh ? "is-arriving" : ""}`}>
      <span className="ask-ic">
        <RouteMark />
        <LogoMark size={30} className="ask-avatar" />
      </span>
      <span className="ask-status">
        <span className="ask-line">
          <strong>GovPath</strong> <small>· {note}</small>
        </span>
      </span>
    </div>
  );
}

/** Splits text into words so a new reply can fade in as if it is being written. */
function Stream({ text, fresh }: { text: string; fresh?: boolean }) {
  if (!fresh) return <>{text}</>;
  return (
    <>
      {text.split(/(\s+)/).map((w, i) =>
        /^\s+$/.test(w) ? w : (
          <span key={i} className="ask-word" style={{ "--i": i / 2 } as React.CSSProperties}>
            {w}
          </span>
        ),
      )}
    </>
  );
}

export default function Dashboard() {
  const { user, ready, checklist, setChecklist, logout } = useSession();
  const toast = useToast();
  const tx = useChatText();
  const { language: uiLang } = useLanguage();
  // read inside the ask callbacks, so switching language never re-creates them mid-question
  const uiLangRef = useRef(uiLang);
  uiLangRef.current = uiLang;
  const { settings, update: updateSettings } = useChatSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const gearRef = useRef<HTMLButtonElement>(null);
  const [params, setParams] = useSearchParams();
  const wide = useMediaQuery("(min-width: 900px)");

  const initial = useRef(loadChat());
  const [msgs, setMsgs] = useState<Msg[]>(initial.current.msgs.filter((m) => !("kind" in m && m.kind === "typing")));
  const [activeId, setActiveId] = useState<string | null>(initial.current.activeId);
  const [lastServiceId, setLastServiceId] = useState<string | null>(initial.current.lastServiceId);
  const [barangayId, setBarangayId] = useState<string | null>(() => localStorage.getItem(BRGY_KEY));
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  const [offices, setOffices] = useState<Office[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [mapError, setMapError] = useState(false);
  const [layers, setLayers] = useState<MapLayers>({ barangay: false, providers: false });
  const [override, setOverride] = useState<Office | null>(null);

  const [start, setStart] = useState<Start | null>(null);
  const [mode, setMode] = useState<TravelMode>("car");
  const [routeState, setRouteState] = useState<RouteState>({ status: "idle" });
  const [routeNotice, setRouteNotice] = useState<string | null>(null);
  const [navigating, setNavigating] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [livePos, setLivePos] = useState<[number, number] | null>(null);
  const [picking, setPicking] = useState(false);
  const [locating, setLocating] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [mapOpen, setMapOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  /** the menu or History sheet is covering the page */
  /** the step-by-step guide: which answer it belongs to, and whether its sheet is up */
  const [guide, setGuide] = useState<{ id: string; open: boolean } | null>(null);
  const guideOpen = !!guide?.open;
  const guideOpenRef = useRef(guideOpen);
  guideOpenRef.current = guideOpen;
  const overlay = drawerOpen || historyOpen || guideOpen;
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const [fitKey, setFitKey] = useState(0);
  const [serviceCount, setServiceCount] = useState<number | null>(null);

  useEffect(() => {
    api
      .services()
      .then((r) => setServiceCount(r.services.length))
      .catch(() => {
        /* the note reads fine without a count */
      });
  }, []);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const composerRef = useRef<HTMLFormElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<HTMLElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const watchRef = useRef<number | null>(null);
  /** bumped by New question, so a reply still in flight is dropped instead of landing in the new chat */
  const convoRef = useRef(0);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerFirstRef = useRef<HTMLAnchorElement>(null);
  const handledParams = useRef(false);

  const openMap = useCallback(() => {
    setMapOpen(true);
    setFitKey((k) => k + 1);
  }, []);

  // ── data ──
  useEffect(() => {
    api
      .offices()
      .then((d) => {
        setOffices(d.offices);
        setDistricts(d.districts);
      })
      .catch(() => setMapError(true));
  }, []);

  // ── persist the conversation across the sign-in round trip ──
  useEffect(() => {
    const clean = msgs
      .filter((m) => !("kind" in m && m.kind === "typing"))
      .slice(-40)
      .map((m) => ("fresh" in m ? { ...m, fresh: undefined } : m));
    sessionStorage.setItem(CHAT_KEY, JSON.stringify({ msgs: clean, activeId, lastServiceId }));
  }, [msgs, activeId, lastServiceId]);

  // ── a new question scrolls to the top of the screen; its answer then writes itself in below ──
  const lastUserId = [...msgs].reverse().find((m) => m.role === "user")?.id;
  useEffect(() => {
    if (!lastUserId) return;
    const el = document.getElementById(`m-${lastUserId}`);
    requestAnimationFrame(() => el?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }));
  }, [lastUserId]);

  const halls = useMemo(() => offices.filter((o) => o.kind === "barangay"), [offices]);
  const providerOffices = useMemo(() => offices.filter((o) => o.kind === "driving-school" || o.kind === "clinic"), [offices]);
  const govCount = useMemo(() => offices.filter((o) => o.kind === "government").length, [offices]);
  const activeMsg = msgs.find((m) => m.id === activeId && "kind" in m && m.kind === "answer") as
    | Extract<Msg, { kind: "answer" }>
    | undefined;
  const answerOffice = activeMsg ? activeMsg.data.barangay ?? (activeMsg.data.office?.kind === "online" ? null : activeMsg.data.office) : null;
  const focus = override ?? answerOffice;
  /** routing to the matched office waits until its "What to bring" list is all ticked */
  const routeLocked = !!activeMsg && !!answerOffice && !checklistDone(activeMsg.data.service, activeMsg.ready);
  const lockedFor = (o: Office | null) => routeLocked && !!o && o.id === answerOffice?.id;
  const savedIds = useMemo(() => new Set(checklist.map((c) => c.serviceId)), [checklist]);
  const activeOffice = activeMsg?.data.office;
  const providerOrigin: [number, number] =
    start && start.kind !== "sample" ? start.point : hasPin(activeOffice) ? [activeOffice.lat, activeOffice.lng] : ILOILO_CENTER;
  const mapSuggest = useMemo(
    () => (activeMsg ? suggestProviders(activeMsg.data.service.id, providerOffices, providerOrigin) : []),
    [activeMsg?.data.service.id, providerOffices, providerOrigin[0], providerOrigin[1]], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const resetRoute = useCallback(() => {
    setRouteState({ status: "idle" });
    setNavigating(false);
    setStepIdx(0);
    setRouteNotice(null);
  }, []);

  // a new focus invalidates the old route
  useEffect(() => {
    if (routeState.officeId && routeState.officeId !== focus?.id) resetRoute();
  }, [focus?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── asking ──
  // a saved document's ticks come back whenever it is answered again
  const checklistRef = useRef(checklist);
  checklistRef.current = checklist;

  const pushAnswer = useCallback(
    (intro: string, language: Language, data: AnswerData, took?: number) => {
      const id = uid();
      const ready = checklistRef.current.find((c) => c.serviceId === data.service.id)?.checked;
      setMsgs((m) => [
        ...m.filter((x) => !("kind" in x && x.kind === "typing")),
        { id, role: "bot", kind: "answer", intro, language, data, ready, view: BRIEF_INTENTS.has(data.intent) ? "brief" : "choose", took, fresh: true },
      ]);
      setActiveId(id);
      setOverride(null);
      setLastServiceId(data.service.id);
      if (data.service.officeId === "barangay") setLayers((l) => ({ ...l, barangay: true }));
      if (data.barangay) {
        setBarangayId(data.barangay.id);
        localStorage.setItem(BRGY_KEY, data.barangay.id);
      }
    },
    [],
  );

  /** Swaps in the status lines that fit the reply, once the API has said what kind of reply it is. */
  const planThinking = useCallback((lines: string[]) => {
    setMsgs((m) => m.map((x) => ("kind" in x && x.kind === "typing" ? { ...x, lines } : x)));
  }, []);

  const ask = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q || busy) return;
      setBusy(true);
      setInput("");
      setMsgs((m) => [...m, { id: uid(), role: "user", text: q }, { id: "typing", role: "bot", kind: "typing" }]);
      const t0 = performance.now();
      const convo = convoRef.current;
      const stale = () => convo !== convoRef.current;
      try {
        const pick = uiLangRef.current;
        const r = await api.ask(q, lastServiceId, barangayId, pick === "en" ? null : pick);
        if (stale()) return;
        const lines = thinkLines(replyText(r.language))[r.type];
        planThinking(lines);
        const took = await settle(t0, lines);
        if (stale()) return;
        if (r.type === "answer") {
          pushAnswer(
            r.intro,
            r.language,
            {
              service: r.service,
              office: r.office,
              barangay: r.barangay,
              intent: r.intent,
              alternatives: r.alternatives,
            },
            took,
          );
        } else {
          setMsgs((m) => [
            ...m.filter((x) => !("kind" in x && x.kind === "typing")),
            {
              id: uid(),
              role: "bot",
              kind: "text",
              text: r.intro,
              suggestions: r.suggestions,
              tone: r.type === "nomatch" ? "warn" : undefined,
              took,
              fresh: true,
            },
          ]);
        }
      } catch (err) {
        await settle(t0, thinkLines(replyText(uiLangRef.current)).error);
        if (stale()) return;
        setMsgs((m) => [
          ...m.filter((x) => !("kind" in x && x.kind === "typing")),
          { id: uid(), role: "bot", kind: "text", text: (err as ApiError).message, tone: "error", retry: q, fresh: true },
        ]);
      } finally {
        if (!stale()) {
          setBusy(false);
          if (wide) inputRef.current?.focus();
        }
      }
    },
    [busy, lastServiceId, barangayId, pushAnswer, wide, planThinking],
  );

  const askService = useCallback(
    async (serviceId: string, opts: { echo?: string } = {}) => {
      if (busy) return;
      setBusy(true);
      setMsgs((m) => [
        ...m,
        ...(opts.echo ? [{ id: uid(), role: "user" as const, text: opts.echo }] : []),
        { id: "typing", role: "bot", kind: "typing" },
      ]);
      const t0 = performance.now();
      const convo = convoRef.current;
      const stale = () => convo !== convoRef.current;
      try {
        const { service, office } = await api.service(serviceId);
        if (stale()) return;
        const lang = uiLangRef.current;
        const lines = thinkLines(replyText(lang)).record;
        planThinking(lines);
        const took = await settle(t0, lines);
        if (stale()) return;
        const brgy = service.officeId === "barangay" ? halls.find((h) => h.id === barangayId) ?? null : null;
        pushAnswer(fill(replyText(lang).record, { title: service.title }), lang, {
          service,
          office: brgy ?? office,
          barangay: brgy,
          intent: "general",
          alternatives: [],
        }, took);
      } catch (err) {
        await settle(t0, thinkLines(replyText(uiLangRef.current)).error);
        if (stale()) return;
        setMsgs((m) => [
          ...m.filter((x) => !("kind" in x && x.kind === "typing")),
          { id: uid(), role: "bot", kind: "text", text: (err as ApiError).message, tone: "error", fresh: true },
        ]);
      } finally {
        if (!stale()) setBusy(false);
      }
    },
    [busy, halls, barangayId, pushAnswer, planThinking],
  );

  // ── deep links: /ask?q=… or /ask?service=… ──
  useEffect(() => {
    if (handledParams.current) return;
    const q = params.get("q");
    const service = params.get("service");
    if (!q && !service) {
      handledParams.current = true;
      return;
    }
    if (service && !offices.length) return; // wait for halls so a saved barangay can be applied
    handledParams.current = true;
    setParams({}, { replace: true });
    // from the landing page the loader is still up; start once it lifts so the thinking row is seen from the start
    whenIntroDone(() => {
      if (q) void ask(q);
      else if (service) void askService(service);
    });
  }, [params, offices.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── routing ──
  const resolveStart = useCallback(async (): Promise<Start> => {
    if (start && start.kind !== "sample") return start;
    try {
      const p = await locate();
      if (haversine(p, ILOILO_CENTER) < 40000) {
        const s: Start = { point: p, label: "Your location", kind: "gps" };
        setStart(s);
        setRouteNotice(null);
        return s;
      }
      setRouteNotice("You're outside Iloilo City, so this route starts from a sample point. Tap “Set start” to choose another.");
    } catch {
      setRouteNotice("Location is off, so this route starts from a sample point. Allow location or tap “Set start” on the map.");
    }
    const s: Start = { point: SAMPLE_START.point, label: SAMPLE_START.name, kind: "sample" };
    setStart(s);
    return s;
  }, [start]);

  const routeTo = useCallback(
    async (target: Office | null, opts: { mode?: TravelMode; from?: Start; panel?: boolean } = {}) => {
      if (!hasPin(target)) {
        toast("This office has no map pin yet.", "error");
        return;
      }
      setNavigating(false);
      setStepIdx(0);
      setRouteState({ status: "loading", officeId: target.id });
      // the guide shows its own map, so the side panel stays shut while it is up
      if (opts.panel ?? !guideOpenRef.current) openMap();
      try {
        const from = opts.from ?? (await resolveStart());
        const result = await api.route(from.point, [target.lat, target.lng], opts.mode ?? mode);
        setRouteState({ status: "ready", result, officeId: target.id });
      } catch (err) {
        setRouteState({ status: "idle" });
        toast((err as ApiError).message, "error");
      }
    },
    [mode, resolveStart, openMap, toast],
  );

  const changeMode = (m: TravelMode) => {
    setMode(m);
    if (routeState.status === "ready" && focus && !lockedFor(focus)) void routeTo(focus, { mode: m });
  };

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const p = await locate();
      if (haversine(p, ILOILO_CENTER) >= 40000) {
        toast("You're outside Iloilo City — tap “Set start” to pick a starting point on the map.", "info");
        return;
      }
      const s: Start = { point: p, label: "Your location", kind: "gps" };
      setStart(s);
      setRouteNotice(null);
      if (routeState.status === "ready" && focus && !lockedFor(focus)) void routeTo(focus, { from: s });
    } catch {
      toast("Couldn't get your location. Allow location access, or tap “Set start” on the map.", "error");
    } finally {
      setLocating(false);
    }
  };

  const onPick = (point: [number, number]) => {
    const s: Start = { point, label: "Your chosen start", kind: "picked" };
    setStart(s);
    setPicking(false);
    setRouteNotice(null);
    if (focus && !lockedFor(focus)) void routeTo(focus, { from: s });
  };

  // live tracking while navigating from a real GPS fix
  useEffect(() => {
    if (!navigating || start?.kind !== "gps" || !("geolocation" in navigator)) return;
    watchRef.current = navigator.geolocation.watchPosition(
      (p) => setLivePos([p.coords.latitude, p.coords.longitude]),
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 5000 },
    );
    return () => {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
      setLivePos(null);
    };
  }, [navigating, start?.kind]);

  const steps = routeState.result?.steps ?? [];
  useEffect(() => {
    if (!livePos || !steps.length) return;
    const nextStep = steps[stepIdx + 1];
    if (nextStep && haversine(livePos, nextStep.location) < 30) setStepIdx((i) => Math.min(i + 1, steps.length - 1));
  }, [livePos]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── checklist ──
  // signed out: Save opens the sign-in sheet over the answer, then saves once signed in
  const [signInFor, setSignInFor] = useState<{ data: AnswerData; ready: string[] } | null>(null);
  const closeSignIn = useCallback(() => setSignInFor(null), []);
  const save = async (data: AnswerData, ready: string[] = []) => {
    if (!user) {
      setSignInFor({ data, ready });
      return;
    }
    await persist(data, ready);
  };
  const persist = async (data: AnswerData, ready: string[]) => {
    const id = data.service.id;
    if (savedIds.has(id)) {
      setHistoryOpen(true);
      return;
    }
    setSavingId(id);
    try {
      let { items } = await api.saveToChecklist(id, data.barangay?.id ?? null);
      // keep what was already ticked in the chat
      if (ready.length) ({ items } = await api.updateChecklist(id, { checked: ready }));
      setChecklist(items);
      toast(`Saved to your history: ${data.service.shortTitle}. Your ticks are kept there.`, "ok");
    } catch (err) {
      toast((err as ApiError).message, "error");
    } finally {
      setSavingId(null);
    }
  };

  const chooseBarangay = (msgId: string, hall: Office) => {
    setMsgs((m) =>
      m.map((x) =>
        x.id === msgId && "kind" in x && x.kind === "answer" ? { ...x, data: { ...x.data, barangay: hall, office: hall } } : x,
      ),
    );
    setActiveId(msgId);
    setOverride(null);
    setBarangayId(hall.id);
    localStorage.setItem(BRGY_KEY, hall.id);
    const msg = msgs.find((x) => x.id === msgId);
    if (user && msg && "kind" in msg && msg.kind === "answer" && savedIds.has(msg.data.service.id)) {
      api
        .updateChecklist(msg.data.service.id, { barangayId: hall.id })
        .then(({ items }) => setChecklist(items))
        .catch(() => undefined);
    }
  };

  const toggleReady = (msgId: string, label: string) => {
    const msg = msgs.find((x) => x.id === msgId);
    if (!msg || !("kind" in msg) || msg.kind !== "answer") return;
    const have = new Set(msg.ready ?? []);
    if (have.has(label)) have.delete(label);
    else have.add(label);
    const ready = [...have];
    setMsgs((m) => m.map((x) => (x.id === msgId ? { ...x, ready } : x)));
    // a saved document keeps its progress in the account, so History stays true
    const serviceId = msg.data.service.id;
    if (user && savedIds.has(serviceId)) {
      api
        .updateChecklist(serviceId, { checked: ready })
        .then(({ items }) => setChecklist(items))
        .catch(() => toast("Couldn't save that tick to your history. It will stay ticked here.", "error"));
    }
  };

  /** Reopens a saved document in the chat with its ticks where they were left. */
  const openFromHistory = (item: ChecklistItem) => {
    setHistoryOpen(false);
    const s = item.service;
    const existing = [...msgs]
      .reverse()
      .find((x) => "kind" in x && x.kind === "answer" && x.data.service.id === s.id) as Extract<Msg, { kind: "answer" }> | undefined;
    if (existing) {
      setMsgs((m) => m.map((x) => (x.id === existing.id ? { ...x, ready: item.checked } : x)));
      setActiveId(existing.id);
      setOverride(null);
      requestAnimationFrame(() =>
        document.getElementById(`a-${existing.id}`)?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }),
      );
      return;
    }
    const brgy = item.barangayId ? halls.find((h) => h.id === item.barangayId) ?? null : null;
    const id = uid();
    setMsgs((m) => [
      ...m.filter((x) => !("kind" in x && x.kind === "typing")),
      { id: uid(), role: "user", text: `Open my saved ${s.shortTitle}` },
      {
        id,
        role: "bot",
        kind: "answer",
        intro: `Here's your saved ${s.title}. Your ticks are where you left them.`,
        language: "en",
        data: { service: s, office: brgy ?? item.office, barangay: brgy, intent: "general", alternatives: [] },
        ready: item.checked,
        view: "full",
        fresh: true,
      },
    ]);
    setActiveId(id);
    setOverride(null);
    setLastServiceId(s.id);
  };

  const removeFromHistory = async (item: ChecklistItem) => {
    try {
      const { items } = await api.removeFromChecklist(item.serviceId);
      setChecklist(items);
      toast(`Removed ${item.service.shortTitle} from your history.`, "info");
    } catch (err) {
      toast((err as ApiError).message, "error");
    }
  };

  // ── step-by-step guide ──
  const patchAnswer = (msgId: string, patch: (m: AnswerMsg) => Partial<AnswerMsg>) =>
    setMsgs((all) => all.map((x) => (x.id === msgId && "kind" in x && x.kind === "answer" ? { ...x, ...patch(x) } : x)));

  const showAnswerAs = (msgId: string, view: AnswerView) => patchAnswer(msgId, () => ({ view }));

  const openGuide = (msgId: string) => {
    patchAnswer(msgId, (m) => ({ view: "guide", guide: m.guide && m.guide.step < GUIDE_STEPS.length ? m.guide : { step: 0, fee: m.guide?.fee } }));
    setActiveId(msgId);
    setOverride(null);
    setGuide({ id: msgId, open: true });
  };

  const closeGuide = () => setGuide((g) => (g ? { ...g, open: false } : g));

  const setGuideStep = (msgId: string, step: number) => patchAnswer(msgId, (m) => ({ guide: { ...m.guide, step } }));

  /** "Route me there" inside the guide: the route draws on the guide's own map, and the guide stays up. */
  const routeFromGuide = (m: AnswerMsg) => {
    setActiveId(m.id);
    setOverride(null);
    void routeTo(guideOffice(m.data), { panel: false });
  };

  /** "I'm here" on the map: on to what happens at the office. */
  const arrived = (msgId: string) => {
    if (!wide) setMapOpen(false);
    setNavigating(false);
    setGuideStep(msgId, GUIDE_STEPS.findIndex((g) => g.key === "office"));
    setGuide({ id: msgId, open: true });
  };

  // closing the sheet hands focus back to the progress card in the chat
  const guideWasOpen = useRef(false);
  useEffect(() => {
    if (guideWasOpen.current && !guideOpen && guide)
      document.querySelector<HTMLButtonElement>(`#a-${guide.id} .guide-resume .ask-tint`)?.focus({ preventScroll: true });
    guideWasOpen.current = guideOpen;
  }, [guideOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const guideMsg = guide ? (msgs.find((x) => x.id === guide.id && "kind" in x && x.kind === "answer") as AnswerMsg | undefined) : undefined;
  const guideTarget = guideMsg ? guideOffice(guideMsg.data) : null;
  const guideRoute =
    guideTarget && routeState.status === "ready" && routeState.officeId === guideTarget.id ? routeState.result ?? null : null;
  /** on the way there with the guide: the map offers "I'm here" */
  const onTheWay =
    !!guideMsg && !guideOpen && guideMsg.view === "guide" && GUIDE_STEPS[guideMsg.guide?.step ?? 0]?.key === "go" && activeId === guideMsg.id;

  const [nudge, setNudge] = useState<{ id: string | null; n: number }>({ id: null, n: 0 });
  /** A locked route was tapped: say why, and bring the list into view with its open boxes pulsing. */
  const nudgeChecklist = (msgId: string) => {
    toast("Please complete the checklist first. Tick every item under “What to bring”, then GovPath will route you there.", "info");
    setNudge((x) => ({ id: msgId, n: x.n + 1 }));
    if (!wide) setMapOpen(false);
    requestAnimationFrame(() =>
      document
        .querySelector(`#a-${msgId} .ans-bring`)
        ?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "center" }),
    );
  };

  // unticking an item after routing locks the route again, so clear it
  useEffect(() => {
    if (routeLocked && routeState.status !== "idle" && routeState.officeId === answerOffice?.id) resetRoute();
  }, [routeLocked]); // eslint-disable-line react-hooks/exhaustive-deps

  // drawer and History: focus goes in on open and back to the menu button once both are closed
  const historyFirstRef = useRef<HTMLButtonElement>(null);
  const overlayWasOpen = useRef(false);
  useEffect(() => {
    if (drawerOpen) drawerFirstRef.current?.focus();
    else if (historyOpen) historyFirstRef.current?.focus();
    else if (overlayWasOpen.current) menuBtnRef.current?.focus();
    overlayWasOpen.current = drawerOpen || historyOpen;
  }, [drawerOpen, historyOpen]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  const routeReady = routeState.status === "ready" && routeState.result && routeState.officeId === focus?.id;
  const route = routeReady ? routeState.result! : null;
  const routeLoading = routeState.status === "loading";
  const gmapsUrl =
    hasPin(focus) && start
      ? `https://www.google.com/maps/dir/?api=1&origin=${start.point.join(",")}&destination=${focus.lat},${focus.lng}&travelmode=${{ car: "driving", foot: "walking", commute: "transit" }[mode]}`
      : null;

  const fresh = !msgs.some((m) => m.role === "user");
  const hello = useGreeting();

  // the start screen's placeholder cycles through real questions while the box is empty
  const [hint, setHint] = useState(0);
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
  const calm = useMediaQuery("(prefers-reduced-motion: reduce)");
  useEffect(() => {
    if (!fresh || input || calm) return;
    const id = window.setInterval(() => setHint((h) => (h + 1) % PLACEHOLDERS.length), PLACEHOLDER_MS);
    return () => window.clearInterval(id);
  }, [fresh, input, calm]);

  // on a desktop, the cursor waits in the question box once the page is ready
  useEffect(() => {
    if (!finePointer || !fresh) return;
    let live = true;
    whenIntroDone(() => {
      if (live) inputRef.current?.focus({ preventScroll: true });
    });
    return () => {
      live = false;
    };
  }, [finePointer]); // eslint-disable-line react-hooks/exhaustive-deps
  const questions = msgs.filter((m): m is Extract<Msg, { role: "user" }> => m.role === "user");

  // ── the composer is one element: lifted into the start screen's slot, then it glides down to the dock ──
  const placeComposer = useCallback(() => {
    const comp = composerRef.current;
    const dock = dockRef.current;
    if (!comp || !dock) return;
    document.documentElement.style.setProperty("--ask-dock-h", `${dock.offsetHeight}px`);
    if (!fresh || !slotRef.current) {
      comp.style.setProperty("--lift", "0px");
      return;
    }
    slotRef.current.style.height = `${comp.offsetHeight}px`;
    // offsetTop ignores the transform, so this is where the composer rests in the dock
    const restTop = dock.getBoundingClientRect().top + comp.offsetTop;
    const slotTop = slotRef.current.getBoundingClientRect().top;
    comp.style.setProperty("--lift", `${Math.max(0, restTop - slotTop)}px`);
  }, [fresh]);

  useLayoutEffect(() => {
    placeComposer();
  }, [placeComposer, input]);

  useEffect(() => {
    const onResize = () => {
      document.documentElement.classList.add("ask-no-anim");
      placeComposer();
      requestAnimationFrame(() => document.documentElement.classList.remove("ask-no-anim"));
    };
    window.addEventListener("resize", onResize);
    void document.fonts?.ready.then(placeComposer);
    return () => window.removeEventListener("resize", onResize);
  }, [placeComposer]);

  // Room under the newest turn, only as much as the newest question needs to scroll to the top.
  // It shrinks as the answer grows, so a long answer leaves no empty space under it.
  useLayoutEffect(() => {
    const thread = threadRef.current;
    const spacer = spacerRef.current;
    if (!thread || !spacer) return;
    const fit = () => {
      const qs = thread.querySelectorAll<HTMLElement>(".ask-q");
      const last = qs[qs.length - 1];
      if (!last) {
        spacer.style.height = "0px";
        return;
      }
      const turn = spacer.getBoundingClientRect().top - last.getBoundingClientRect().top;
      const dock = dockRef.current?.offsetHeight ?? 140;
      const room = window.innerHeight - 80 - dock - 16; // 80 = scroll-margin under the top bar
      const h = Math.max(0, Math.round(room - turn));
      if (Math.abs(parseFloat(spacer.style.height || "0") - h) > 1) spacer.style.height = `${h}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    for (const el of Array.from(thread.children)) if (el !== spacer) ro.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [msgs, fresh]);

  // grow the textarea with its content
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setGuide((g) => (g ? { ...g, open: false } : g));
      setDrawerOpen(false);
      setHistoryOpen(false);
      setMapOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void ask(input);
    }
  };

  const newQuestion = () => {
    convoRef.current += 1; // drop any reply still on its way
    setBusy(false);
    setDrawerOpen(false);
    setMapOpen(false);
    setMsgs([]);
    setGuide(null);
    setActiveId(null);
    setLastServiceId(null);
    setOverride(null);
    resetRoute();
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const closeSettings = () => {
    setSettingsOpen(false);
    requestAnimationFrame(() => gearRef.current?.focus());
  };

  const jumpTo = (id: string) => {
    setDrawerOpen(false);
    document.getElementById(`m-${id}`)?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
  };

  const showOnMap = (msgId: string, o?: Office) => {
    setActiveId(msgId);
    setOverride(o ?? null);
    openMap();
  };

  const next = encodeURIComponent("/ask");
  const lastBotId = [...msgs].reverse().find((m) => m.role === "bot")?.id;

  // ── render ──
  return (
    <div className={`ask ${fresh ? "is-fresh" : "is-chat"} ${mapOpen ? "is-split" : ""}`}>
      <a href="#ask-input" className="ask-skip">
        Skip to the question box
      </a>

      <header className={`ask-bar ${scrolled ? "is-scrolled" : ""}`} inert={overlay || settingsOpen}>
        <button
          ref={menuBtnRef}
          type="button"
          className="ask-icon"
          aria-label="Open menu and conversation"
          aria-expanded={drawerOpen}
          aria-controls="ask-drawer"
          onClick={() => setDrawerOpen(true)}
        >
          <Icon name="menu" size={20} />
        </button>
        <Link to="/" className="ask-logo" aria-label="GovPath home">
          <LogoMark size={32} />
          <span>GovPath</span>
        </Link>
        <button type="button" className="ask-glass ask-new" onClick={newQuestion} tabIndex={fresh ? -1 : 0} aria-hidden={fresh}>
          <Icon name="edit" size={15} />
          <span>{tx.newQuestion}</span>
        </button>
        <span className="ask-bar-sp" />
        <button type="button" className={`ask-glass ${mapOpen ? "is-on" : ""}`} onClick={() => (mapOpen ? setMapOpen(false) : openMap())} aria-pressed={mapOpen}>
          <Icon name="map" size={15} />
          <span>{tx.map}</span>
          {focus && !mapOpen && (
            <>
              <span className="ask-dot" aria-hidden="true" />
              <span className="sr-only">, office matched</span>
            </>
          )}
        </button>
        {!ready ? null : user ? (
          <Link to="/checklist" className="ask-glass ask-bar-checklist">
            <Icon name="list" size={15} />
            <span>{tx.checklist}</span>
            {checklist.length > 0 && <span className="ask-count">{checklist.length}</span>}
          </Link>
        ) : (
          <Link to={`/auth?next=${next}`} className="ask-tint ask-bar-signin">
            {tx.signIn}
          </Link>
        )}
        <button
          ref={gearRef}
          type="button"
          className={`ask-glass ask-gear ${settingsOpen ? "is-on" : ""}`}
          aria-label={tx.settings}
          aria-haspopup="dialog"
          aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen(true)}
        >
          <Icon name="gear" size={18} />
        </button>
      </header>

      <main className="ask-main" id="main" inert={overlay || settingsOpen}>
        <section className="ask-start" aria-labelledby="ask-greeting" aria-hidden={!fresh}>
          <div className="ask-start-inner">
            <h1 id="ask-greeting">
              <span>{tx[hello]}</span>
              <span>{tx.prompt}</span>
            </h1>
            <div className="ask-slot" ref={slotRef} />
            <div className="ask-cards">
              {STARTERS.map((s, k) => (
                <button
                  key={s.q}
                  type="button"
                  className={`ask-card tone-${s.tone}`}
                  style={{ "--k": k } as React.CSSProperties}
                  disabled={busy || !fresh}
                  onClick={() => void ask(s.q)}
                >
                  <span className="ask-card-cat">{s.cat}</span>
                  <span className="ask-card-q">{s.q}</span>
                  <span className="ask-card-lang">{s.lang}</span>
                </button>
              ))}
            </div>
            <p className="ask-more">
              <span>{tx.alsoAsk}</span>
              {MORE.map(([label, q]) => (
                <button key={label} type="button" disabled={busy || !fresh} onClick={() => void ask(q)}>
                  {label}
                </button>
              ))}
            </p>
            <p className="ask-note">{tx.notOfficial}</p>
          </div>
        </section>

        <section className="ask-thread" aria-label="Conversation" ref={threadRef}>
          {msgs.map((m) => {
            if (m.role === "user")
              return (
                <div key={m.id} id={`m-${m.id}`} className="ask-q">
                  {m.text}
                </div>
              );
            if (m.kind === "typing") return <Thinking key={m.id} lines={m.lines ?? [replyText(uiLang).reading]} />;
            if (m.kind === "text")
              return (
                <div key={m.id} className={`ask-bot ${m.fresh ? "is-fresh" : ""}`}>
                  <BotHead
                    fresh={m.fresh}
                    note={`${m.tone === "error" ? "couldn't answer" : m.tone === "warn" ? "no match, so no guess" : "reply"}${m.took ? ` · ${m.took}s` : ""}`}
                  />
                  <p className={`ask-prose ${m.tone ? `tone-${m.tone}` : ""}`}>
                    {m.tone && <Icon name={m.tone === "error" ? "alert" : "info"} size={16} />}
                    <span>
                      <Stream text={m.text} fresh={m.fresh} />
                    </span>
                  </p>
                  {(m.retry || (m.suggestions && m.suggestions.length > 0)) && (
                    <div className="ask-follow ask-rv">
                      {m.retry && (
                        <button type="button" className="ask-tint" onClick={() => void ask(m.retry!)}>
                          Try again
                        </button>
                      )}
                      {m.suggestions?.map((s) => (
                        <button key={s} type="button" className="ask-glass" disabled={busy} onClick={() => void ask(s)}>
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            const words = m.intro.split(/\s+/).length;
            return (
              <div
                key={m.id}
                id={`a-${m.id}`}
                className={`ask-bot ${m.fresh ? "is-fresh" : ""}`}
                style={{ "--base": `${Math.min(words, 60) * 14 + 160}ms` } as React.CSSProperties}
              >
                <BotHead
                  fresh={m.fresh}
                  note={`${m.data.service.cited ? replyText(m.language).cited : replyText(m.language).toCheck}${m.language !== "en" ? ` · ${LANGUAGE_NAME[m.language]}` : ""}${m.took ? ` · ${fill(replyText(m.language).checkedIn, { s: m.took })}` : ""}`}
                />
                <p className="ask-prose">
                  <Stream text={m.intro} fresh={m.fresh} />
                </p>
                {(m.view ?? "full") === "choose" ? (
                  <GuideChooser language={m.language} onGuide={() => openGuide(m.id)} onFull={() => showAnswerAs(m.id, "full")} />
                ) : m.view === "brief" ? (
                  <BriefAnswer
                    language={m.language}
                    data={m.data}
                    mapOpen={mapOpen}
                    active={m.id === activeId && !override}
                    onShowMap={() => showOnMap(m.id)}
                    barangayHalls={halls}
                    districts={districts}
                    onBarangay={(hall) => chooseBarangay(m.id, hall)}
                    onGuide={() => openGuide(m.id)}
                    onFull={() => showAnswerAs(m.id, "full")}
                  />
                ) : m.view === "guide" ? (
                  <GuideResume
                    data={m.data}
                    progress={m.guide ?? { step: 0 }}
                    onContinue={() => openGuide(m.id)}
                    onShowFull={() => showAnswerAs(m.id, "full")}
                  />
                ) : (
                  <AnswerCard
                    data={m.data}
                    ready={m.ready ?? []}
                    mapOpen={mapOpen}
                    onShowMap={() => showOnMap(m.id)}
                    onToggle={(label) => toggleReady(m.id, label)}
                    nudge={nudge.id === m.id ? nudge.n : 0}
                    onLocked={() => nudgeChecklist(m.id)}
                    active={m.id === activeId && !override}
                    saved={savedIds.has(m.data.service.id)}
                    saving={savingId === m.data.service.id}
                    routing={routeLoading && m.id === activeId}
                    barangayHalls={halls}
                    districts={districts}
                    onGuide={() => openGuide(m.id)}
                    onFocus={() => {
                      setActiveId(m.id);
                      setOverride(null);
                    }}
                    onRoute={() => {
                      setActiveId(m.id);
                      setOverride(null);
                      void routeTo(m.data.barangay ?? m.data.office);
                    }}
                    onSave={() => void save(m.data, m.ready)}
                    onBarangay={(hall) => chooseBarangay(m.id, hall)}
                    onAsk={(id) => {
                      const title = id === m.data.service.id ? m.data.service.title : undefined;
                      void askService(id, { echo: title ?? m.data.alternatives.find((a) => a.id === id)?.title ?? "Show the related service" });
                    }}
                    providers={providerOffices}
                    providerFrom={start && start.kind !== "sample" ? { point: start.point, label: start.label.toLowerCase() } : null}
                    onProvider={(o) => {
                      setLayers((l) => ({ ...l, providers: true }));
                      showOnMap(m.id, o);
                    }}
                    onShowProviders={() => {
                      setLayers((l) => ({ ...l, providers: true }));
                      showOnMap(m.id);
                      toast("Driving schools and clinics are now on the map. Tap a pin for details.", "info");
                    }}
                  />
                )}
                {m.id === lastBotId && FOLLOW[m.data.service.id] && (
                  <div className="ask-follow ask-rv" aria-label="Ask a follow-up">
                    {FOLLOW[m.data.service.id].map((q) => (
                      <button key={q} type="button" className="ask-glass" disabled={busy} onClick={() => void ask(q)}>
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <div className="ask-spacer" ref={spacerRef} aria-hidden="true" />
        </section>
      </main>

      <div className="ask-dock" ref={dockRef} inert={overlay || settingsOpen}>
        <form className="ask-composer" ref={composerRef} onSubmit={onSubmit}>
          <label htmlFor="ask-input" className="sr-only">
            {tx.placeholder}
          </label>
          <textarea
            id="ask-input"
            ref={inputRef}
            rows={1}
            autoComplete="off"
            enterKeyHint="send"
            maxLength={500}
            placeholder={fresh ? (hint === 0 ? tx.placeholder : PLACEHOLDERS[hint]) : tx.followUp}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
          />
          <div className="ask-composer-row">
            <button
              type="button"
              className={`ask-tool ${start?.kind === "gps" ? "is-on" : ""}`}
              onClick={() => void useMyLocation()}
              aria-pressed={start?.kind === "gps"}
            >
              {locating ? <Spinner /> : <Icon name="locate" size={15} />}
              <span>{start?.kind === "gps" ? tx.nearMe : tx.useLocation}</span>
            </button>
            <button type="button" className={`ask-tool ${mapOpen ? "is-on" : ""}`} onClick={() => (mapOpen ? setMapOpen(false) : openMap())}>
              <Icon name="map" size={15} />
              <span>{tx.map}</span>
            </button>
            <span className="ask-bar-sp" />
            {input.trim() && !busy && (
              <span className="ask-kbd" aria-hidden="true">
                {tx.enterToSend}
              </span>
            )}
            <button type="submit" className="ask-send" aria-label="Send" disabled={busy || !input.trim()}>
              {busy ? <Spinner /> : <Icon name="arrow-up" size={18} strokeWidth={2.4} />}
            </button>
          </div>
        </form>
        <p className="ask-hint">{tx.mistakes}</p>
      </div>

      <div
        className={`ask-scrim ${overlay ? "is-open" : ""}`}
        onClick={() => {
          setDrawerOpen(false);
          setHistoryOpen(false);
          closeGuide();
        }}
        aria-hidden="true"
      />
      <aside id="ask-drawer" className={`ask-drawer ${drawerOpen ? "is-open" : ""}`} aria-label="Menu and conversation" aria-hidden={!drawerOpen}>
        <div className="ask-drawer-top">
          <Link to="/" className="ask-logo" tabIndex={drawerOpen ? 0 : -1}>
            <LogoMark size={32} />
            <span>GovPath</span>
          </Link>
          <button type="button" className="ask-icon" aria-label="Close menu" onClick={() => setDrawerOpen(false)} tabIndex={drawerOpen ? 0 : -1}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <Link ref={drawerFirstRef} to="/" className="ask-drawer-link ask-drawer-back" tabIndex={drawerOpen ? 0 : -1}>
          <Icon name="arrow-left" size={16} /> {tx.backHome}
        </Link>
        <button type="button" className="ask-glass ask-drawer-new" onClick={newQuestion} tabIndex={drawerOpen ? 0 : -1}>
          <Icon name="plus" size={18} /> {tx.newQuestion}
        </button>
        {user ? (
          <button
            type="button"
            className="ask-drawer-link ask-drawer-history"
            tabIndex={drawerOpen ? 0 : -1}
            onClick={() => {
              setDrawerOpen(false);
              setHistoryOpen(true);
            }}
          >
            <Icon name="clock" size={16} /> {tx.history}
            {checklist.length > 0 && <span className="ask-count">{checklist.length}</span>}
          </button>
        ) : (
          <Link to={`/auth?next=${next}`} className="ask-drawer-link ask-drawer-history is-locked" tabIndex={drawerOpen ? 0 : -1}>
            <Icon name="lock" size={16} />
            <span>
              History
              <small>Sign in to keep your saved documents and progress</small>
            </span>
          </Link>
        )}
        <p className="ask-drawer-label">{tx.thisSession}</p>
        <div className="ask-drawer-list">
          {questions.length ? (
            questions.map((q) => (
              <button key={q.id} type="button" onClick={() => jumpTo(q.id)} tabIndex={drawerOpen ? 0 : -1}>
                {q.text}
              </button>
            ))
          ) : (
            <p className="ask-drawer-empty">{tx.emptySession}</p>
          )}
        </div>
        <div className="ask-drawer-foot">
          {user ? (
            <>
              {user.role === "admin" && (
                <Link to="/admin" className="ask-drawer-link" tabIndex={drawerOpen ? 0 : -1}>
                  <Icon name="shield" size={16} /> Office data
                </Link>
              )}
              <button
                type="button"
                className="ask-glass ask-drawer-wide"
                tabIndex={drawerOpen ? 0 : -1}
                onClick={async () => {
                  await logout();
                  setDrawerOpen(false);
                  toast("You're signed out. GovPath still works without an account.", "info");
                }}
              >
                <Icon name="logout" size={15} /> {tx.signOut}
              </button>
            </>
          ) : (
            <Link to={`/auth?next=${next}`} className="ask-tint ask-drawer-wide" tabIndex={drawerOpen ? 0 : -1}>
              {tx.signIn}
            </Link>
          )}
          <p className="ask-drawer-note">
            Independent guide · answers come from {serviceCount ? `${serviceCount} services in ` : ""}the GovPath reference
          </p>
        </div>
      </aside>

      <aside id="ask-history" className={`ask-drawer ask-history ${historyOpen ? "is-open" : ""}`} aria-label="History" aria-hidden={!historyOpen} inert={!historyOpen}>
        <div className="ask-drawer-top">
          <button
            ref={historyFirstRef}
            type="button"
            className="ask-drawer-link ask-history-back"
            onClick={() => {
              setHistoryOpen(false);
              setDrawerOpen(true);
            }}
          >
            <Icon name="arrow-left" size={16} /> Menu
          </button>
          <button type="button" className="ask-icon" aria-label="Close history" onClick={() => setHistoryOpen(false)}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <h2 className="ask-history-title">History</h2>
        <p className="ask-history-sub">Documents you saved, and how ready you are for each.</p>
        {checklist.length ? (
          <ul className="ask-history-list">
            {[...checklist]
              .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
              .map((item) => {
                const { have: n, total } = requiredProgress(item.service, item.checked);
                const done = n === total;
                const where = item.barangayId ? halls.find((h) => h.id === item.barangayId)?.shortName : item.office?.shortName;
                return (
                  <li key={item.serviceId}>
                    <button type="button" className="ask-history-item" onClick={() => openFromHistory(item)}>
                      <span className="ask-history-name">{item.service.title}</span>
                      {where && <span className="ask-history-where">{where}</span>}
                      <span className="ask-history-bar" aria-hidden="true">
                        <span style={{ width: `${total ? (n / total) * 100 : 100}%` }} className={done ? "is-done" : ""} />
                      </span>
                      <span className="ask-history-meta">
                        <b className={done ? "is-done" : ""}>{done ? "Everything ready" : `${n} of ${total} ready`}</b> · Saved{" "}
                        {formatDate(item.addedAt)}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="ask-icon ask-history-remove"
                      aria-label={`Remove ${item.service.shortTitle} from history`}
                      title="Remove from history"
                      onClick={() => void removeFromHistory(item)}
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </li>
                );
              })}
          </ul>
        ) : (
          <p className="ask-history-empty">Nothing saved yet. Tap Save on an answer to keep it here with your progress.</p>
        )}
      </aside>

      <aside className={`ask-panel ${mapOpen ? "is-open" : ""}`} aria-label="Office map" aria-hidden={!mapOpen} inert={overlay || !mapOpen}>
        <div className="ask-panel-head">
          <div>
            <h2>{focus ? focus.name : "Office map"}</h2>
            <p>{focus ? coordLabel(focus) : offices.length ? `${govCount} offices · ${halls.length} barangay halls` : "Loading offices…"}</p>
          </div>
          <button type="button" className="ask-icon" aria-label="Close map" onClick={() => setMapOpen(false)}>
            <Icon name="x" size={18} />
          </button>
        </div>
        {onTheWay && guideMsg && (
          <div className="guide-mapstrip">
            <span>Step 4 of {GUIDE_STEPS.length} · Tap when you reach {guideTarget?.shortName ?? "the office"}</span>
            <button type="button" className="ask-tint" onClick={() => arrived(guideMsg.id)}>
              <Icon name="pin" size={15} /> I'm here
            </button>
          </div>
        )}
        <div className="ask-layers" role="group" aria-labelledby="ask-layers-label">
          <span id="ask-layers-label" className="ask-layers-label">
            Also show
          </span>
          {(
            [
              ["barangay", "Barangay halls"],
              ["providers", "LTO providers"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="checkbox"
              aria-checked={layers[key]}
              className={`ask-layer is-${key}`}
              onClick={() => setLayers((l) => ({ ...l, [key]: !l[key] }))}
            >
              <span className="ask-layer-box" aria-hidden="true">
                <Icon name="check" size={11} strokeWidth={3.4} />
              </span>
              {label}
            </button>
          ))}
        </div>

        <div className="map-wrap">
          <ErrorBoundary
            fallback={
              <div className="map-overlay-msg">
                <Icon name="alert" size={16} /> The map couldn't load. Reload the page to try again. Answers still work.
              </div>
            }
          >
            <OfficeMap
              offices={offices}
              focus={focus}
              layers={layers}
              route={route?.geometry ?? null}
              start={start ? { point: livePos ?? start.point, label: start.label, live: start.kind === "gps" } : null}
              activeStep={navigating ? steps[stepIdx]?.location ?? null : null}
              picking={picking}
              onPick={onPick}
              onRouteHere={(o) => {
                if (lockedFor(o) && activeId) return nudgeChecklist(activeId);
                setOverride(o);
                void routeTo(o);
              }}
              fitKey={fitKey}
            />
          </ErrorBoundary>
          {mapError && (
            <div className="map-overlay-msg">
              <Icon name="alert" size={16} /> Office pins couldn't load. Is the GovPath API running?
            </div>
          )}
          {mapSuggest.length > 0 && (
            <details className="map-suggest" key={`${activeId}-${wide}`} open={wide}>
              <summary>Suggested near {start && start.kind !== "sample" ? "you" : activeOffice?.shortName ?? "the city centre"}</summary>
              {mapSuggest.map((g) => (
                <div key={g.kind}>
                  <div className="map-suggest-kind">{NEED_LABEL[g.kind].split(" · ")[0]}</div>
                  {g.items.map(({ o, d }) => (
                    <button
                      key={o.id}
                      type="button"
                      className={focus?.id === o.id ? "is-on" : ""}
                      onClick={() => {
                        setLayers((l) => ({ ...l, providers: true }));
                        setOverride(o);
                      }}
                    >
                      <span>{o.shortName}</span>
                      <span>{formatDistance(d)}</span>
                    </button>
                  ))}
                </div>
              ))}
            </details>
          )}
          {picking && (
            <div className="pick-banner">
              <Icon name="target" size={16} />
              <span>Tap the map to set your starting point</span>
              <button type="button" onClick={() => setPicking(false)}>
                Cancel
              </button>
            </div>
          )}
          <button type="button" className="locate-btn" onClick={() => void useMyLocation()} aria-label="Use my location" title="Use my location">
            {locating ? <Spinner /> : <Icon name="locate" size={18} />}
          </button>
        </div>

        <div className="map-foot">
          {!focus ? (
            <div className="foot-empty">
              <Icon name="pin" size={18} />
              <p>Ask a question and the matching office lights up here. Tap any pin to route to it.</p>
            </div>
          ) : navigating && route ? (
            <div className="nav-panel">
              <div className="nav-head">
                <div>
                  <div className="nav-kicker">
                    Step {stepIdx + 1} of {steps.length}
                    {start?.kind === "gps" ? " · live" : ""}
                  </div>
                  <div className="nav-current">{steps[stepIdx]?.instruction}</div>
                </div>
                <div className="nav-arrows">
                  <button type="button" className="icon-btn" aria-label="Previous step" disabled={stepIdx === 0} onClick={() => setStepIdx((i) => i - 1)}>
                    <Icon name="arrow-left" size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Next step"
                    disabled={stepIdx >= steps.length - 1}
                    onClick={() => setStepIdx((i) => i + 1)}
                  >
                    <Icon name="arrow" size={16} />
                  </button>
                </div>
              </div>
              <ol className="nav-steps">
                {steps.map((s, i) => (
                  <li key={i} className={i === stepIdx ? "is-current" : i < stepIdx ? "is-done" : ""}>
                    <button type="button" onClick={() => setStepIdx(i)}>
                      <span className="nav-step-text">{s.instruction}</span>
                      {s.distance > 0 && <span className="nav-step-dist">{formatDistance(s.distance)}</span>}
                    </button>
                  </li>
                ))}
              </ol>
              <div className="foot-actions">
                {gmapsUrl && (
                  <a className="ask-glass" href={gmapsUrl} target="_blank" rel="noreferrer">
                    Google Maps <Icon name="external" size={14} />
                  </a>
                )}
                <button type="button" className="ask-tint" onClick={() => setNavigating(false)}>
                  End navigation
                </button>
              </div>
            </div>
          ) : (
            <>
              {route ? (
                <div className="route-facts">
                  <div className="row">
                    <span>Distance</span>
                    <strong>{formatDistance(route.distance)}</strong>
                  </div>
                  <div className="row">
                    <span>Est. travel time</span>
                    <strong>
                      {formatDuration(route.duration)} {{ car: "by car", foot: "on foot", commute: "by jeepney" }[route.mode]}
                    </strong>
                  </div>
                  <div className="row">
                    <span>From</span>
                    <strong className="from-label">{start?.label}</strong>
                  </div>
                </div>
              ) : null}
              {(routeNotice || route?.source === "estimate" || route?.source === "jeepney") && route && (
                <p className="foot-notice">
                  <Icon name="info" size={14} />
                  {route.source === "estimate"
                    ? "Live routing is unavailable, so this is a straight-line estimate."
                    : route.source === "jeepney"
                      ? "Jeepney routes come from OpenStreetMap. The time assumes 4.5 km/h walking and 14 km/h riding with no waiting, and no fare is shown. Ask the driver where to get off."
                      : routeNotice}
                </p>
              )}
              <div className="foot-controls">
                <div className="segmented" role="group" aria-label="Travel mode">
                  <button type="button" aria-pressed={mode === "car"} className={mode === "car" ? "is-on" : ""} onClick={() => changeMode("car")}>
                    <Icon name="car" size={16} /> Car
                  </button>
                  <button type="button" aria-pressed={mode === "foot"} className={mode === "foot" ? "is-on" : ""} onClick={() => changeMode("foot")}>
                    <Icon name="walk" size={16} /> Walk
                  </button>
                  <button type="button" aria-pressed={mode === "commute"} className={mode === "commute" ? "is-on" : ""} onClick={() => changeMode("commute")}>
                    <Icon name="bus" size={16} /> Jeepney
                  </button>
                </div>
                <button type="button" className={`btn-text ${picking ? "is-on" : ""}`} onClick={() => setPicking((p) => !p)}>
                  <Icon name="target" size={15} /> Set start
                </button>
              </div>
              {route ? (
                <div className="foot-actions">
                  <button
                    type="button"
                    className="ask-tint ask-block"
                    onClick={() => {
                      setNavigating(true);
                      setStepIdx(0);
                    }}
                  >
                    <Icon name="navigate" size={15} /> Start navigation
                  </button>
                  <button type="button" className="ask-icon" aria-label="Clear route" title="Clear route" onClick={resetRoute}>
                    <Icon name="x" size={16} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className={`ask-tint ask-block ${lockedFor(focus) ? "is-locked" : ""}`}
                  disabled={routeLoading}
                  aria-disabled={lockedFor(focus) || undefined}
                  onClick={() => (lockedFor(focus) && activeId ? nudgeChecklist(activeId) : void routeTo(focus))}
                >
                  {routeLoading ? <Spinner /> : <Icon name={lockedFor(focus) ? "lock" : "navigate"} size={15} />}
                  {routeLoading ? "Finding the best route…" : lockedFor(focus) ? "Complete the checklist to route" : "Route to this office"}
                </button>
              )}
            </>
          )}
        </div>
      </aside>

      {guideMsg && (
        <GuideSheet
          open={guideOpen}
          data={guideMsg.data}
          ready={guideMsg.ready ?? []}
          progress={guideMsg.guide ?? { step: 0 }}
          onStep={(step) => setGuideStep(guideMsg.id, step)}
          onFee={(fee) => patchAnswer(guideMsg.id, (x) => ({ guide: { step: x.guide?.step ?? 0, fee } }))}
          onToggle={(label) => toggleReady(guideMsg.id, label)}
          onAsk={(id) => {
            closeGuide();
            void askService(id, { echo: "How do I get this first?" });
          }}
          route={guideRoute}
          routing={routeLoading && activeId === guideMsg.id}
          mode={mode}
          onMode={changeMode}
          onRoute={() => routeFromGuide(guideMsg)}
          mapsUrl={guideRoute ? gmapsUrl : null}
          map={
            <ErrorBoundary fallback={<div className="map-overlay-msg">The map couldn't load. Use the address below.</div>}>
              <OfficeMap
                offices={offices.filter((o) => o.id === guideTarget?.id)}
                focus={guideTarget}
                layers={{ barangay: false, providers: false }}
                route={guideRoute?.geometry ?? null}
                start={guideRoute && start ? { point: livePos ?? start.point, label: start.label, live: start.kind === "gps" } : null}
                activeStep={null}
                picking={false}
                onPick={() => undefined}
                onRouteHere={() => routeFromGuide(guideMsg)}
                fitKey={guideRoute ? 1 : 0}
              />
            </ErrorBoundary>
          }
          halls={halls}
          districts={districts}
          onBarangay={(hall) => chooseBarangay(guideMsg.id, hall)}
          saved={savedIds.has(guideMsg.data.service.id)}
          saving={savingId === guideMsg.data.service.id}
          onSave={() => void save(guideMsg.data, guideMsg.ready)}
          onClose={closeGuide}
        />
      )}

      {signInFor && (() => {
        const p = requiredProgress(signInFor.data.service, signInFor.ready);
        return (
          <SignInSheet
            title={`${signInFor.data.service.shortTitle} checklist`}
            progress={p.total ? `${p.have} of ${p.total} ready` : undefined}
            onClose={closeSignIn}
            onSignedIn={async () => {
              const { data, ready } = signInFor;
              setSignInFor(null);
              await persist(data, ready);
            }}
          />
        );
      })()}

      {settingsOpen && (
        <ChatSettings
          text={tx}
          settings={settings}
          onChange={updateSettings}
          onClose={closeSettings}
          hasChat={!fresh}
          onClearChat={() => {
            closeSettings();
            newQuestion();
            toast(tx.cleared, "info");
          }}
          barangay={barangayId ? (halls.find((h) => h.id === barangayId)?.name ?? null) : null}
          onForgetBarangay={() => {
            setBarangayId(null);
            localStorage.removeItem(BRGY_KEY);
            toast(tx.forgotten, "info");
          }}
          signedIn={!!user}
        />
      )}
    </div>
  );
}
