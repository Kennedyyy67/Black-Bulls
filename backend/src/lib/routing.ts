/**
 * Point-to-point routing via OSRM (routing.openstreetmap.de hosts car + foot profiles).
 * If OSRM is unreachable we fall back to a clearly-labelled straight-line estimate
 * rather than failing the resident.
 */
/** car and foot come from OSRM; commute (jeepney) is worked out locally in commute.ts */
export type Mode = "car" | "foot" | "commute";
type OsrmMode = Exclude<Mode, "commute">;

export interface RouteStep {
  instruction: string;
  distance: number;
  name: string;
  /** where the manoeuvre happens, [lat, lng] */
  location: [number, number];
}

export interface RouteResult {
  source: "osrm" | "estimate" | "jeepney";
  mode: Mode;
  distance: number; // metres
  duration: number; // seconds
  geometry: Array<[number, number]>; // [lat, lng]
  steps: RouteStep[];
}

const OSRM_BASE = process.env.OSRM_BASE ?? "https://routing.openstreetmap.de";
const cache = new Map<string, RouteResult>();
/** identical requests made at the same moment share one call to the routing server */
const inflight = new Map<string, Promise<RouteResult>>();
/** after this many failed calls in a row the server is skipped for a minute, so residents get the estimate at once instead of waiting out a timeout */
const PAUSE_AFTER = 3;
const PAUSE_MS = 60_000;
let failures = 0;
let pausedUntil = 0;

/** test hook: forget the cache and the failure count */
export function resetRouting(): void {
  cache.clear();
  inflight.clear();
  failures = 0;
  pausedUntil = 0;
}

export function haversine(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const ORDINAL = ["first", "second", "third", "fourth", "fifth", "sixth"];

interface OsrmStep {
  distance: number;
  name: string;
  ref?: string;
  maneuver: { type: string; modifier?: string; exit?: number; location: [number, number] };
}

function describe(step: OsrmStep, isLast: boolean): string {
  const { type, modifier, exit } = step.maneuver;
  const road = step.name || step.ref || "";
  const onto = road ? ` onto ${road}` : "";
  const dir = modifier ? modifier.replace("uturn", "U-turn") : "";
  if (modifier === "uturn" && type !== "depart" && type !== "arrive") return `Make a U-turn${onto}`;
  switch (type) {
    case "depart":
      return road ? `Start on ${road}` : "Start from your location";
    case "arrive":
      return isLast ? "Arrive at the office" : "Arrive at your waypoint";
    case "turn":
    case "end of road":
      return dir === "straight" ? `Continue straight${onto}` : `Turn ${dir}${onto}`;
    case "continue":
    case "new name":
      return `Continue${dir && dir !== "straight" ? ` ${dir}` : ""}${onto}`;
    case "merge":
      return `Merge${dir ? ` ${dir}` : ""}${onto}`;
    case "on ramp":
      return `Take the ramp${onto}`;
    case "off ramp":
      return `Take the exit${onto}`;
    case "fork":
      return `Keep ${dir || "ahead"} at the fork${onto}`;
    case "roundabout":
    case "rotary":
      return `At the roundabout, take the ${exit ? ORDINAL[exit - 1] ?? `${exit}th` : ""} exit${onto}`.replace("  ", " ");
    case "exit roundabout":
    case "exit rotary":
      return `Exit the roundabout${onto}`;
    default:
      return dir ? `Go ${dir}${onto}` : `Continue${onto}`;
  }
}

function estimate(from: [number, number], to: [number, number], mode: OsrmMode): RouteResult {
  const distance = haversine(from, to) * 1.3; // road-network detour factor
  const speed = mode === "car" ? 22 / 3.6 : 4.8 / 3.6; // city traffic / walking, m/s
  return {
    source: "estimate",
    mode,
    distance,
    duration: distance / speed,
    geometry: [from, to],
    steps: [
      { instruction: "Live routing is unavailable — head toward the highlighted office", distance, name: "", location: from },
      { instruction: "Arrive at the office", distance: 0, name: "", location: to },
    ],
  };
}

/** thrown when the server answered but has no route (e.g. across water): not a server failure */
class NoRoute extends Error {}

async function fetchRoute(from: [number, number], to: [number, number], mode: OsrmMode): Promise<RouteResult> {
  const url =
    `${OSRM_BASE}/routed-${mode}/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}` +
    `?overview=full&geometries=geojson&steps=true`;
  let res: Response | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(url, { headers: { "User-Agent": "GovPath-hackathon-demo/1.0" }, signal: AbortSignal.timeout(8000) });
      if (res.status < 500) break; // 4xx (incl. 429) won't improve by asking again
    } catch (err) {
      if (attempt === 1) throw err;
    }
  }
  if (!res || !res.ok) throw new Error(`OSRM ${res?.status ?? "no response"}`);
  const data = (await res.json()) as {
    code: string;
    routes?: Array<{
      distance: number;
      duration: number;
      geometry: { coordinates: Array<[number, number]> };
      legs: Array<{ steps: OsrmStep[] }>;
    }>;
  };
  const r = data.routes?.[0];
  if (data.code !== "Ok" || !r) throw new NoRoute(`OSRM ${data.code}`);
  const raw = r.legs.flatMap((l) => l.steps);
  return {
    source: "osrm",
    mode,
    distance: r.distance,
    duration: r.duration,
    geometry: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    steps: raw.map((s, i) => ({
      instruction: describe(s, i === raw.length - 1),
      distance: s.distance,
      name: s.name,
      location: [s.maneuver.location[1], s.maneuver.location[0]] as [number, number],
    })),
  };
}

export async function route(from: [number, number], to: [number, number], mode: OsrmMode): Promise<RouteResult> {
  const key = `${mode}:${from.map((n) => n.toFixed(5))}:${to.map((n) => n.toFixed(5))}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (Date.now() < pausedUntil) return estimate(from, to, mode);
  const pending = inflight.get(key);
  if (pending) return pending;

  const call = fetchRoute(from, to, mode)
    .then((result) => {
      failures = 0;
      if (cache.size > 300) cache.delete(cache.keys().next().value!);
      cache.set(key, result);
      return result;
    })
    .catch((err: Error) => {
      if (!(err instanceof NoRoute) && ++failures >= PAUSE_AFTER) {
        failures = 0;
        pausedUntil = Date.now() + PAUSE_MS;
        console.warn(`[route] routing server failed ${PAUSE_AFTER} times in a row; using estimates for a minute`);
      }
      console.warn(`[route] OSRM unavailable (${err.message}); using estimate`);
      return estimate(from, to, mode);
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, call);
  return call;
}
