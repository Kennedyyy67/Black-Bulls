/**
 * Fill every barangay-hall pin from official boundaries: NAMRIA polygons tagged with PSA PSGC
 * codes, published as barangays.geojson by github.com/bendlikeabamboo/barangay-boundaries-repository
 * (MIT). A geocoded pin is kept only when it lies inside its own barangay's polygon; otherwise (missing,
 * or a Nominatim match in the wrong place) the hall gets a point inside the barangay, source "boundary-centre".
 * The replaced Nominatim results are not kept: delete a pin from barangay-coords.json to geocode it again.
 *
 * Optionally, hall listings from OpenStreetMap and Overture Maps replace those pins: a listing is used only when it
 * is named like a barangay hall, lies inside its own barangay's boundary and carries that barangay's name (or is the
 * only hall listed inside it). Candidates that disagree with each other are printed for a person to look at.
 * shortcut: the committed pin file is the starting point, so a pin that came from a listing and no longer matches one
 * falls back to the barangay centre (its old Nominatim result is gone); if the listing files change, re-run from the
 * barangay-coords.json of the commit before the first listing run.
 *
 *   gh release download v2026.4.13.0 -R bendlikeabamboo/barangay-boundaries-repository -p barangays.geojson
 *   curl -o osm.json --data-urlencode 'data=[out:json][timeout:100];nwr["name"](10.60,122.40,10.85,122.70);out center tags;' https://overpass-api.de/api/interpreter
 *   duckdb -f backend/scripts/pin-overture.sql        # writes backend/data/overture-iloilo.csv
 *   npm run boundary-pins --workspace backend -- path/to/barangays.geojson [osm.json] [overture-iloilo.csv]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { BARANGAYS, DISTRICTS, barangayId } from "../src/data/barangays.js";

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, "../src/data/barangay-coords.json");

type Entry = { lat: number; lng: number; source: "geocoded" | "boundary-centre" | "district-centroid" | "osm-hall" | "overture-hall" };
type Ring = Array<[number, number]>;
interface Feature {
  properties: { ADM3_EN: string; ADM4_EN: string };
  geometry: { type: "Polygon"; coordinates: Ring[] } | { type: "MultiPolygon"; coordinates: Ring[][] };
}

const [file, osmFile, overtureFile] = process.argv.slice(2);
if (!file) throw new Error("Usage: boundary-pins <barangays.geojson> [osm.json] [overture-iloilo.csv]");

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

// ---------- hall listings (OpenStreetMap, Overture Maps) ----------

interface Hall { source: "osm-hall" | "overture-hall"; name: string; lat: number; lng: number; rank: number }

/** named like a barangay hall: "Barangay Hall", "Brgy. Hall", "Brgy. X Barangay Hall", "Hall of Barangay X" */
const HALL_NAME = /\b(barangay|brgy\.?|brg\.?|bgy\.?)\b.*\b(hall|office|building)\b|\bhall\b.*\b(barangay|brgy)\b|\bbahay pamahalaan\b.*\b(barangay|brgy)\b/i;
/** things that carry the word but are not the hall: clinics, shops, schools, the league of barangays ... */
const NOT_A_HALL = /health|clinic|pharmacy|school|church|chapel|court|gym|inasal|liga ng|sangguniang|hotel|inn\b|lodge|restaurant|store|market|police|tanod|day ?care|fire|library|cooperative|bank|\bpurok\b/i;
const OVERTURE_HALL_CATEGORIES = new Set(["government_office", "community_and_government", "town_hall", "community_center", "city_hall", ""]);

/** Minimal CSV reader for the DuckDB export (quoted fields, doubled quotes, newlines inside quotes). */
function parseCsv(text: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...rest] = rows;
  return rest.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

function loadHalls(): Hall[] {
  const halls: Hall[] = [];
  if (osmFile) {
    type El = { lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };
    for (const e of JSON.parse(readFileSync(osmFile, "utf8")).elements as El[]) {
      const name = e.tags?.name;
      const lat = e.lat ?? e.center?.lat;
      const lng = e.lon ?? e.center?.lon;
      if (!name || lat == null || lng == null || NOT_A_HALL.test(name)) continue;
      if (HALL_NAME.test(name) || (e.tags?.amenity === "townhall" && /\b(barangay|brgy)\b/i.test(name))) halls.push({ source: "osm-hall", name, lat, lng, rank: 1 });
    }
  }
  if (overtureFile) {
    for (const r of parseCsv(readFileSync(overtureFile, "utf8"))) {
      if (!r.name || !r.lat || !r.lng || NOT_A_HALL.test(r.name) || !OVERTURE_HALL_CATEGORIES.has(r.category)) continue;
      if (HALL_NAME.test(r.name)) halls.push({ source: "overture-hall", name: r.name, lat: Number(r.lat), lng: Number(r.lng), rank: 2 - Number(r.confidence || 0) });
    }
  }
  return halls;
}

const hallListings = loadHalls();
const hallsReview: string[] = [];
const hallsUsed: string[] = [];

/** the name as people write it on a sign: no brackets, "Brgy."/"Barangay" and "Hall" words dropped */
const bare = (s: string) => plain(s).replace(/\b(barangay|brgy|brg|bgy|hall|office|building|of|the|ng|sang)\b/g, " ").replace(/\s+/g, " ").trim();

/**
 * The listing to use for this barangay, or null. It must lie inside the barangay, and either carry its name or be
 * the only hall listed inside it. When several qualify, OpenStreetMap beats Overture and a higher confidence wins;
 * qualifying listings more than 75 m apart are reported.
 */
function hallFor(f: Feature, brgyName: string): Hall | null {
  const mine = bare(brgyName);
  const inside = hallListings.filter((h) => within(f, h.lat, h.lng));
  // the listing's name must be this barangay's name and nothing more: "Dungon-C" is not Dungon, "Timawa Tanza II" is not "Timawa Tanza I"
  const extra = (h: Hall) => bare(h.name).replace(mine, " ").replace(/\b(bahay|pamahalaan|jaro|molo|la|paz|mandurriao|lapuz|villa|de|arevalo|iloilo|city|proper)\b/g, " ").replace(/\s+/g, " ").trim();
  const named = inside.filter((h) => bare(h.name).includes(mine) && mine.length >= 3 && extra(h) === "");
  const unnamed = inside.filter((h) => bare(h.name) === "");
  const pool = named.length ? named : inside.length === 1 && unnamed.length === 1 ? unnamed : [];
  if (!pool.length) return null;
  pool.sort((a, b) => a.rank - b.rank);
  const best = pool[0];
  const far = pool.filter((h) => km(h, best) > 0.075);
  if (far.length) hallsReview.push(`${brgyName}: using ${best.source} "${best.name}", also ${far.map((h) => `${h.source} "${h.name}" ${(km(h, best) * 1000).toFixed(0)} m away`).join("; ")}`);
  return best;
}

// listings left out on purpose: Infante's sits 1 m from a bus-stop node, M.V. Hechanova's has confidence 0.55 (the lowest)
const NO_LISTING = new Set(["brgy-molo-infante", "brgy-jaro-m-v-hechanova"]);

const existing: Record<string, Entry> = JSON.parse(readFileSync(OUT, "utf8"));
const out: Record<string, Entry> = {};
const unmatched: string[] = [];
let kept = 0;
let filled = 0;
let listed = 0;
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
    const hall = NO_LISTING.has(id) ? null : hallFor(f, name);
    if (hall) {
      out[id] = { lat: hall.lat, lng: hall.lng, source: hall.source };
      listed++;
      hallsUsed.push(`${district} · ${name}: ${hall.source} "${hall.name}"`);
    } else if (g?.source === "geocoded" && within(f, g.lat, g.lng)) {
      out[id] = g;
      kept++;
    } else {
      out[id] = { ...c, source: "boundary-centre" };
      filled++;
    }
  }
}
if (unmatched.length) throw new Error(`No boundary found for:\n${unmatched.join("\n")}`);
if (hallsUsed.length) console.log(`Hall listings used:\n  ${hallsUsed.join("\n  ")}`);
if (hallsReview.length) console.log(`Several hall listings inside one barangay, please check:\n  ${hallsReview.join("\n  ")}`);
if (prefixOnly.length) console.log(`Matched by name prefix only, please check:\n  ${prefixOnly.join("\n  ")}`);

const body = Object.entries(out).sort(([a], [b]) => a.localeCompare(b));
writeFileSync(OUT, JSON.stringify(Object.fromEntries(body), null, 2) + "\n");
writeFileSync(
  OUT.replace(/\.json$/, ".ts"),
  [
    "/**",
    " * Barangay-hall pins: a hall listed in OpenStreetMap or Overture Maps inside its own barangay where there is one,",
    " * else Nominatim-geocoded where that agrees with the official NAMRIA/PSA boundary, else the boundary's centre. Generated by `npm run boundary-pins --workspace backend` — do not edit by hand.",
    " */",
    'export type CoordEntry = { lat: number; lng: number; source: "geocoded" | "boundary-centre" | "district-centroid" | "osm-hall" | "overture-hall" };',
    "",
    "export const BARANGAY_COORDS: Record<string, CoordEntry> = {",
    ...body.map(([k, v]) => `  "${k}": { lat: ${v.lat}, lng: ${v.lng}, source: "${v.source}" },`),
    "};",
    "",
  ].join("\n"),
);
console.log(`${listed} pins from hall listings, ${kept} geocoded pins kept, ${filled} filled from boundaries.`);
