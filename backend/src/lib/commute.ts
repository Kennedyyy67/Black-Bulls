/**
 * Commute routing on Iloilo City's mapped jeepney routes: walk to a route, ride it in its direction of
 * travel, walk to the destination. Direct rides only (no transfers).
 *
 * Times are estimates. The walking and riding speeds below are assumptions, not measurements, and waiting
 * for a jeepney is not included. Routes come from OpenStreetMap, so a route that is missing or out of
 * date there is missing here.
 */
import { JEEPNEY_ROUTES, type JeepneyRoute } from "../data/jeepney-routes.js";
import type { RouteResult } from "./routing.js";

export type LatLng = [number, number];

export const MAX_WALK_M = 500; // how far a resident is asked to walk to or from a jeepney
export const MIN_RIDE_M = 300; // a shorter trip is better walked
const WALK_MS = 1.25; // 4.5 km/h
const RIDE_MS = 14 / 3.6; // 14 km/h average with stops
const DETOUR = 1.3; // streets are longer than the straight line

const M_LAT = 110_600;
const M_LNG = 109_300;
const metres = (a: LatLng, b: LatLng) => Math.hypot((a[0] - b[0]) * M_LAT, (a[1] - b[1]) * M_LNG);

interface Hit {
  /** metres along the route to the nearest point */
  s: number;
  /** metres from the query point to that nearest point */
  d: number;
  point: LatLng;
  /** index of the route segment, so the ridden line can be cut out */
  seg: number;
}

/** the nearest point on every segment of the route to `p` */
function hits(route: JeepneyRoute, p: LatLng): Hit[] {
  const out: Hit[] = [];
  let along = 0;
  for (let i = 0; i < route.points.length - 1; i++) {
    const a = route.points[i];
    const b = route.points[i + 1];
    const len = metres(a, b);
    const bx = (b[1] - a[1]) * M_LNG;
    const by = (b[0] - a[0]) * M_LAT;
    const px = (p[1] - a[1]) * M_LNG;
    const py = (p[0] - a[0]) * M_LAT;
    const t = len ? Math.max(0, Math.min(1, (px * bx + py * by) / (len * len))) : 0;
    const point: LatLng = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    out.push({ s: along + len * t, d: metres(p, point), point, seg: i });
    along += len;
  }
  return out;
}

export interface CommuteOption {
  route: JeepneyRoute;
  walkFromM: number;
  walkToM: number;
  rideM: number;
  minutes: number;
  board: LatLng;
  alight: LatLng;
  ride: LatLng[];
}

/** every jeepney route that runs from near `from` to near `to` in its direction of travel, quickest first */
export function commuteOptions(from: LatLng, to: LatLng, routes: JeepneyRoute[] = JEEPNEY_ROUTES): CommuteOption[] {
  const found: CommuteOption[] = [];
  for (const route of routes) {
    const near = hits(route, from).filter((h) => h.d <= MAX_WALK_M);
    const far = hits(route, to).filter((h) => h.d <= MAX_WALK_M);
    let best: { a: Hit; b: Hit; cost: number } | null = null;
    for (const a of near) {
      for (const b of far) {
        if (b.s < a.s + MIN_RIDE_M) continue; // the stop for the destination must come after boarding
        const cost = (a.d + b.d) * DETOUR / WALK_MS + (b.s - a.s) / RIDE_MS;
        if (!best || cost < best.cost) best = { a, b, cost };
      }
    }
    if (!best) continue;
    const { a, b } = best;
    const ride: LatLng[] = [a.point, ...route.points.slice(a.seg + 1, b.seg + 1), b.point];
    found.push({
      route,
      walkFromM: a.d * DETOUR,
      walkToM: b.d * DETOUR,
      rideM: b.s - a.s,
      minutes: best.cost / 60,
      board: a.point,
      alight: b.point,
      ride,
    });
  }
  // one option per route number: the two directions never both fit the same trip, but duplicates can exist
  const byRef = new Map<string, CommuteOption>();
  for (const o of found.sort((x, y) => x.minutes - y.minutes)) if (!byRef.has(o.route.ref)) byRef.set(o.route.ref, o);
  return [...byRef.values()];
}

const round10 = (n: number) => Math.max(10, Math.round(n / 10) * 10);
const km = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${round10(m)} m`);

/** the quickest jeepney trip as a route the map and the step-by-step panel can show, or null when none is mapped */
export function commuteRoute(from: LatLng, to: LatLng): RouteResult | null {
  const options = commuteOptions(from, to);
  const best = options[0];
  if (!best) return null;
  const others = options.slice(1, 3).map((o) => `Route ${o.route.ref}`);
  const toward = best.route.to || best.route.name;
  return {
    source: "jeepney",
    mode: "commute",
    distance: best.walkFromM + best.rideM + best.walkToM,
    duration: best.minutes * 60,
    geometry: [from, ...best.ride, to],
    steps: [
      {
        instruction: `Walk about ${km(best.walkFromM)} to a Route ${best.route.ref} jeepney (${best.route.name.replace(/^(Jeepney )?Route \d+:\s*/, "")})`,
        distance: best.walkFromM,
        name: "",
        location: from,
      },
      {
        instruction: `Ride Route ${best.route.ref} toward ${toward} for about ${km(best.rideM)}${others.length ? ` · ${others.join(" and ")} also ${others.length > 1 ? "serve" : "serves"} this trip` : ""}`,
        distance: best.rideM,
        name: "",
        location: best.board,
      },
      {
        instruction: `Get off near here and walk about ${km(best.walkToM)} to the office`,
        distance: best.walkToM,
        name: "",
        location: best.alight,
      },
      { instruction: "Arrive at the office", distance: 0, name: "", location: to },
    ],
  };
}
