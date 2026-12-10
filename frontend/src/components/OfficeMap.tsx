import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Office } from "../lib/types";
import { hasPin } from "../lib/format";
import { pinNote, useMapText } from "./mapText";
import { recordIn } from "../lib/recordText";
import { useLanguage } from "../lib/i18n";

export interface MapLayers {
  /** every government office; off while an answer is open, so only that answer's office shows */
  government: boolean;
  barangay: boolean;
  providers: boolean;
}

interface Props {
  offices: Office[];
  focus: Office | null;
  layers: MapLayers;
  route: Array<[number, number]> | null;
  start: { point: [number, number]; label: string; live: boolean } | null;
  activeStep: [number, number] | null;
  picking: boolean;
  onPick: (point: [number, number]) => void;
  onRouteHere: (office: Office) => void;
  /** bump to re-fit the view (e.g. when the map tab becomes visible) */
  fitKey: number;
}

const DEFAULT_VIEW: [number, number] = [10.7055, 122.5545];

function pinIcon(kind: string, size: number) {
  return L.divIcon({
    className: "",
    html: `<span class="pin pin-${kind}"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

const ICONS = {
  government: pinIcon("office", 18),
  barangay: pinIcon("barangay", 12),
  provider: pinIcon("provider", 14),
  match: L.divIcon({
    className: "",
    html: `<span class="pin pin-match"><span class="pin-pulse"></span></span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -14],
  }),
  me: L.divIcon({ className: "", html: `<span class="pin pin-me"></span>`, iconSize: [22, 22], iconAnchor: [11, 11] }),
  start: L.divIcon({ className: "", html: `<span class="pin pin-start"></span>`, iconSize: [22, 22], iconAnchor: [11, 11] }),
  step: L.divIcon({ className: "", html: `<span class="pin pin-step"></span>`, iconSize: [14, 14], iconAnchor: [7, 7] }),
};

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}


export function OfficeMap({ offices, focus, layers, route, start, activeStep, picking, onPick, onRouteHere, fitKey }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const groups = useRef<Record<string, L.LayerGroup>>({});
  /** a view change requested while the map was hidden (0×0) — applied once it has a size */
  const pending = useRef<((m: L.Map) => void) | null>(null);
  /** first load frames the offices instead of a fixed point (which was mostly sea) */
  const framed = useRef(false);

  /** run a camera move now if the map is visible, otherwise when it next becomes visible */
  const move = (fn: (m: L.Map) => void) => {
    const m = map.current;
    if (!m) return;
    const size = m.getSize();
    if (size.x > 0 && size.y > 0) {
      pending.current = null;
      try {
        fn(m);
      } catch {
        /* a camera animation must never take the page down */
      }
    } else {
      pending.current = fn;
    }
  };
  const cb = useRef({ onPick, onRouteHere, picking });
  cb.current = { onPick, onRouteHere, picking };
  // popups are built when opened, so they read the current language from here
  const mt = useMapText();
  const { language } = useLanguage();
  const text = useRef({ mt, language });
  text.current = { mt, language };

  // ── create the map once ──
  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, {
      zoomControl: false,
      attributionControl: true,
      minZoom: 11,
      maxBounds: L.latLngBounds([10.55, 122.38], [10.86, 122.75]),
      maxBoundsViscosity: 0.8,
    }).setView(DEFAULT_VIEW, 13);
    L.control.zoom({ position: "topright" }).addTo(m);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    m.attributionControl.setPrefix(false);
    for (const k of ["barangay", "provider", "government", "route", "start", "focus"]) {
      groups.current[k] = L.layerGroup().addTo(m);
    }
    m.on("click", (e: L.LeafletMouseEvent) => {
      if (cb.current.picking) cb.current.onPick([e.latlng.lat, e.latlng.lng]);
    });
    map.current = m;

    const ro = new ResizeObserver(() => {
      m.invalidateSize({ pan: false });
      const size = m.getSize();
      if (pending.current && size.x > 0 && size.y > 0) {
        const fn = pending.current;
        pending.current = null;
        try {
          fn(m);
        } catch {
          /* ignore */
        }
      }
    });
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);

  // ── popup content (DOM node so the button can call React) ──
  const popupFor = (o: Office) => {
    const div = document.createElement("div");
    div.className = "map-popup";
    const { mt: t, language: lang } = text.current;
    const kind: Record<string, string> = { government: t.government, barangay: t.barangay, "driving-school": t.school, clinic: t.clinic };
    div.innerHTML = `
      <div class="map-popup-kind">${escapeHtml(kind[o.kind] ?? t.office)}</div>
      <div class="map-popup-name">${escapeHtml(o.name)}</div>
      <div class="map-popup-addr">${escapeHtml(o.address)}</div>
      ${o.phone ? `<div class="map-popup-addr">${escapeHtml(o.phone)}</div>` : ""}
      ${o.note && o.kind !== "barangay" ? `<div class="map-popup-note">${escapeHtml(recordIn(o.note, lang))}</div>` : ""}
      <div class="map-popup-note">${escapeHtml(pinNote(o, t))}</div>
      <button type="button" class="map-popup-btn">${escapeHtml(t.routeHere)}</button>`;
    div.querySelector("button")!.addEventListener("click", () => cb.current.onRouteHere(o));
    return div;
  };

  // ── base pins ──
  useEffect(() => {
    const g = groups.current;
    if (!map.current) return;
    g.government.clearLayers();
    g.barangay.clearLayers();
    g.provider.clearLayers();
    for (const o of offices) {
      if (!hasPin(o)) continue;
      const isProvider = o.kind === "driving-school" || o.kind === "clinic";
      const layer = o.kind === "barangay" ? g.barangay : isProvider ? g.provider : g.government;
      const icon = o.kind === "barangay" ? ICONS.barangay : isProvider ? ICONS.provider : ICONS.government;
      L.marker([o.lat, o.lng], { icon, title: o.name, keyboard: true, riseOnHover: true })
        .bindPopup(() => popupFor(o), { closeButton: true, maxWidth: 260, minWidth: 200 })
        .addTo(layer);
    }
    if (!framed.current && !focus && !route) {
      const pts = offices
        .filter((o) => o.kind === "government" && hasPin(o))
        .map((o) => [o.lat, o.lng] as [number, number]);
      if (pts.length > 1) {
        framed.current = true;
        const bounds = L.latLngBounds(pts);
        move((mm) => mm.fitBounds(bounds, { padding: [56, 56], maxZoom: 15, animate: false }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offices]);

  // ── layer visibility ──
  useEffect(() => {
    const m = map.current;
    const g = groups.current;
    if (!m) return;
    const toggle = (layer: L.LayerGroup, on: boolean) => {
      if (on && !m.hasLayer(layer)) layer.addTo(m);
      if (!on && m.hasLayer(layer)) m.removeLayer(layer);
    };
    toggle(g.government, layers.government);
    toggle(g.barangay, layers.barangay);
    toggle(g.provider, layers.providers);
  }, [layers.government, layers.barangay, layers.providers]);

  // ── matched office ──
  useEffect(() => {
    const m = map.current;
    const g = groups.current.focus;
    if (!m || !g) return;
    g.clearLayers();
    if (!hasPin(focus)) return;
    L.marker([focus.lat, focus.lng], { icon: ICONS.match, zIndexOffset: 1000, title: focus.name, keyboard: true })
      .bindPopup(() => popupFor(focus), { maxWidth: 260, minWidth: 200 })
      .addTo(g);
    if (!route) {
      const target: [number, number] = [focus.lat, focus.lng];
      move((mm) => mm.flyTo(target, Math.max(mm.getZoom(), 15), { duration: 0.8 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.id, focus?.lat, focus?.lng]);

  // ── route + start ──
  useEffect(() => {
    const m = map.current;
    const g = groups.current;
    if (!m) return;
    g.route.clearLayers();
    g.start.clearLayers();
    if (start) {
      L.marker(start.point, { icon: start.live ? ICONS.me : ICONS.start, zIndexOffset: 900, title: start.label })
        .bindTooltip(start.label, { direction: "top", offset: [0, -10] })
        .addTo(g.start);
    }
    if (route && route.length > 1) {
      L.polyline(route, { color: "#ffffff", weight: 9, opacity: 0.95, lineCap: "round", lineJoin: "round" }).addTo(g.route);
      L.polyline(route, { color: "#1A4FD6", weight: 5, opacity: 1, lineCap: "round", lineJoin: "round" }).addTo(g.route);
      const bounds = L.latLngBounds(route);
      move((mm) => mm.flyToBounds(bounds, { padding: [48, 48], maxZoom: 16, duration: 0.8 }));
    } else if (start) {
      const p = start.point;
      move((mm) => mm.flyTo(p, Math.max(mm.getZoom(), 15), { duration: 0.8 }));
    }
  }, [route, start]);

  // ── live position moves without refitting ──
  useEffect(() => {
    if (!activeStep || !map.current) return;
    const g = groups.current.route;
    const marker = L.marker(activeStep, { icon: ICONS.step, zIndexOffset: 950, interactive: false }).addTo(g);
    const p = activeStep;
    move((mm) => mm.panTo(p, { animate: true }));
    return () => {
      g.removeLayer(marker);
    };
  }, [activeStep]);

  // ── re-fit when asked (tab switch) ──
  useEffect(() => {
    const m = map.current;
    if (!m || !fitKey) return;
    m.invalidateSize();
    if (route && route.length > 1) {
      const bounds = L.latLngBounds(route);
      move((mm) => mm.fitBounds(bounds, { padding: [48, 48], maxZoom: 16 }));
    } else if (hasPin(focus)) {
      const p: [number, number] = [focus.lat, focus.lng];
      move((mm) => mm.setView(p, Math.max(mm.getZoom(), 15)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  return <div ref={el} className={`map-canvas ${picking ? "is-picking" : ""}`} role="application" aria-label={mt.mapLabel} />;
}
