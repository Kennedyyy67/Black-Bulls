/**
 * Cross-check the 17 key pins (offices, driving schools, clinics) against independent sources, the way
 * the 2 Dec 2026 pin fix was done. For each pin it reports:
 *   - the barangay the pin falls in, and how far it is from the barangay named in its address
 *   - how far it is from the street named in its address, inside that barangay
 *   - the nearest drivable road (OSRM) and what OpenStreetMap says is at the spot (Nominatim)
 *   - the nearest listings with the same name in Overture Maps and OpenStreetMap
 * A pin is "cross-checked" only when a listing sits on the street and in the barangay of its address.
 * Nothing is written to offices.ts; read the table and move pins by hand, with the evidence in a comment.
 *
 *   curl -L -o backend/data/barangays.geojson <barangays.geojson from the NAMRIA/PSA boundary repo, see boundary-pins.ts>
 *   duckdb -f backend/scripts/pin-overture.sql        # writes backend/data/overture-iloilo.csv
 *   npm run pin-crosscheck --workspace backend [-- barangays.geojson overture-iloilo.csv]
 *
 * Without the Overture file the Overture column is skipped. The boundary file is required.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { allOffices } from "../src/lib/directory.js";

const DATA = join(dirname(fileURLToPath(import.meta.url)), "../data");
const BOUNDARIES = process.argv[2] ?? join(DATA, "barangays.geojson");
const OVERTURE = process.argv[3] ?? join(DATA, "overture-iloilo.csv");
const UA = "GovPath-hackathon-demo/1.0";
const BBOX = "10.60,122.40,10.85,122.70";
/** the boundary file is offset from the roads by tens of metres, so a point this close counts as inside */
const BOUNDARY_SLACK_M = 60;
const STREET_FLAG_M = 100;
const LISTING_FLAG_M = 100;
const SNAP_FLAG_M = 50;

/**
 * name: finds the same place in Overture and OpenStreetMap.
 * barangays: the barangay(s) in the pin's address, spelled as in the boundary file.
 * street: the street in its address (also an Overpass regex, so no \b or lookarounds).
 */
const SPEC: Record<string, { name: RegExp; barangays?: string[]; street?: string }> = {
  "iloilo-city-treasurer": { name: /city hall/i },
  "iloilo-bpld": { name: /negosyo|business permit|bplo|bpld/i },
  "dti-iloilo": { name: /trade and industry|\bdti\b/i },
  "psa-iloilo": { name: /statistics authority|\bpsa\b/i },
  "nbi-iloilo": { name: /bureau of investigation|\bnbi\b/i },
  "lto-iloilo": { name: /land transportation|\blto\b/i },
  "philhealth-iloilo": { name: /philhealth|phil health/i, barangays: ["Luna"], street: "^luna street$|general luna" },
  "sss-iloilo": { name: /social security|\bsss\b/i },
  "ds-a2z": { name: /a2z/i, barangays: ["Hibao-an Norte"], street: "^guzman street$" },
  "ds-imperial": { name: /imperial.*driv|driv.*imperial/i, barangays: ["Buhang Taft North"], street: "taft" },
  "ds-gjn": { name: /gjn/i, barangays: ["San Isidro (Jaro)"], street: "^lopez jaena street$" },
  "ds-mj": { name: /\bmj\b.*driv|mj driving/i, barangays: ["San Rafael"], street: "benigno s\\. aquino|aquino street" },
  "ds-eagle": { name: /eagle.*driv|driv.*eagle/i, barangays: ["Bonifacio (Arevalo)", "San Jose (Arevalo)"], street: "^quezon street$" },
  "clinic-hlo": { name: /\bhlo\b/i },
  "clinic-life-extension": { name: /life extension/i },
  "clinic-fastlane": { name: /fastlane/i },
  "clinic-medical-city": { name: /medical city/i, barangays: ["Buhang Taft North"] },
};

type LatLng = [number, number];
type Ring = Array<[number, number]>; // [lng, lat], as in GeoJSON
interface Barangay { name: string; parts: Ring[][] } // each part: outer ring first, then holes
interface Listing { source: string; name: string; at: LatLng }

const metres = (a: LatLng, b: LatLng) => Math.hypot((a[0] - b[0]) * 110600, (a[1] - b[1]) * 109300);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------- barangay boundaries ----------

function loadBarangays(file: string): Barangay[] {
  if (!existsSync(file)) throw new Error(`Boundary file not found: ${file}. See the header of this script.`);
  const geo = JSON.parse(readFileSync(file, "utf8")) as {
    features: Array<{ properties: { ADM3_EN?: string; ADM4_EN?: string }; geometry: { type: string; coordinates: any } }>;
  };
  return geo.features
    .filter((f) => String(f.properties.ADM3_EN).includes("Iloilo City"))
    .map((f) => ({
      name: String(f.properties.ADM4_EN),
      parts: f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates],
    }));
}

function inRing(lat: number, lng: number, r: Ring): boolean {
  let yes = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i];
    const [xj, yj] = r[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) yes = !yes;
  }
  return yes;
}
const inPart = (lat: number, lng: number, part: Ring[]) => inRing(lat, lng, part[0]) && !part.slice(1).some((h) => inRing(lat, lng, h));

function segmentMetres(lat: number, lng: number, a: [number, number], b: [number, number]): number {
  const px = (lng - a[0]) * 109300, py = (lat - a[1]) * 110600;
  const bx = (b[0] - a[0]) * 109300, by = (b[1] - a[1]) * 110600;
  const len = bx * bx + by * by;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / len));
  return Math.hypot(px - t * bx, py - t * by);
}

/** metres from the point to the named barangay (0 when inside it) */
function metresToBarangay(all: Barangay[], lat: number, lng: number, name: string): number {
  let best = Infinity;
  for (const b of all.filter((x) => x.name === name)) {
    for (const part of b.parts) {
      if (inPart(lat, lng, part)) return 0;
      const r = part[0];
      for (let i = 0; i + 1 < r.length; i++) best = Math.min(best, segmentMetres(lat, lng, r[i], r[i + 1]));
    }
  }
  return best;
}
const barangayAt = (all: Barangay[], lat: number, lng: number) =>
  all.find((b) => b.parts.some((p) => inPart(lat, lng, p)))?.name ?? null;

// ---------- sources ----------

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

function loadOverture(file: string): Listing[] {
  if (!existsSync(file)) return [];
  return parseCsv(readFileSync(file, "utf8"))
    .filter((r) => r.name && r.lat && r.lng)
    .map((r) => ({ source: `overture-${(r.source || "?").toLowerCase()}`, name: r.name, at: [Number(r.lat), Number(r.lng)] as LatLng }));
}

type OverpassEl = { type: string; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string>; geometry?: Array<{ lat: number; lon: number }> };

async function overpass(query: string): Promise<OverpassEl[]> {
  for (let attempt = 0; attempt < 3; attempt++) {
    for (const host of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
      try {
        const res = await fetch(host, {
          method: "POST",
          headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(150000),
        });
        if (res.ok) return ((await res.json()) as { elements: OverpassEl[] }).elements;
      } catch {
        /* try the next mirror */
      }
    }
    await sleep(3000);
  }
  throw new Error("Overpass is unavailable — try again in a few minutes.");
}

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(40000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

// ---------- run ----------

const barangays = loadBarangays(BOUNDARIES);
console.log(`${barangays.length} barangays in the boundary file`);
const overture = loadOverture(OVERTURE);
console.log(overture.length ? `Overture Maps: ${overture.length} places` : `No Overture file at ${OVERTURE} (skipping that column)`);

const named = (await overpass(`[out:json][timeout:100];nwr["name"](${BBOX});out center tags;`)).flatMap((e) => {
  const lat = e.lat ?? e.center?.lat;
  const lng = e.lon ?? e.center?.lon;
  return e.tags?.name && lat != null && lng != null ? [{ source: "osm", name: e.tags.name, at: [lat, lng] as LatLng }] : [];
});
console.log(`OpenStreetMap: ${named.length} named features`);

const streets = [...new Set(Object.values(SPEC).flatMap((s) => (s.street ? [s.street] : [])))];
const streetWays = streets.length
  ? await overpass(`[out:json][timeout:100];(${streets.map((s) => `way["highway"]["name"~"${s.replace(/\\/g, "\\\\")}",i](${BBOX});`).join("")});out geom;`)
  : [];

/** points of the address street that lie inside the address barangay(s) */
function streetPoints(rx: string, names: string[]): LatLng[] {
  const re = new RegExp(rx, "i");
  return streetWays.flatMap((w) =>
    re.test(w.tags?.name ?? "")
      ? (w.geometry ?? [])
          .filter((g) => names.some((n) => metresToBarangay(barangays, g.lat, g.lon, n) <= BOUNDARY_SLACK_M))
          .map((g) => [g.lat, g.lon] as LatLng)
      : [],
  );
}

const pins = allOffices().filter((o) => o.kind !== "barangay" && o.lat != null && o.lng != null);
const header = ["pin", "source", "in barangay", "address barangay", "address street", "road snap", "nearest listing", "map says here"];
const table: string[][] = [header];
const notes: string[] = [];

for (const o of pins) {
  const at: LatLng = [o.lat!, o.lng!];
  const spec = SPEC[o.id];
  const flags: string[] = [];

  const here = barangayAt(barangays, at[0], at[1]) ?? "outside the city";
  let addressBarangay = "-";
  if (spec?.barangays) {
    const d = Math.min(...spec.barangays.map((b) => metresToBarangay(barangays, at[0], at[1], b)));
    addressBarangay = !Number.isFinite(d) ? "name not in file" : d <= BOUNDARY_SLACK_M ? "inside" : `${Math.round(d)} m off`;
    if (!Number.isFinite(d)) flags.push(`barangay "${spec.barangays.join('" / "')}" is not spelled that way in the boundary file`);
    else if (d > BOUNDARY_SLACK_M) flags.push("outside its address barangay");
  }

  let addressStreet = "-";
  if (spec?.street && spec.barangays) {
    const pts = streetPoints(spec.street, spec.barangays);
    if (pts.length) {
      const d = Math.min(...pts.map((p) => metres(at, p)));
      addressStreet = `${Math.round(d)} m`;
      if (d > STREET_FLAG_M) flags.push("far from its address street");
    } else addressStreet = "no street data";
  }

  const snapJson = await getJson<{ waypoints?: Array<{ distance: number }> }>(
    `https://routing.openstreetmap.de/routed-car/nearest/v1/driving/${at[1]},${at[0]}?number=1`,
  );
  const snap = snapJson?.waypoints?.[0]?.distance;
  if (snap == null) flags.push("no road snap");
  else if (snap > SNAP_FLAG_M) flags.push(`${Math.round(snap)} m from a road`);
  await sleep(1000);

  const matches = [...named, ...overture]
    .filter((l) => spec?.name.test(l.name))
    .map((l) => ({ l, d: metres(at, l.at) }))
    .sort((a, b) => a.d - b.d);
  const nearest = matches[0];
  if (!nearest) flags.push("no listing with this name");
  else if (nearest.d > LISTING_FLAG_M) flags.push(`nearest listing ${Math.round(nearest.d)} m away`);

  const rev = await getJson<{ name?: string; address?: Record<string, string> }>(
    `https://nominatim.openstreetmap.org/reverse?${new URLSearchParams({ lat: String(at[0]), lon: String(at[1]), format: "jsonv2", zoom: "18" })}`,
  );
  const a = rev?.address ?? {};
  const mapSays = [rev?.name || a.road, a.suburb || a.quarter || a.neighbourhood].filter(Boolean).join(", ") || "?";
  await sleep(1200);

  table.push([
    o.id, o.coordSource, here, addressBarangay, addressStreet, snap == null ? "?" : `${Math.round(snap)} m`,
    nearest ? `${Math.round(nearest.d)} m (${nearest.l.source})` : "none", mapSays.slice(0, 60),
  ]);
  if (flags.length) notes.push(`⚠ ${o.id}: ${flags.join("; ")}`);
  const listed = matches.filter((m, i) => matches.findIndex((n) => n.l.source === m.l.source && Math.round(n.d) === Math.round(m.d)) === i).slice(0, 4);
  for (const m of listed) notes.push(`    ${o.id}  ${String(Math.round(m.d)).padStart(5)} m  ${m.l.source.padEnd(16)} ${m.l.name.slice(0, 40)}  (${m.l.at[0].toFixed(5)}, ${m.l.at[1].toFixed(5)})`);
}

const widths = header.map((_, i) => Math.max(...table.map((r) => r[i].length)));
for (const r of table) console.log(r.map((c, i) => c.padEnd(widths[i])).join("  "));
console.log(`\n${notes.join("\n")}\n\n${pins.length} pins checked. Flags (⚠) are leads, not proof: confirm in Google Maps or on site.`);
