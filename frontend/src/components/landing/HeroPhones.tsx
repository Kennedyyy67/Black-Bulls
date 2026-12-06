import { useEffect, useLayoutEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/**
 * Two phone mockups for the hero: an answer screen in front, a map screen behind.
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
const PHONE_HEIGHT = 300 * 2.1; // phone width × aspect ratio, in px at scale 1
const BACK_PHONE_DROP = 70; // how far the map phone sits below the front phone

function StatusBar() {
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
        <span className="phone-logo"><b>GP</b>GovPath</span>
        <span className="phone-lang">HIL ▾</span>
      </div>
    </>
  );
}

function AnswerScreen() {
  return (
    <div className="phone">
      <div className="phone-screen">
        <StatusBar />
        <div className="phone-body">
          <div className="phone-q">Pila ang PSA birth certificate?</div>
          <div className="phone-card">
            <div className="phone-card-head">
              <div><small>Philippine Statistics Authority</small><strong>PSA Birth Certificate</strong></div>
              <span className="phone-badge">✓ Cited</span>
            </div>
            <div className="phone-facts">
              <div><small>Printed copy</small><b>₱155</b></div>
              <div><small>Serbilis outlet</small><b>15 min</b></div>
            </div>
            <ul className="phone-list">
              <li><i>✓</i><span>Request details for the record<em>Mandatory</em></span></li>
              <li><i>✓</i><span>Valid ID or authorization<em>Conditional</em></span></li>
              <li><i>✓</i><span>Barangay certification<em>First-time jobseekers only</em></span></li>
            </ul>
          </div>
          <div className="phone-src">Source: <u>psa.gov.ph</u></div>
        </div>
        <div className="phone-cta">
          <span className="phone-go">Route me there →</span>
          <span className="phone-follow">Ask a follow-up…</span>
        </div>
        <div className="phone-homebar" />
      </div>
    </div>
  );
}

function MapScreen() {
  const el = useRef<HTMLDivElement>(null);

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
    L.polyline(ROUTE, { color: "#fff", weight: 8, interactive: false }).addTo(m);
    L.polyline(ROUTE, { color: accent, weight: 4, interactive: false }).addTo(m);
    const icon = (cls: string, size: number, anchor: [number, number]) =>
      L.divIcon({ className: "", html: `<div class="${cls}"></div>`, iconSize: [size, size], iconAnchor: anchor });
    L.marker(ROUTE[0], { icon: icon("hero-pin-you", 18, [9, 9]), interactive: false }).addTo(m);
    L.marker(ROUTE[ROUTE.length - 1], { icon: icon("hero-pin", 26, [13, 26]), interactive: false }).addTo(m);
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
        <div className="phone-map">
          <div className="phone-map-canvas" ref={el} />
          <div className="phone-map-search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
            Nearest PSA Serbilis outlet
          </div>
          <div className="phone-sheet">
            <strong>PSA Serbilis outlet</strong>
            <small>Bring a valid ID</small>
            <div className="phone-steps"><span>Walk</span><span>Jeepney</span><span>Walk</span></div>
            <span className="phone-go">Start directions</span>
          </div>
        </div>
        <div className="phone-homebar" />
      </div>
    </div>
  );
}

export function HeroPhones() {
  const box = useRef<HTMLDivElement>(null);

  // Shrink both phones so they always fit the hero's height (full size on mobile).
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const fit = () => {
      const scale = window.innerWidth <= 860 ? 1 : Math.min(1, (node.clientHeight - 10) / (PHONE_HEIGHT + BACK_PHONE_DROP));
      node.style.setProperty("--phone-scale", scale.toFixed(3));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="hero-phones" ref={box} aria-hidden="true">
      <AnswerScreen />
      <MapScreen />
    </div>
  );
}
