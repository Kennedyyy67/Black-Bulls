/**
 * Checks a route against the mapped one-way streets: does it ever drive against the flow?
 * OSRM and Valhalla already avoid this; the check exists so a changed engine, a custom profile or a
 * road-closure layer can't silently start sending residents the wrong way.
 *
 * Limits: a one-way street with a time-of-day rule (oneway:conditional) is left out, and a route point more
 * than a few metres from the mapped road (a wide curve) is not judged, so a clean result is evidence, not proof.
 */
export type LatLng = [number, number];

/** a road cars may use, as drawn in OpenStreetMap; for a one-way road the points run in the direction of travel */
export interface OnewayWay {
  id: number;
  name?: string;
  oneway: boolean;
  points: LatLng[];
}

export interface Violation {
  wayId: number;
  wayName?: string;
  at: LatLng;
}

const M_LAT = 110_600;
const M_LNG = 109_300;

/** bearing in degrees [0, 360) between two points (flat-earth is fine at city scale) */
function bearing(a: LatLng, b: LatLng): number {
  const dy = (b[0] - a[0]) * M_LAT;
  const dx = (b[1] - a[1]) * M_LNG;
  return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
}

/** metres from point p to segment ab */
function distToSegment(p: LatLng, a: LatLng, b: LatLng): number {
  const px = (p[1] - a[1]) * M_LNG;
  const py = (p[0] - a[0]) * M_LAT;
  const bx = (b[1] - a[1]) * M_LNG;
  const by = (b[0] - a[0]) * M_LAT;
  const len2 = bx * bx + by * by;
  const t = len2 ? Math.max(0, Math.min(1, (px * bx + py * by) / len2)) : 0;
  return Math.hypot(px - t * bx, py - t * by);
}

/**
 * Route segments that run against a one-way road. Each segment is matched to the nearest road running the
 * same way (within `tolM` metres), so a car on a two-way road is not blamed for a one-way service road
 * drawn beside it. The caller passes every road cars may use, not only the one-way ones.
 */
export function onewayViolations(route: LatLng[], roads: OnewayWay[], tolM = 8): Violation[] {
  const found: Violation[] = [];
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i];
    const b = route[i + 1];
    if (Math.hypot((b[0] - a[0]) * M_LAT, (b[1] - a[1]) * M_LNG) < 5) continue; // too short to have a direction
    const mid: LatLng = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const dir = bearing(a, b);
    let nearest: { road: OnewayWay; d: number; diff: number } | null = null;
    for (const road of roads) {
      for (let j = 0; j < road.points.length - 1; j++) {
        const d = distToSegment(mid, road.points[j], road.points[j + 1]);
        if (d > tolM || (nearest && d >= nearest.d)) continue;
        const diff = Math.abs(((dir - bearing(road.points[j], road.points[j + 1]) + 540) % 360) - 180);
        if (diff > 30 && diff < 150) continue; // a crossing road, not the one being driven
        nearest = { road, d, diff };
      }
    }
    if (nearest?.road.oneway && nearest.diff >= 150) found.push({ wayId: nearest.road.id, wayName: nearest.road.name, at: mid });
  }
  return found;
}
