import { defineText } from "../lib/i18n";
import type { Office } from "../lib/types";

/** Words on the office map, its pins and the barangay picker. */
export const useMapText = defineText({
  en: {
    government: "Government office", barangay: "Barangay hall", school: "Driving school · LTO prerequisite", clinic: "Clinic · LTO medical certificate",
    office: "Office", routeHere: "Route here", mapLabel: "Map of Iloilo City government offices",
    plusCode: "Pin from supplied Plus Code", geoHall: "Approximate — marks the barangay, not the hall", geocoded: "Pin geocoded from address",
    boundary: "Approximate — centre of the barangay", cross: "Cross-checked: map listing matches its street address", osm: "Pin from OpenStreetMap, not yet checked on site",
    overture: "Pin from a map listing (Overture Maps), not yet cross-checked", street: "Approximate — on the street in its address",
    district: "Approximate — near district centre", approx: "Approximate pin", noPin: "No map pin",
    choose: "Choose your barangay…", search: "Search a barangay or district", searchLabel: "Search barangays", noMatch: "No barangay matches “{q}”.",
  },
  fil: {
    government: "Opisina ng gobyerno", barangay: "Barangay hall", school: "Driving school · kailangan sa LTO", clinic: "Klinika · medical certificate para sa LTO",
    office: "Opisina", routeHere: "Ituro ang daan dito", mapLabel: "Mapa ng mga opisina ng gobyerno sa Iloilo City",
    plusCode: "Pin mula sa ibinigay na Plus Code", geoHall: "Tantiya — ang barangay ang minarkahan, hindi ang hall", geocoded: "Pin mula sa address",
    boundary: "Tantiya — gitna ng barangay", cross: "Nasuri: tugma ang listing sa mapa sa address nito", osm: "Pin mula sa OpenStreetMap, hindi pa nasusuri sa mismong lugar",
    overture: "Pin mula sa map listing (Overture Maps), hindi pa nasusuri", street: "Tantiya — nasa kalyeng nasa address nito",
    district: "Tantiya — malapit sa gitna ng distrito", approx: "Tantiyang pin", noPin: "Walang pin sa mapa",
    choose: "Piliin ang barangay mo…", search: "Maghanap ng barangay o distrito", searchLabel: "Maghanap ng barangay", noMatch: "Walang barangay na tugma sa “{q}”.",
  },
  hil: {
    government: "Opisina sang gobyerno", barangay: "Barangay hall", school: "Driving school · kinahanglan sa LTO", clinic: "Klinika · medical certificate para sa LTO",
    office: "Opisina", routeHere: "Itudlo ang dalan diri", mapLabel: "Mapa sang mga opisina sang gobyerno sa Iloilo City",
    plusCode: "Pin halin sa ginhatag nga Plus Code", geoHall: "Banta — ang barangay ang ginmarkahan, indi ang hall", geocoded: "Pin halin sa address",
    boundary: "Banta — tunga sang barangay", cross: "Nausisa: nag-angot ang listing sa mapa sa iya address", osm: "Pin halin sa OpenStreetMap, wala pa nausisa sa mismo nga lugar",
    overture: "Pin halin sa map listing (Overture Maps), wala pa nausisa", street: "Banta — sa kalye nga ara sa iya address",
    district: "Banta — malapit sa tunga sang distrito", approx: "Banta nga pin", noPin: "Wala sang pin sa mapa",
    choose: "Pilia ang imo barangay…", search: "Mangita sang barangay ukon distrito", searchLabel: "Mangita sang barangay", noMatch: "Wala sang barangay nga nag-angot sa “{q}”.",
  },
});

export type MapText = ReturnType<typeof useMapText>;

/** Where an office's pin comes from, in the reader's language (lib/format's coordLabel stays English for the admin page). */
export function pinNote(o: Office, m: MapText): string {
  switch (o.coordSource) {
    case "supplied-plus-code": return m.plusCode;
    case "geocoded": return o.kind === "barangay" ? m.geoHall : m.geocoded;
    case "boundary-centre": return m.boundary;
    case "cross-checked": return m.cross;
    case "osm": return m.osm;
    case "overture": return m.overture;
    case "street-address": return m.street;
    case "district-centroid": return m.district;
    case "approximate": return m.approx;
    default: return m.noPin;
  }
}
