/**
 * Build backend/src/data/jeepney-routes.ts from OpenStreetMap's Iloilo City jeepney routes.
 * Each route relation is one direction (public_transport:version=2). Its ways are stitched into one
 * line and simplified, so the data file stays small enough to ship inside the serverless function.
 * Intercity buses, the business-park shuttle and unfinished relations are left out.
 *
 *   npm run jeepney-routes --workspace backend              # downloads from Overpass
 *   npm run jeepney-routes --workspace backend -- some.json # or reads a saved `out geom` response
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { LatLng } from "../src/lib/commute.js";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../src/data/jeepney-routes.ts");
const UA = "GovPath-hackathon-demo/1.0";
const JOIN_M = 5; // two ways meet when their ends are this close
const MAX_GAP_M = 300; // a bigger break than this means the relation is unfinished
const SIMPLIFY_M = 12;
const M_LAT = 110_600;
const M_LNG = 109_300;

interface Member {
  type: string;
  geometry?: Array<{ lat: number; lon: number }>;
}
interface Relation {
  id: number;
  tags: Record<string, string>;
  members?: Member[];
}

const metres = (a: LatLng, b: LatLng) => Math.hypot((a[0] - b[0]) * M_LAT, (a[1] - b[1]) * M_LNG);

async function download(): Promise<Relation[]> {
  const query = `[out:json][timeout:100];relation["type"="route"]["route"~"bus|share_taxi|minibus"](10.65,122.48,10.78,122.63);out geom;`;
  for (let attempt = 0; attempt < 4; attempt++) {
    for (const host of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
      try {
        const res = await fetch(host, {
          method: "POST",
          headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
          body: `data=${encodeURIComponent(query)}`,
        });
        if (res.ok) return ((await res.json()) as { elements: Relation[] }).elements;
      } catch {
        /* next mirror */
      }
    }
    await new Promise((r) => setTimeout(r, 4000));
  }
  throw new Error("Overpass is unavailable — try again in a few minutes.");
}

/** join the relation's ways end to end, flipping a way when its far end is the one that meets the line */
function stitch(members: Member[]): { line: LatLng[]; gaps: number[] } {
  const line: LatLng[] = [];
  const gaps: number[] = [];
  for (const m of members) {
    if (m.type !== "way" || !m.geometry?.length) continue;
    let pts = m.geometry.map((p): LatLng => [p.lat, p.lon]);
    if (line.length) {
      const end = line[line.length - 1];
      if (metres(end, pts[0]) > metres(end, pts[pts.length - 1])) pts = pts.reverse();
      const gap = metres(end, pts[0]);
      if (gap > JOIN_M) gaps.push(gap);
    }
    line.push(...pts);
  }
  return { line, gaps };
}

/**
 * For relations whose ways are listed out of order: chain the ways by proximity, growing from the first way
 * in both directions. Travel direction is then taken from where the first and last listed ways sit in the chain.
 */
function chainByProximity(members: Member[]): { line: LatLng[]; gaps: number[] } {
  const ways = members.filter((m) => m.type === "way" && m.geometry?.length).map((m) => m.geometry!.map((p): LatLng => [p.lat, p.lon]));
  if (!ways.length) return { line: [], gaps: [] };
  const used = new Set([0]);
  let line: LatLng[] = [...ways[0]];
  const startOf = new Map<number, number>([[0, 0]]); // way index → where it starts in `line`
  const grow = (atEnd: boolean) => {
    for (;;) {
      const tip = atEnd ? line[line.length - 1] : line[0];
      let best: { i: number; flip: boolean; d: number } | null = null;
      ways.forEach((w, i) => {
        if (used.has(i)) return;
        for (const flip of [false, true]) {
          const end = (atEnd ? !flip : flip) ? w[0] : w[w.length - 1]; // the end of w that would touch the tip
          const d = metres(tip, end);
          if (d < MAX_GAP_M && (!best || d < best.d)) best = { i, flip, d };
        }
      });
      if (!best) return;
      const { i, flip } = best as { i: number; flip: boolean; d: number };
      used.add(i);
      const pts = flip ? [...ways[i]].reverse() : ways[i];
      if (atEnd) {
        startOf.set(i, line.length);
        line = [...line, ...pts];
      } else {
        for (const [k, v] of startOf) startOf.set(k, v + pts.length);
        startOf.set(i, 0);
        line = [...pts, ...line];
      }
    }
  };
  grow(true);
  grow(false);
  if (used.size < ways.length * 0.9) return { line: [], gaps: [Infinity] }; // most ways don't connect: unfinished
  const first = startOf.get(0)!;
  const last = startOf.get(ways.length - 1);
  return { line: last !== undefined && first > last ? [...line].reverse() : line, gaps: [] };
}

/** Douglas–Peucker, in metres */
function simplify(pts: LatLng[], tol: number): LatLng[] {
  if (pts.length < 3) return pts;
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  const stack: Array<[number, number]> = [[0, pts.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop()!;
    let far = -1;
    let farD = tol;
    for (let i = s + 1; i < e; i++) {
      const bx = (pts[e][1] - pts[s][1]) * M_LNG;
      const by = (pts[e][0] - pts[s][0]) * M_LAT;
      const px = (pts[i][1] - pts[s][1]) * M_LNG;
      const py = (pts[i][0] - pts[s][0]) * M_LAT;
      const len2 = bx * bx + by * by;
      const t = len2 ? Math.max(0, Math.min(1, (px * bx + py * by) / len2)) : 0;
      const d = Math.hypot(px - t * bx, py - t * by);
      if (d > farD) (far = i), (farD = d);
    }
    if (far >= 0) {
      keep[far] = true;
      stack.push([s, far], [far, e]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

const relations = process.argv[2] ? (JSON.parse(readFileSync(process.argv[2], "utf8")).elements as Relation[]) : await download();
const routes: Array<{ id: number; ref: string; name: string; from: string; to: string; operator?: string; points: LatLng[] }> = [];
for (const r of relations) {
  const t = r.tags;
  if (!/^\d{1,2}$/.test(t.ref ?? "")) continue; // city routes are numbered 1–17
  let { line, gaps } = stitch(r.members ?? []);
  if (gaps.some((g) => g > MAX_GAP_M)) {
    const alt = chainByProximity(r.members ?? []);
    if (alt.line.length && !alt.gaps.length) {
      ({ line, gaps } = alt);
      console.log(`reordered ${t.ref} ${t.name ?? ""} (its ways were listed out of order)`.slice(0, 90));
    }
  }
  const label = `${t.ref} ${t.name ?? ""}`.trim();
  if (line.length < 2) {
    console.log(`skipped ${label}: no geometry`);
    continue;
  }
  if (gaps.some((g) => g > MAX_GAP_M)) {
    console.log(`skipped ${label}: a ${Math.round(Math.max(...gaps))} m break in the line`);
    continue;
  }
  const points = simplify(line, SIMPLIFY_M).map(([a, b]): LatLng => [Number(a.toFixed(5)), Number(b.toFixed(5))]);
  routes.push({ id: r.id, ref: t.ref, name: t.name ?? `Route ${t.ref}`, from: t.from ?? "", to: t.to ?? "", operator: t.operator, points });
  console.log(`ok      ${label.slice(0, 60).padEnd(60)} ${line.length} → ${points.length} points, ${gaps.length} small gaps`);
}
routes.sort((a, b) => Number(a.ref) - Number(b.ref) || a.id - b.id);

// the two directions of a route run roughly the same roads; one much longer than the other means a bad stitch
const length = (r: { points: LatLng[] }) => r.points.reduce((n, p, i) => (i ? n + metres(r.points[i - 1], p) : 0), 0);
for (const ref of new Set(routes.map((r) => r.ref))) {
  const pair = routes.filter((r) => r.ref === ref);
  if (pair.length !== 2) continue;
  const [short, long] = pair.sort((a, b) => length(a) - length(b));
  if (length(long) > 1.8 * length(short)) {
    routes.splice(routes.indexOf(long), 1);
    console.log(`dropped Route ${ref} (${long.id}): ${(length(long) / 1000).toFixed(1)} km against ${(length(short) / 1000).toFixed(1)} km the other way`);
  }
}

writeFileSync(
  OUT,
  [
    "/**",
    " * Iloilo City jeepney routes (one direction each) from OpenStreetMap contributors, ODbL.",
    " * Generated by `npm run jeepney-routes --workspace backend` — do not edit by hand.",
    " */",
    'import type { LatLng } from "../lib/commute.js";',
    "",
    "export interface JeepneyRoute {",
    "  id: number;",
    "  ref: string;",
    "  name: string;",
    "  from: string;",
    "  to: string;",
    "  operator?: string;",
    "  points: LatLng[];",
    "}",
    "",
    `export const JEEPNEY_ROUTES: JeepneyRoute[] = ${JSON.stringify(routes)};`,
    "",
  ].join("\n"),
);
console.log(`\n${routes.length} routes written (${routes.reduce((n, r) => n + r.points.length, 0)} points) to ${OUT}`);
