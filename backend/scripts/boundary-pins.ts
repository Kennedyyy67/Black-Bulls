/**
 * Fill every barangay-hall pin from official boundaries: NAMRIA polygons tagged with PSA PSGC
 * codes, published as barangays.geojson by github.com/bendlikeabamboo/barangay-boundaries-repository
 * (MIT). A geocoded pin is kept only when it lies inside its own barangay's polygon; otherwise (missing,
 * or a Nominatim match in the wrong place) the hall gets a point inside the barangay, source "boundary-centre".
 * The replaced Nominatim results are not kept: delete a pin from barangay-coords.json to geocode it again.
 *
 *   gh release download v2026.4.13.0 -R bendlikeabamboo/barangay-boundaries-repository -p barangays.geojson
 *   npm run boundary-pins --workspace backend -- path/to/barangays.geojson
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { BARANGAYS, DISTRICTS, barangayId } from "../src/data/barangays.js";

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, "../src/data/barangay-coords.json");

type Entry = { lat: number; lng: number; source: "geocoded" | "boundary-centre" | "district-centroid" };
type Ring = Array<[number, number]>;
interface Feature {
  properties: { ADM3_EN: string; ADM4_EN: string };
  geometry: { type: "Polygon"; coordinates: Ring[] } | { type: "MultiPolygon"; coordinates: Ring[][] };
}

const file = process.argv[2];
if (!file) throw new Error("Usage: boundary-pins <barangays.geojson>");

/** signed area (shoelace) of a ring, in square degrees */
const area = (r: Ring) => r.reduce((a, p, i) => (i ? a + (r[i - 1][0] * p[1] - p[0] * r[i - 1][1]) / 2 : 0), 0);

/** is the point inside the ring? (ray casting; points exactly on an edge may go either way) */
function inside(lat: number, lng: number, r: Ring): boolean {
  let yes = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i];
    const [xj, yj] = r[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) yes = !yes;
  }
  return yes;
}

/** the outer ring of every part of the barangay (islands count; holes are ignored) */
const outerRings = (f: Feature): Ring[] => (f.geometry.type === "Polygon" ? [f.geometry.coordinates[0]] : f.geometry.coordinates.map((p) => p[0]));
const within = (f: Feature, lat: number, lng: number) => outerRings(f).some((r) => inside(lat, lng, r));

/**
 * The area centre of the barangay's largest part. A concave barangay can have its centre outside itself,
 * so when it does the pin moves to the nearest point of a fine grid that lies inside.
 */
function centre(f: Feature): { lat: number; lng: number } {
  const r = outerRings(f).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];
  const a = area(r) * 2;
  let x = 0;
  let y = 0;
  for (let i = 0; i < r.length - 1; i++) {
    const k = r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
    x += (r[i][0] + r[i + 1][0]) * k;
    y += (r[i][1] + r[i + 1][1]) * k;
  }
  const c = a ? { lng: x / (3 * a), lat: y / (3 * a) } : { lng: r[0][0], lat: r[0][1] };
  if (inside(c.lat, c.lng, r)) return c;
  const lats = r.map((p) => p[1]);
  const lngs = r.map((p) => p[0]);
  let best = { ...c, d: Infinity };
  for (let i = 0; i <= 60; i++) {
    for (let j = 0; j <= 60; j++) {
      const lat = Math.min(...lats) + ((Math.max(...lats) - Math.min(...lats)) * i) / 60;
      const lng = Math.min(...lngs) + ((Math.max(...lngs) - Math.min(...lngs)) * j) / 60;
      const d = Math.hypot((lat - c.lat) * 110.6, (lng - c.lng) * 109.3);
      if (d < best.d && inside(lat, lng, r)) best = { lat, lng, d };
    }
  }
  if (!Number.isFinite(best.d)) throw new Error("A barangay has no interior point.");
  return { lat: best.lat, lng: best.lng };
}

const plain = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
/** the district named in a boundary's brackets, e.g. "San Jose (Jaro)"; other brackets are alternate names and ignored */
const DISTRICT_WORDS = new Set(["jaro", "la paz", "city proper", "arevalo", "molo", "mandurriao", "lapuz"]);
const hint = (s: string) => {
  const h = plain(s.match(/\((.*?)\)/)?.[1] ?? "");
  return DISTRICT_WORDS.has(h) ? h : "";
};

const features = (JSON.parse(readFileSync(file, "utf8")).features as Feature[]).filter(
  (f) => f.properties.ADM3_EN === "Iloilo City (Capital)",
);
const byName = new Map<string, Feature[]>();
for (const f of features) byName.set(plain(f.properties.ADM4_EN), [...(byName.get(plain(f.properties.ADM4_EN)) ?? []), f]);

/** halls the PDF names differently from the boundary file (checked by hand) */
const ALIAS: Record<string, string> = {
  "bo obrero": "obrero lapuz",
  "libertad": "libertad lapuz",
  "claudio lopez": "el 98 castilla",
};

const prefixOnly: string[] = [];

/**
 * exact name, else a unique prefix match ("Loboc" → "Loboc-Lapuz"). A boundary named "San Jose (Jaro)" only
 * matches a hall in Jaro, so a same-named barangay in another district can never be picked up. Prefix-only
 * matches are listed at the end for a person to look at.
 */
function find(name: string, district: string): Feature | null {
  const key = ALIAS[plain(name)] ?? plain(name);
  const exact = byName.get(key);
  let cands = exact ?? [...byName].filter(([k]) => k.startsWith(key) || key.startsWith(k)).flatMap(([, v]) => v);
  const d = plain(district);
  cands = cands.filter((f) => {
    const h = hint(f.properties.ADM4_EN);
    return !h || d.includes(h);
  });
  if (cands.length === 1 && !exact) prefixOnly.push(`${district} · ${name} → ${cands[0].properties.ADM4_EN}`);
  return cands.length === 1 ? cands[0] : null;
}

const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.hypot((a.lat - b.lat) * 110.6, (a.lng - b.lng) * 109.3);

const existing: Record<string, Entry> = JSON.parse(readFileSync(OUT, "utf8"));
const out: Record<string, Entry> = {};
const unmatched: string[] = [];
let kept = 0;
let filled = 0;
for (const district of DISTRICTS) {
  for (const name of BARANGAYS[district]) {
    const id = barangayId(name, district);
    const f = find(name, district);
    if (!f) {
      unmatched.push(`${district} · ${name}`);
      continue;
    }
    const c = centre(f);
    const g = existing[id];
    if (g?.source === "geocoded" && within(f, g.lat, g.lng)) {
      out[id] = g;
      kept++;
    } else {
      out[id] = { ...c, source: "boundary-centre" };
      filled++;
    }
  }
}
if (unmatched.length) throw new Error(`No boundary found for:\n${unmatched.join("\n")}`);
if (prefixOnly.length) console.log(`Matched by name prefix only, please check:\n  ${prefixOnly.join("\n  ")}`);

const body = Object.entries(out).sort(([a], [b]) => a.localeCompare(b));
writeFileSync(OUT, JSON.stringify(Object.fromEntries(body), null, 2) + "\n");
writeFileSync(
  OUT.replace(/\.json$/, ".ts"),
  [
    "/**",
    " * Barangay-hall pins: Nominatim-geocoded where that agrees with the official NAMRIA/PSA boundary,",
    " * otherwise the boundary's centre. Generated by `npm run boundary-pins --workspace backend` — do not edit by hand.",
    " */",
    'export type CoordEntry = { lat: number; lng: number; source: "geocoded" | "boundary-centre" | "district-centroid" };',
    "",
    "export const BARANGAY_COORDS: Record<string, CoordEntry> = {",
    ...body.map(([k, v]) => `  "${k}": { lat: ${v.lat}, lng: ${v.lng}, source: "${v.source}" },`),
    "};",
    "",
  ].join("\n"),
);
console.log(`${kept} geocoded pins kept, ${filled} filled from boundaries.`);
