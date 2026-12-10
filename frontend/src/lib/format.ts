import type { FeeTag, Language, Office } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-27" → "Nov 27, 2026" (no timezone drift) */
export function formatDate(iso: string | null | undefined): string {
  if (!iso || typeof iso !== "string") return "not recorded"; // stored data is shown as-is, so a bad value must not crash the page
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export function formatDistance(m: number): string {
  if (m < 950) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(m < 9500 ? 1 : 0)} km`;
}

export function formatDuration(s: number): string {
  const min = Math.max(1, Math.round(s / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h} hr ${r} min` : `${h} hr`;
}

export const LANGUAGE_NAME: Record<Language, string> = {
  en: "English",
  fil: "Filipino",
  hil: "Hiligaynon",
};

/** colour family for a fee/requirement tag */
export function tagTone(tag: FeeTag | "Mandatory" | "Conditional"): "accent" | "ok" | "warn" | "muted" {
  switch (tag) {
    case "Mandatory":
    case "Fixed":
      return "accent";
    case "Waived":
      return "ok";
    case "Conditional":
    case "Supplied":
    case "Estimate":
    case "Unverified":
      return "warn";
    default:
      return "muted";
  }
}

export function coordLabel(o: Office): string {
  switch (o.coordSource) {
    case "supplied-plus-code":
      return "Pin from supplied Plus Code";
    case "geocoded":
      return o.kind === "barangay" ? "Approximate — marks the barangay, not the hall" : "Pin geocoded from address";
    case "boundary-centre":
      return "Approximate — centre of the barangay";
    case "cross-checked":
      return "Cross-checked: map listing matches its street address";
    case "osm":
      return "Pin from OpenStreetMap, not yet checked on site";
    case "overture":
      return "Pin from a map listing (Overture Maps), not yet cross-checked";
    case "street-address":
      return "Approximate — on the street in its address";
    case "district-centroid":
      return "Approximate — near district centre";
    case "approximate":
      return "Approximate pin";
    default:
      return "No map pin";
  }
}

export function hasPin(o: Office | null | undefined): o is Office & { lat: number; lng: number } {
  return !!o && typeof o.lat === "number" && typeof o.lng === "number";
}

export function haversine(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Iloilo City Hall — used to decide whether a GPS fix is "in Iloilo" */
export const ILOILO_CENTER: [number, number] = [10.6969, 122.5644];
/** Fallback start for demos outside Iloilo: SM City Iloilo, Mandurriao */
export const SAMPLE_START = { name: "SM City Iloilo (sample start)", point: [10.71395, 122.55135] as [number, number] };
