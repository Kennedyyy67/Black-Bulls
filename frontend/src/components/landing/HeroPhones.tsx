import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LogoMark } from "../Logo";
import { useLanguage } from "../../lib/i18n";
import { usePhoneText } from "./text";
import { DEMO_QUESTIONS, REQUIREMENT_COUNT, reached, useHeroDemo, type DemoPhase, type DemoState } from "./useHeroDemo";

/**
 * Two phone mockups for the hero: an answer screen in front, a map screen behind.
 * They play a short demo of someone using GovPath (see useHeroDemo).
 * Decorative only (aria-hidden): the content is an illustrative example, not live data.
 */

// Illustrative route from Jaro towards the city proper, and nearby office pins.
const ROUTE: Array<[number, number]> = [
  [10.724, 122.5568], [10.7195, 122.5577], [10.714, 122.559],
  [10.7085, 122.5603], [10.7035, 122.5622], [10.6985, 122.5641],
];
const NEARBY: Array<[number, number]> = [
  [10.718, 122.566], [10.7065, 122.552], [10.699, 122.572], [10.715, 122.55],
];
const PHONE_WIDTH = 300;
const PHONE_HEIGHT = PHONE_WIDTH * 2.1; // phone width × aspect ratio, in px at scale 1
const BACK_PHONE_DROP = 70; // how far the map phone sits below the front phone

function StatusBar() {
  const { language } = useLanguage();
  return (
    <>
      <div className="phone-island" />
      <div className="phone-status">
        <span>9:41</span>
        <span className="phone-status-icons">
          <svg width="16" height="11" viewBox="0 0 16 11"><rect x="0" y="7" width="3" height="4" rx="1" fill="currentColor" /><rect x="4.3" y="5" width="3" height="6" rx="1" fill="currentColor" /><rect x="8.6" y="2.5" width="3" height="8.5" rx="1" fill="currentColor" /><rect x="12.9" y="0" width="3" height="11" rx="1" fill="currentColor" /></svg>
          <svg width="24" height="11" viewBox="0 0 24 11"><rect x=".5" y=".5" width="20" height="10" rx="3" fill="none" stroke="currentColor" opacity=".5" /><rect x="2" y="2" width="15" height="7" rx="1.5" fill="currentColor" /><rect x="21.5" y="3.5" width="2" height="4" rx="1" fill="currentColor" opacity=".5" /></svg>
        </span>
      </div>
      <div className="phone-appbar">
        <span className="phone-logo"><LogoMark size={26} />GovPath</span>
        <span className="phone-lang">{language.toUpperCase()} ▾</span>
      </div>
    </>
  );
}

const SCREEN_WIDTH = 282; // phone width minus its bezel, in px at scale 1

/** A touch indicator that glides to whatever the demo is about to tap. */
function Finger({ screen, finger }: { screen: RefObject<HTMLDivElement | null>; finger: DemoState["finger"] }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const s = screen.current;
    const target = finger.to ? s?.querySelector<HTMLElement>(`[data-touch="${finger.to}"]`) : null;
    if (!s || !target) return; // no target: stay put and fade out
    const box = s.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const scale = box.width / SCREEN_WIDTH; // the phones are zoomed to fit the hero
    setPos({ x: (t.left - box.left + t.width / 2) / scale, y: (t.top - box.top + t.height / 2) / scale });
  }, [screen, finger.to]);

  return (
    <span className={`phone-finger ${finger.to && pos ? "is-on" : ""}`} style={pos ? { left: pos.x, top: pos.y } : undefined}>
      {finger.tap > 0 && <span key={finger.tap} className="phone-tap" />}
    </span>
  );
}

function AnswerScreen({ demo }: { demo: DemoState }) {
  const screen = useRef<HTMLDivElement>(null);
  const at = (phase: DemoPhase) => reached(demo, phase);
  const ready = demo.ticks >= REQUIREMENT_COUNT;
  const t = usePhoneText();
  const { language } = useLanguage();
  const REQUIREMENTS: Array<[string, string]> = [
    [t.r1, t.mandatory],
    [t.r2, t.conditional],
    [t.r3, t.jobseekers],
  ];

  return (
    <div className="phone">
      <div className="phone-screen" ref={screen}>
        <StatusBar />
        <div className="phone-body">
          {!at("sent") && (
            <div className="phone-empty">
              <strong>{t.emptyTitle}</strong>
              <span>{t.emptySub}</span>
            </div>
          )}
          {at("sent") && <div className="phone-q phone-rise">{DEMO_QUESTIONS[language]}</div>}
          {demo.phase === "thinking" && (
            <div className="phone-dots phone-rise">
              <i />
              <i />
              <i />
            </div>
          )}
          {at("answer") && (
            <>
              <div className="phone-card phone-rise">
                <div className="phone-card-head">
                  <div><small>Philippine Statistics Authority</small><strong>PSA Birth Certificate</strong></div>
                  <span className="phone-badge">{t.cited}</span>
                </div>
                <div className="phone-facts">
                  <div><small>{t.printed}</small><b>₱155</b></div>
                  <div><small>{t.outlet}</small><b>15 min</b></div>
                </div>
                <ul className="phone-list">
                  {REQUIREMENTS.map(([label, level], i) => (
                    <li key={i}>
                      <i className={demo.ticks > i ? "is-on" : ""} data-touch={`tick-${i}`}>✓</i>
                      <span>{label}<em>{level}</em></span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="phone-src phone-rise">{t.source} <u>psa.gov.ph</u></div>
            </>
          )}
        </div>
        <div className="phone-cta">
          {at("answer") && (
            <span
              className={`phone-go phone-rise ${ready ? "" : "is-locked"} ${demo.phase === "routing" ? "is-pressed" : ""}`}
              data-touch="route"
            >
              {ready ? t.route : t.locked}
            </span>
          )}
          <span className={`phone-follow ${demo.typed ? "has-text" : ""}`} data-touch="input">
            <span>
              {demo.typed || (at("answer") ? t.followUp : t.ask)}
              {demo.phase === "typing" && <i className="phone-caret" />}
            </span>
            <b className={`phone-send ${demo.typed ? "is-on" : ""}`} data-touch="send">↑</b>
          </span>
        </div>
        <div className="phone-homebar" />
        <Finger screen={screen} finger={demo.finger} />
      </div>
    </div>
  );
}

function MapScreen({ routed }: { routed: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const t = usePhoneText();

  useEffect(() => {
    if (!el.current) return;
    const accent = getComputedStyle(el.current).getPropertyValue("--hero-blue").trim() || "#2D45B0";
    const m = L.map(el.current, {
      zoomControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      touchZoom: false,
      boxZoom: false,
      keyboard: false,
    }).setView([10.7112, 122.5605], 13);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(m);
    m.attributionControl.setPrefix(false);
    // pathLength 1 lets CSS draw the route in from start to end
    for (const line of [
      L.polyline(ROUTE, { color: "#fff", weight: 8, interactive: false, className: "hero-route-line" }).addTo(m),
      L.polyline(ROUTE, { color: accent, weight: 4, interactive: false, className: "hero-route-line" }).addTo(m),
    ])
      line.getElement()?.setAttribute("pathLength", "1");
    const icon = (cls: string, size: number, anchor: [number, number]) =>
      L.divIcon({ className: "", html: `<div class="${cls}"></div>`, iconSize: [size, size], iconAnchor: anchor });
    L.marker(ROUTE[0], { icon: icon("hero-pin-you", 18, [9, 9]), interactive: false }).addTo(m);
    L.marker(ROUTE[ROUTE.length - 1], { icon: icon("hero-pin hero-pin-dest", 26, [13, 26]), interactive: false }).addTo(m);
    for (const p of NEARBY) L.marker(p, { icon: icon("hero-pin hero-pin-sm", 18, [9, 18]), interactive: false }).addTo(m);

    const ro = new ResizeObserver(() => m.invalidateSize({ pan: false }));
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
    };
  }, []);

  return (
    <div className="phone">
      <div className="phone-screen">
        <StatusBar />
        <div className={`phone-map ${routed ? "is-routed" : ""}`}>
          <div className="phone-map-canvas" ref={el} />
          <div className="phone-map-search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
            {t.nearest}
          </div>
          <div className="phone-sheet">
            <strong>PSA Serbilis outlet</strong>
            <small>{t.bringId}</small>
            <div className="phone-steps"><span>{t.walk}</span><span>{t.jeepney}</span><span>{t.walk}</span></div>
            <span className="phone-go">{t.start}</span>
          </div>
        </div>
        <div className="phone-homebar" />
      </div>
    </div>
  );
}

export function HeroPhones() {
  const box = useRef<HTMLDivElement>(null);
  const { language } = useLanguage();
  const demo = useHeroDemo(box, DEMO_QUESTIONS[language]);

  // Size the phones to the hero: on desktop they fill its height; on phones and tablets,
  // where they sit under the text, they stay well under a screen tall so they read as an illustration.
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const fit = () => {
      const w = window.innerWidth;
      const scale =
        w > 860
          ? Math.min(1, (node.clientHeight - 10) / (PHONE_HEIGHT + BACK_PHONE_DROP))
          : Math.min(1, (window.innerHeight * 0.6) / PHONE_HEIGHT, (w - 140) / PHONE_WIDTH);
      node.style.setProperty("--phone-scale", scale.toFixed(3));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  return (
    <div className={`hero-phones ${demo.fading ? "is-fading" : ""}`} ref={box} aria-hidden="true">
      <AnswerScreen demo={demo} />
      <MapScreen routed={demo.phase === "routed"} />
    </div>
  );
}
