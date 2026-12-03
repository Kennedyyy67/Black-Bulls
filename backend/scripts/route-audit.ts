/**
 * Route test set: the same trips run through each free routing engine, so we can see how far apart
 * they are, whether either drives against a one-way street, and how far each pin sits from a road.
 * Trips are every district centre to every government office (a fixed, repeatable set). The sheet has an empty
 * google_min column: the team fills it for some trips, and the engine closest to Google's times wins.
 *
 *   npm run route-audit --workspace backend           # writes backend/data/route-audit.csv
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DISTRICTS, DISTRICT_CENTROIDS } from "../src/data/barangays.js";
import { allOffices } from "../src/lib/directory.js";
import { onewayViolations, type LatLng, type OnewayWay, type Violation } from "../src/lib/oneway.js";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../data/route-audit.csv");
const UA = "GovPath-hackathon-demo/1.0";
const PAIRS = 30;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Result {
  km: number;
  min: number;
  line: LatLng[];
  snapStart: number;
  snapEnd: number;
}

async function osrm(profile: "car" | "foot", a: LatLng, b: LatLng): Promise<Result | null> {
  const url = `https://routing.openstreetmap.de/routed-${profile}/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(15000) });
    const d = (await res.json()) as { code: string; routes?: Array<{ distance: number; duration: number; geometry: { coordinates: Array<[number, number]> } }>; waypoints: Array<{ distance: number }> };
    const r = d.routes?.[0];
    if (d.code !== "Ok" || !r) return null;
    return {
      km: r.distance / 1000,
      min: r.duration / 60,
      line: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      snapStart: d.waypoints[0].distance,
      snapEnd: d.waypoints[1].distance,
    };
  } catch {
    return null;
  }
}

/** Valhalla's polyline is 6-digit precision */
function decodePolyline6(s: string): LatLng[] {
  const out: LatLng[] = [];
  let i = 0;
  let lat = 0;
  let lng = 0;
  while (i < s.length) {
    for (const axis of [0, 1]) {
      let shift = 0;
      let result = 0;
      let byte: number;
      do {
        byte = s.charCodeAt(i++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
      const delta = result & 1 ? ~(result >> 1) : result >> 1;
      if (axis === 0) lat += delta;
      else lng += delta;
    }
    out.push([lat / 1e6, lng / 1e6]);
  }
  return out;
}

async function valhalla(a: LatLng, b: LatLng): Promise<Result | null> {
  try {
    const res = await fetch("https://valhalla1.openstreetmap.de/route", {
      method: "POST",
      headers: { "User-Agent": UA, "Content-Type": "application/json" },
      body: JSON.stringify({ locations: [{ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }], costing: "auto" }),
      signal: AbortSignal.timeout(15000),
    });
    const d = (await res.json()) as { trip?: { summary: { length: number; time: number }; legs: Array<{ shape: string }> } };
    if (!d.trip) return null;
    return { km: d.trip.summary.length, min: d.trip.summary.time / 60, line: decodePolyline6(d.trip.legs[0].shape), snapStart: NaN, snapEnd: NaN };
  } catch {
    return null;
  }
}

const SNAPSHOT = join(dirname(OUT), "car-roads.json");
const CAR_ROADS = "motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link";

/**
 * Every road cars may use, with whether it is one-way for cars, saved to a file so repeat runs give the same answer
 * (pass --refresh to reload). Cycleways and footpaths are left out. Roundabouts count as one-way.
 */
async function onewayWays(): Promise<OnewayWay[]> {
  if (!process.argv.includes("--refresh") && existsSync(SNAPSHOT)) return JSON.parse(readFileSync(SNAPSHOT, "utf8"));
  // four smaller tiles: one query for the whole city is often too big for the public servers
  const tiles = [
    [10.65, 122.48, 10.715, 122.555],
    [10.65, 122.555, 10.715, 122.63],
    [10.715, 122.48, 10.78, 122.555],
    [10.715, 122.555, 10.78, 122.63],
  ];
  const byId = new Map<number, OnewayWay>();
  for (const box of tiles) {
    const query = `[out:json][timeout:90];way["highway"~"^(${CAR_ROADS})$"](${box.join(",")});out geom tags;`;
    let done = false;
    for (let attempt = 0; attempt < 4 && !done; attempt++) {
      for (const host of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
        try {
          const res = await fetch(host, {
            method: "POST",
            headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
            body: `data=${encodeURIComponent(query)}`,
            signal: AbortSignal.timeout(120_000),
          });
          if (!res.ok) continue;
          const d = (await res.json()) as { elements: Array<{ id: number; tags: Record<string, string>; geometry: Array<{ lat: number; lon: number }> }> };
          for (const w of d.elements) {
            const t = w.tags;
            const exempt = t["oneway:motor_vehicle"] === "no" || t["oneway:motorcar"] === "no" || t["oneway:conditional"] !== undefined;
            const oneway = !exempt && (t.oneway === "yes" || t.oneway === "-1" || t.junction === "roundabout");
            const pts = w.geometry.map((p): LatLng => [p.lat, p.lon]);
            byId.set(w.id, { id: w.id, name: t.name, oneway, points: t.oneway === "-1" ? pts.reverse() : pts });
          }
          done = true;
          break;
        } catch {
          /* next mirror */
        }
      }
      if (!done) await sleep(4000);
    }
    if (!done) throw new Error("Overpass is unavailable — try again in a few minutes.");
    console.log(`road tile ${tiles.indexOf(box) + 1}/4 loaded (${byId.size} roads so far)`);
  }
  const ways = [...byId.values()];
  mkdirSync(dirname(SNAPSHOT), { recursive: true });
  writeFileSync(SNAPSHOT, JSON.stringify(ways));
  return ways;
}

const offices = allOffices().filter((o) => o.kind === "government" && o.lat != null && o.lng != null);
const all = DISTRICTS.flatMap((d) => offices.map((o) => ({ from: d as string, a: DISTRICT_CENTROIDS[d] as LatLng, to: o.shortName, b: [o.lat!, o.lng!] as LatLng })));
const trips = all.filter((_, i) => i % Math.ceil(all.length / PAIRS) === 0).slice(0, PAIRS);
const ways = await onewayWays();
console.log(`${trips.length} trips; ${ways.length} one-way streets loaded`);

const f = (n: number | undefined) => (n == null || Number.isNaN(n) ? "" : n.toFixed(1));
const rows = ["from,to,osrm_car_km,osrm_car_min,valhalla_km,valhalla_min,valhalla_vs_osrm_time,osrm_oneway_violations,valhalla_oneway_violations,osrm_foot_min,start_snap_m,end_snap_m,google_min"];
let agree = 0;
let both = 0;
let violations = 0;
let selfCheck = -1; // violations when the first OSRM route is driven backwards: must be above 0
const details: Array<{ from: string; to: string; engine: string; wayId: number; wayName?: string; at: LatLng }> = [];
for (const t of trips) {
  const car = await osrm("car", t.a, t.b);
  await sleep(1000);
  const val = await valhalla(t.a, t.b);
  await sleep(1000);
  const foot = await osrm("foot", t.a, t.b);
  await sleep(1000);
  const found = (engine: string, r: Result | null): number | undefined => {
    if (!r) return undefined;
    const v: Violation[] = onewayViolations(r.line, ways);
    for (const x of v) details.push({ from: t.from, to: t.to, engine, ...x });
    return v.length;
  };
  const vCar = found("osrm", car);
  if (selfCheck < 0 && car && car.km > 2) selfCheck = onewayViolations([...car.line].reverse(), ways).length;
  const vVal = found("valhalla", val);
  violations += (vCar ?? 0) + (vVal ?? 0);
  const ratio = car && val ? val.min / car.min : undefined;
  if (ratio) {
    both++;
    if (ratio > 0.8 && ratio < 1.25) agree++;
  }
  rows.push([t.from, t.to, f(car?.km), f(car?.min), f(val?.km), f(val?.min), ratio ? ratio.toFixed(2) : "", vCar ?? "", vVal ?? "", f(foot?.min), f(car?.snapStart), f(car?.snapEnd), ""].map((x) => `"${x}"`).join(","));
  console.log(`${t.from.padEnd(18)} → ${t.to.padEnd(26)} car ${f(car?.min).padStart(5)} min / valhalla ${f(val?.min).padStart(5)} min  one-way ${vCar ?? "?"}/${vVal ?? "?"}  snap ${f(car?.snapEnd)} m`);
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, rows.join("\n") + "\n");
writeFileSync(join(dirname(OUT), "route-audit-violations.json"), JSON.stringify(details, null, 2));
const perStreet = new Map<number, { name?: string; n: number }>();
for (const d of details) perStreet.set(d.wayId, { name: d.wayName, n: (perStreet.get(d.wayId)?.n ?? 0) + 1 });
for (const [id, s] of [...perStreet].sort((a, b) => b[1].n - a[1].n).slice(0, 10)) {
  console.log(`  against a one-way: https://www.openstreetmap.org/way/${id} (${s.name ?? "unnamed"}) × ${s.n}`);
}
console.log(
  `\nChecker self-test: driving the first route backwards breaks ${selfCheck} one-way segments ${
    selfCheck > 0 ? "(good: the checker sees violations)" : "(BAD: the checker is detecting nothing, so ignore the zeros above)"
  }.`,
);
console.log(`\nEngines within 20–25% of each other on ${agree} of ${both} trips; ${violations} one-way violations. Wrote ${OUT}`);
