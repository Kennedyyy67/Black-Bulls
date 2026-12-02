import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "../components/AppHeader";
import { AnswerCard, type AnswerData } from "../components/AnswerCard";
import { Icon, Spinner } from "../components/Icon";
import type { MapLayers } from "../components/OfficeMap";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { Welcome } from "../components/Welcome";
import { api, ApiError } from "../lib/api";
import {
  ILOILO_CENTER,
  LANGUAGE_NAME,
  SAMPLE_START,
  coordLabel,
  formatDistance,
  formatDuration,
  hasPin,
  haversine,
} from "../lib/format";
import { NEED_LABEL, suggestProviders } from "../lib/providers";
import { useMediaQuery } from "../lib/useMediaQuery";
import { useSession } from "../lib/session";
import { useToast } from "../lib/toast";
import type { Language, Office, RouteResult, TravelMode } from "../lib/types";

// Leaflet is most of this page's code, so the map loads after the chat has painted
const OfficeMap = lazy(() => import("../components/OfficeMap").then((m) => ({ default: m.OfficeMap })));

type Msg =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "bot"; kind: "text"; text: string; suggestions?: string[]; tone?: "warn" | "error"; retry?: string }
  | { id: string; role: "bot"; kind: "answer"; intro: string; language: Language; data: AnswerData }
  | { id: string; role: "bot"; kind: "typing" };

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

const GREETING: Msg = {
  id: "greeting",
  role: "bot",
  kind: "text",
  text: "Hi! Ask me anything about Iloilo government services — requirements, fees, or where to go.",
  suggestions: [
    "Paano mag-apply ng barangay clearance para sa personal use?",
    "Pila ang bayad sa PSA birth certificate?",
    "NBI clearance for first-time jobseekers",
    "How do I renew my business permit?",
  ],
};

const CHAT_KEY = "gp_chat_v1";
const BRGY_KEY = "gp_barangay";
const uid = () => Math.random().toString(36).slice(2, 10);

function loadChat(): { msgs: Msg[]; activeId: string | null; lastServiceId: string | null } {
  try {
    const raw = sessionStorage.getItem(CHAT_KEY);
    if (raw) {
      const v = JSON.parse(raw);
      if (Array.isArray(v.msgs) && v.msgs.length) return v;
    }
  } catch {
    /* ignore */
  }
  return { msgs: [GREETING], activeId: null, lastServiceId: null };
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

export default function Dashboard() {
  const { user, checklist, setChecklist } = useSession();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const split = useMediaQuery("(min-width: 900px)");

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

  const [tab, setTab] = useState<"chat" | "map">("chat");
  const [fitKey, setFitKey] = useState(0);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastMsgRef = useRef<HTMLDivElement>(null);
  const watchRef = useRef<number | null>(null);
  const handledParams = useRef(false);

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
    const clean = msgs.filter((m) => !("kind" in m && m.kind === "typing")).slice(-40);
    sessionStorage.setItem(CHAT_KEY, JSON.stringify({ msgs: clean, activeId, lastServiceId }));
  }, [msgs, activeId, lastServiceId]);

  // ── keep the newest message in view ──
  useEffect(() => {
    const last = msgs[msgs.length - 1];
    const el = lastMsgRef.current;
    if (!el || !msgs.some((m) => m.role === "user")) return; // fresh page: keep the welcome in view
    if (last && "kind" in last && last.kind === "answer") el.scrollIntoView({ behavior: "smooth", block: "start" });
    else scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs[msgs.length - 1]?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const halls = useMemo(() => offices.filter((o) => o.kind === "barangay"), [offices]);
  const providerOffices = useMemo(() => offices.filter((o) => o.kind === "driving-school" || o.kind === "clinic"), [offices]);
  const govCount = useMemo(() => offices.filter((o) => o.kind === "government").length, [offices]);
  const activeMsg = msgs.find((m) => m.id === activeId && "kind" in m && m.kind === "answer") as
    | Extract<Msg, { kind: "answer" }>
    | undefined;
  const answerOffice = activeMsg ? activeMsg.data.barangay ?? (activeMsg.data.office?.kind === "online" ? null : activeMsg.data.office) : null;
  const focus = override ?? answerOffice;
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
  const pushAnswer = useCallback(
    (intro: string, language: Language, data: AnswerData) => {
      const id = uid();
      setMsgs((m) => [...m.filter((x) => !("kind" in x && x.kind === "typing")), { id, role: "bot", kind: "answer", intro, language, data }]);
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

  const ask = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q || busy) return;
      setBusy(true);
      setInput("");
      setMsgs((m) => [...m, { id: uid(), role: "user", text: q }, { id: "typing", role: "bot", kind: "typing" }]);
      try {
        const r = await api.ask(q, lastServiceId, barangayId);
        if (r.type === "answer") {
          pushAnswer(r.intro, r.language, {
            service: r.service,
            office: r.office,
            barangay: r.barangay,
            intent: r.intent,
            alternatives: r.alternatives,
          });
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
            },
          ]);
        }
      } catch (err) {
        setMsgs((m) => [
          ...m.filter((x) => !("kind" in x && x.kind === "typing")),
          { id: uid(), role: "bot", kind: "text", text: (err as ApiError).message, tone: "error", retry: q },
        ]);
      } finally {
        setBusy(false);
        if (split) inputRef.current?.focus();
      }
    },
    [busy, lastServiceId, barangayId, pushAnswer, split],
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
      try {
        const { service, office } = await api.service(serviceId);
        const brgy = service.officeId === "barangay" ? halls.find((h) => h.id === barangayId) ?? null : null;
        pushAnswer(`Here's the GovPath record for the ${service.title}.`, "en", {
          service,
          office: brgy ?? office,
          barangay: brgy,
          intent: "general",
          alternatives: [],
        });
      } catch (err) {
        setMsgs((m) => [
          ...m.filter((x) => !("kind" in x && x.kind === "typing")),
          { id: uid(), role: "bot", kind: "text", text: (err as ApiError).message, tone: "error" },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [busy, halls, barangayId, pushAnswer],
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
    if (q) void ask(q);
    else if (service) void askService(service);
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
    async (target: Office | null, opts: { mode?: TravelMode; from?: Start } = {}) => {
      if (!hasPin(target)) {
        toast("This office has no map pin yet.", "error");
        return;
      }
      setNavigating(false);
      setStepIdx(0);
      setRouteState({ status: "loading", officeId: target.id });
      if (!split) {
        setTab("map");
        setFitKey((k) => k + 1);
      }
      try {
        const from = opts.from ?? (await resolveStart());
        const result = await api.route(from.point, [target.lat, target.lng], opts.mode ?? mode);
        setRouteState({ status: "ready", result, officeId: target.id });
      } catch (err) {
        setRouteState({ status: "idle" });
        toast((err as ApiError).message, "error");
      }
    },
    [mode, resolveStart, split, toast],
  );

  const changeMode = (m: TravelMode) => {
    setMode(m);
    if (routeState.status === "ready" && focus) void routeTo(focus, { mode: m });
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
      if (routeState.status === "ready" && focus) void routeTo(focus, { from: s });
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
    if (focus) void routeTo(focus, { from: s });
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
  const save = async (data: AnswerData) => {
    const id = data.service.id;
    if (!user) {
      const qs = new URLSearchParams({ next: "/ask", save: id });
      if (data.barangay) qs.set("barangay", data.barangay.id);
      navigate(`/auth?${qs.toString()}`);
      return;
    }
    if (savedIds.has(id)) {
      navigate("/checklist");
      return;
    }
    setSavingId(id);
    try {
      const { items } = await api.saveToChecklist(id, data.barangay?.id ?? null);
      setChecklist(items);
      toast(`Saved to your checklist: ${data.service.shortTitle}.`, "ok");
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
  const showChat = split || tab === "chat";
  const showMap = split || tab === "map";

  // ── render ──
  return (
    <div className="dash">
      <AppHeader />

      {!split && (
        <div className="dash-tabs" role="tablist" aria-label="View">
          <button type="button" role="tab" aria-selected={tab === "chat"} className={tab === "chat" ? "is-on" : ""} onClick={() => setTab("chat")}>
            <Icon name="chat" size={16} /> Chat
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "map"}
            className={tab === "map" ? "is-on" : ""}
            onClick={() => {
              setTab("map");
              setFitKey((k) => k + 1);
            }}
          >
            <Icon name="map" size={16} /> Map
            {focus && <span className="tab-dot" aria-label="An office is matched" />}
          </button>
        </div>
      )}

      <main className="dash-main">
        <section className="chat" hidden={!showChat} aria-label="Ask GovPath">
          <div className="chat-scroll" ref={scrollRef}>
            <div className={`chat-col ${fresh ? "is-fresh" : ""}`}>
              {msgs.map((m, i) => {
                const isLast = i === msgs.length - 1;
                const ref = isLast ? lastMsgRef : undefined;
                if (m.role === "user")
                  return (
                    <div key={m.id} ref={ref} className="bubble bubble-user">
                      {m.text}
                    </div>
                  );
                if (m.kind === "typing")
                  return (
                    <div key={m.id} ref={ref} className="bubble bubble-bot bubble-typing" aria-live="polite">
                      <span className="dots" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      Searching verified records…
                    </div>
                  );
                if (m.kind === "text")
                  return (
                    <div key={m.id} ref={ref} className="bot-group">
                      <div className={`bubble bubble-bot ${m.tone ? `bubble-${m.tone}` : ""}`}>
                        {m.tone === "warn" && <Icon name="info" size={16} />}
                        {m.tone === "error" && <Icon name="alert" size={16} />}
                        <span>{m.text}</span>
                      </div>
                      {m.retry && (
                        <button type="button" className="chip chip-accent" onClick={() => void ask(m.retry!)}>
                          Try again
                        </button>
                      )}
                      {m.id !== "greeting" && m.suggestions && m.suggestions.length > 0 && (
                        <div className="suggestions">
                          {m.suggestions.map((s) => (
                            <button key={s} type="button" className="chip" disabled={busy} onClick={() => void ask(s)}>
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                return (
                  <div key={m.id} ref={ref} className="bot-group">
                    <div className="bubble bubble-bot bubble-intro">
                      <span>{m.intro}</span>
                      {m.language !== "en" && <span className="lang-chip">{LANGUAGE_NAME[m.language]}</span>}
                    </div>
                    <AnswerCard
                      data={m.data}
                      active={m.id === activeId && !override}
                      saved={savedIds.has(m.data.service.id)}
                      saving={savingId === m.data.service.id}
                      routing={routeLoading && m.id === activeId}
                      barangayHalls={halls}
                      districts={districts}
                      onFocus={() => {
                        setActiveId(m.id);
                        setOverride(null);
                      }}
                      onRoute={() => {
                        setActiveId(m.id);
                        setOverride(null);
                        void routeTo(m.data.barangay ?? m.data.office);
                      }}
                      onSave={() => void save(m.data)}
                      onBarangay={(hall) => chooseBarangay(m.id, hall)}
                      onAsk={(id) => {
                        const title = id === m.data.service.id ? m.data.service.title : undefined;
                        void askService(id, { echo: title ?? m.data.alternatives.find((a) => a.id === id)?.title ?? "Show the related service" });
                      }}
                      providers={providerOffices}
                      providerFrom={start && start.kind !== "sample" ? { point: start.point, label: start.label.toLowerCase() } : null}
                      onProvider={(o) => {
                        setLayers((l) => ({ ...l, providers: true }));
                        setActiveId(m.id);
                        setOverride(o);
                        if (!split) {
                          setTab("map");
                          setFitKey((k) => k + 1);
                        }
                      }}
                      onShowProviders={() => {
                        setLayers((l) => ({ ...l, providers: true }));
                        setActiveId(m.id);
                        if (!split) {
                          setTab("map");
                          setFitKey((k) => k + 1);
                        }
                        toast("Driving schools and clinics are now on the map. Tap a pin for details.", "info");
                      }}
                    />
                  </div>
                );
              })}
              {fresh && <Welcome disabled={busy} onAsk={(q) => void ask(q)} />}
            </div>
          </div>

          <form className="composer" onSubmit={onSubmit}>
            <div className="composer-row">
              <label htmlFor="ask-input" className="sr-only">
                Ask about a requirement, fee, or office
              </label>
              <input
                id="ask-input"
                ref={inputRef}
                type="text"
                autoComplete="off"
                enterKeyHint="send"
                maxLength={500}
                placeholder="Ask about a requirement, fee, or office..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button type="submit" className="btn-primary" aria-label="Send" disabled={busy || !input.trim()}>
                {busy ? <Spinner /> : <Icon name="send" size={16} />}
                <span className="send-label">Send</span>
              </button>
            </div>
            <p className="composer-hint">English, Filipino or Hiligaynon · answers cite the GovPath reference, never guesses</p>
          </form>
        </section>

        <aside className="map-panel" hidden={!showMap} aria-label="Office map">
          <div className="map-head">
            <div className="map-title">
              Office map
              <span className="map-count">{offices.length ? `${govCount} offices · ${halls.length} barangay halls` : ""}</span>
            </div>
            <div className="layer-chips" role="group" aria-label="Map layers">
              <button
                type="button"
                className={`layer-chip ${layers.barangay ? "is-on" : ""}`}
                aria-pressed={layers.barangay}
                onClick={() => setLayers((l) => ({ ...l, barangay: !l.barangay }))}
              >
                <span className="swatch swatch-barangay" /> Barangay halls
              </button>
              <button
                type="button"
                className={`layer-chip ${layers.providers ? "is-on" : ""}`}
                aria-pressed={layers.providers}
                onClick={() => setLayers((l) => ({ ...l, providers: !l.providers }))}
              >
                <span className="swatch swatch-provider" /> LTO providers
              </button>
            </div>
          </div>

          <div className="map-wrap">
            <ErrorBoundary
              fallback={
                <div className="map-overlay-msg">
                  <Icon name="alert" size={16} /> The map couldn't load. Reload the page to try again — answers still work.
                </div>
              }
            >
            <Suspense fallback={<div className="map-overlay-msg" role="status">Loading map…</div>}>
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
                setOverride(o);
                void routeTo(o);
              }}
              fitKey={fitKey}
            />
            </Suspense>
            </ErrorBoundary>
            {mapError && (
              <div className="map-overlay-msg">
                <Icon name="alert" size={16} /> Office pins couldn't load. Is the GovPath API running?
              </div>
            )}
            {mapSuggest.length > 0 && (
              <details className="map-suggest" key={`${activeId}-${split}`} open={split}>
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
            <div className="legend" aria-label="Legend">
              <div>
                <span className="legend-dot dot-match" />
                Matched office
              </div>
              <div>
                <span className="legend-dot dot-office" />
                Other offices
              </div>
              {layers.barangay && (
                <div>
                  <span className="legend-dot dot-barangay" />
                  Barangay halls
                </div>
              )}
              {layers.providers && (
                <div>
                  <span className="legend-dot dot-provider" />
                  Schools &amp; clinics
                </div>
              )}
              {start && (
                <div>
                  <span className={`legend-dot ${start.kind === "gps" ? "dot-me" : "dot-start"}`} />
                  {start.kind === "gps" ? "Your location" : "Start point"}
                </div>
              )}
            </div>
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
                    <a className="btn-ghost" href={gmapsUrl} target="_blank" rel="noreferrer">
                      Google Maps <Icon name="external" size={14} />
                    </a>
                  )}
                  <button type="button" className="btn-primary" onClick={() => setNavigating(false)}>
                    End navigation
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="foot-office">
                  <span className="foot-office-dot" />
                  <div>
                    <div className="foot-office-name">{focus.name}</div>
                    <div className="foot-office-meta">{coordLabel(focus)}</div>
                  </div>
                </div>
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
                      ? "Live routing is unavailable — showing a straight-line estimate."
                      : route.source === "jeepney"
                        ? "Jeepney routes come from OpenStreetMap. The time assumes 4.5 km/h walking and 14 km/h riding with no waiting, and no fare is shown — ask the driver where to get off."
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
                    <button type="button" className="btn-primary btn-block" onClick={() => { setNavigating(true); setStepIdx(0); }}>
                      Start navigation
                    </button>
                    <button type="button" className="icon-btn" aria-label="Clear route" title="Clear route" onClick={resetRoute}>
                      <Icon name="x" size={16} />
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn-primary btn-block" disabled={routeLoading} onClick={() => void routeTo(focus)}>
                    {routeLoading ? <Spinner /> : <Icon name="navigate" size={16} />}
                    {routeLoading ? "Finding the best route…" : "Route to this office"}
                  </button>
                )}
              </>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
