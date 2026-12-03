/**
 * Audit the 17 pins that matter most (government offices, driving schools, clinics) and write a
 * sheet the team can verify in Google Maps. For each pin it records how far the nearest drivable
 * road is, where OpenStreetMap puts a feature with the same name, and a Google Maps link to check.
 * Rows that look wrong are flagged. Verified Plus Codes go back in with `npm run pin-import`.
 *
 *   npm run pin-audit --workspace backend            # writes backend/data/pin-verification.csv
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { allOffices } from "../src/lib/directory.js";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../data/pin-verification.csv");
const UA = "GovPath-hackathon-demo/1.0";
const BBOX = "10.65,122.48,10.78,122.63";
const SNAP_FLAG_M = 50;
const OSM_FLAG_M = 150;

/** name patterns used to find the same place in OpenStreetMap */
const NAMES: Record<string, RegExp> = {
  "iloilo-city-treasurer": /City Hall/i,
  "iloilo-bpld": /Negosyo|Business Center/i,
  "dti-iloilo": /Trade and Industry/i,
  "psa-iloilo": /Statistics Authority/i,
  "nbi-iloilo": /Bureau of Investigation|NBI/i,
  "lto-iloilo": /Land Transportation|LTO Region/i,
  "philhealth-iloilo": /PhilHealth/i,
  "sss-iloilo": /Social Security System/i,
  "ds-a2z": /A2Z/i,
  "ds-imperial": /Imperial.*Driving/i,
  "ds-gjn": /GJN/i,
  "ds-mj": /\bMJ\b.*Driving/i,
  "ds-eagle": /Eagle.*Driving/i,
  "clinic-hlo": /HLO/i,
  "clinic-life-extension": /Life Extension/i,
  "clinic-fastlane": /Fastlane.*(Medical|Clinic)/i,
  "clinic-medical-city": /Medical City Clinic/i,
};

const km = (a: [number, number], b: [number, number]) => Math.hypot((a[0] - b[0]) * 110.6, (a[1] - b[1]) * 109.3);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function overpass(): Promise<Array<{ name: string; lat: number; lng: number }>> {
  const query = `[out:json][timeout:100];nwr["name"](${BBOX});out center tags;`;
  for (let attempt = 0; attempt < 3; attempt++) {
    for (const host of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
      try {
        const res = await fetch(host, {
          method: "POST",
          headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
          body: `data=${encodeURIComponent(query)}`,
        });
        if (!res.ok) continue;
        const data = (await res.json()) as { elements: Array<{ lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: { name?: string } }> };
        return data.elements
          .map((e) => ({ name: e.tags?.name ?? "", lat: e.lat ?? e.center?.lat ?? NaN, lng: e.lon ?? e.center?.lon ?? NaN }))
          .filter((e) => e.name && Number.isFinite(e.lat));
      } catch {
        /* try the next mirror */
      }
    }
    await sleep(3000);
  }
  throw new Error("Overpass is unavailable — try again in a few minutes.");
}

async function roadSnapMetres(lat: number, lng: number): Promise<number | null> {
  try {
    const res = await fetch(`https://routing.openstreetmap.de/routed-car/nearest/v1/driving/${lng},${lat}?number=1`, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(9000),
    });
    const data = (await res.json()) as { waypoints?: Array<{ distance: number }> };
    return data.waypoints?.[0]?.distance ?? null;
  } catch {
    return null;
  }
}

const csv = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

const osm = await overpass();
console.log(`OpenStreetMap: ${osm.length} named features in the city`);
const rows: string[] = [
  [
    "id", "name", "address", "kind", "current_lat", "current_lng", "current_source", "road_snap_m",
    "osm_name", "osm_lat", "osm_lng", "osm_distance_m", "needs_review", "google_maps_link",
    "plus_code_verified", "verified_by", "notes",
  ].join(","),
];
let flagged = 0;
for (const o of allOffices().filter((x) => x.kind !== "barangay" && x.lat != null && x.lng != null)) {
  const here: [number, number] = [o.lat!, o.lng!];
  const re = NAMES[o.id];
  const best = re
    ? osm.filter((f) => re.test(f.name)).map((f) => ({ f, d: km(here, [f.lat, f.lng]) * 1000 })).sort((a, b) => a.d - b.d)[0]
    : undefined;
  const snap = await roadSnapMetres(o.lat!, o.lng!);
  await sleep(1100);
  const reasons = [
    snap == null ? "no road snap" : snap > SNAP_FLAG_M ? `${Math.round(snap)} m from a road` : "",
    !best ? "not found in OpenStreetMap" : best.d > OSM_FLAG_M ? `${Math.round(best.d)} m from OpenStreetMap` : "",
  ].filter(Boolean);
  if (reasons.length) flagged++;
  rows.push(
    [
      o.id, o.name, o.address, o.kind, o.lat, o.lng, o.coordSource, snap == null ? "" : Math.round(snap),
      best?.f.name ?? "", best?.f.lat ?? "", best?.f.lng ?? "", best ? Math.round(best.d) : "",
      reasons.join("; "), `https://www.google.com/maps/search/?api=1&query=${o.lat},${o.lng}`, "", "", "",
    ].map(csv).join(","),
  );
  console.log(`${o.id.padEnd(24)} snap ${snap == null ? "?" : Math.round(snap) + " m"}  osm ${best ? Math.round(best.d) + " m" : "—"}  ${reasons.length ? "⚠ " + reasons.join("; ") : "ok"}`);
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, rows.join("\n") + "\n");
console.log(`\n${rows.length - 1} pins, ${flagged} flagged. Wrote ${OUT}`);
