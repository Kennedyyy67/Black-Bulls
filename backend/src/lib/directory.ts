/**
 * The office directory as residents see it: government offices (with any admin
 * edits applied), LTO prerequisite providers, and all 180 barangay halls.
 */
import { OFFICES } from "../data/offices.js";
import { SERVICES } from "../data/services.js";
import {
  BARANGAYS,
  DISTRICTS,
  DISTRICT_CENTROIDS,
  barangayAddress,
  barangayId,
} from "../data/barangays.js";
import type { Office, Service } from "../data/types.js";
import { db } from "./store.js";
import { BARANGAY_COORDS } from "../data/barangay-coords.js";


/** deterministic small offset so fallback pins in one district don't stack exactly */
function jitter(seed: string): [number, number] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const a = ((h >>> 0) % 1000) / 1000 - 0.5;
  const b = (((h >>> 10) >>> 0) % 1000) / 1000 - 0.5;
  return [a * 0.012, b * 0.012];
}

function buildBarangayHalls(): Office[] {
  const coords = BARANGAY_COORDS;
  const halls: Office[] = [];
  for (const district of DISTRICTS) {
    for (const name of BARANGAYS[district]) {
      const id = barangayId(name, district);
      const c = coords[id];
      let lat: number;
      let lng: number;
      let coordSource: Office["coordSource"];
      if (c && c.source !== "district-centroid") {
        lat = c.lat;
        lng = c.lng;
        coordSource = c.source === "osm-hall" ? "osm" : c.source === "overture-hall" ? "overture" : c.source;
      } else {
        const [clat, clng] = DISTRICT_CENTROIDS[district];
        const [dy, dx] = jitter(id);
        lat = clat + dy;
        lng = clng + dx;
        coordSource = "district-centroid";
      }
      halls.push({
        id,
        kind: "barangay",
        name: `Barangay ${name} Hall`,
        shortName: `Brgy. ${name}`,
        address: barangayAddress(name, district),
        district,
        lat,
        lng,
        coordSource,
        note:
          c?.source === "osm-hall" || c?.source === "overture-hall"
            ? `Pin is a barangay hall listed in ${c.source === "osm-hall" ? "OpenStreetMap" : "Overture Maps"}, inside this barangay's boundary. Not yet checked on site — verify the hall entrance.`
            : coordSource === "geocoded"
              ? "Pin marks the barangay (matched by name in OpenStreetMap), not the hall itself. Verify the hall entrance."
              : coordSource === "district-centroid"
                ? "Exact pin not yet geocoded — shown near the district centre. Verify the hall entrance."
                : "Pin is the centre of the barangay's official boundary, not the hall itself. Verify the hall entrance.",
      });
    }
  }
  return halls;
}

const barangayHalls = buildBarangayHalls();

export function allOffices(): Office[] {
  const base = OFFICES.map((o) => ({ ...o, ...(db.officeOverrides[o.id] ?? {}) }));
  const halls = barangayHalls.map((o) => ({ ...o, ...(db.officeOverrides[o.id] ?? {}) }));
  return [...base, ...halls];
}

export function officeById(id: string | null | undefined): Office | null {
  if (!id) return null;
  return allOffices().find((o) => o.id === id) ?? null;
}

/** the barangay hall with this id, or null for any other office or unknown id (a saved id can be stale or wrong) */
export function hallById(id: unknown): Office | null {
  if (typeof id !== "string") return null;
  const o = officeById(id);
  return o?.kind === "barangay" ? o : null;
}

export function barangayHallList(): Office[] {
  return allOffices().filter((o) => o.kind === "barangay");
}

export interface ServiceDTO extends Omit<Service, "keywords"> {
  cited: boolean;
  lastChecked: string | null;
  verifiedByAdmin: { date: string; by: string } | null;
}

export function serviceDTO(s: Service): ServiceDTO {
  const { keywords: _k, ...rest } = s;
  const dates = s.sources.map((x) => x.checked).filter((d): d is string => !!d).sort();
  const adminCheck = db.serviceVerifications[s.id] ?? null;
  const lastChecked = adminCheck?.date ?? dates[dates.length - 1] ?? null;
  return {
    ...rest,
    cited: s.sources.some((x) => x.status === "verified"),
    lastChecked,
    verifiedByAdmin: adminCheck,
  };
}

export function serviceById(id: string): Service | null {
  return SERVICES.find((s) => s.id === id) ?? null;
}
