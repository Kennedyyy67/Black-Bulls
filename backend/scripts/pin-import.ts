/**
 * Put verified pins from the team's sheet into backend/src/data/offices.ts.
 * Fill `plus_code_verified` (the code Google Maps shows, e.g. "PHQ6+9Q Iloilo City") and
 * `verified_by` in the sheet from `npm run pin-audit`, then:
 *
 *   npm run pin-import --workspace backend -- backend/data/pin-verification.csv [--force]
 *
 * A pin that moves more than 3 km is refused unless --force is given: it is usually a typo.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodePlusCode } from "../src/lib/pluscode.js";

const OFFICES = join(dirname(fileURLToPath(import.meta.url)), "../src/data/offices.ts");
const ILOILO: [number, number] = [10.7, 122.56];
const MAX_MOVE_KM = 3;

const file = process.argv[2];
const force = process.argv.includes("--force");
if (!file) throw new Error("Usage: pin-import <pin-verification.csv> [--force]");

/** minimal CSV reader: quoted fields, doubled quotes, commas and newlines inside quotes */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") (row.push(cell), (cell = ""));
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((x) => x)) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell || row.length) (row.push(cell), rows.push(row));
  return rows;
}

const [head, ...body] = parseCsv(readFileSync(file, "utf8"));
const col = (name: string) => {
  const i = head.indexOf(name);
  if (i < 0) throw new Error(`The sheet has no "${name}" column.`);
  return i;
};
const [cId, cLat, cLng, cCode, cBy] = ["id", "current_lat", "current_lng", "plus_code_verified", "verified_by"].map(col);

let src = readFileSync(OFFICES, "utf8");
const today = new Date().toISOString().slice(0, 10);
let changed = 0;
for (const r of body) {
  const code = r[cCode]?.trim();
  if (!code) continue;
  const id = r[cId];
  const [lat, lng] = decodePlusCode(code, ILOILO);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new Error(`${id}: "${code}" did not decode to a place.`);
  const moved = Math.hypot((lat - Number(r[cLat])) * 110.6, (lng - Number(r[cLng])) * 109.3);
  // `!(moved <= max)` also refuses when the sheet's current pin is blank (moved is NaN)
  if (!(moved <= MAX_MOVE_KM) && !force) {
    console.log(`SKIPPED ${id}: ${code} is ${moved.toFixed(1)} km from the current pin — check the code, or re-run with --force.`);
    continue;
  }
  // the record is the text from its id line to the closing "}," of that object
  const start = src.indexOf(`id: "${id}",`); // with the comma, so "ds-a" can't match "ds-a2z"
  const end = src.indexOf("\n  },", start);
  if (start < 0 || end < 0) throw new Error(`${id} is not in offices.ts.`);
  const block = src.slice(start, end);
  const by = (r[cBy] || "the team").replace(/[\r\n]+/g, " ");
  // each field must be found exactly once, or the record is left alone and the run stops
  const edits: Array<[RegExp, string]> = [
    [/lat: [\d.-]+,[^\n]*/g, `lat: ${lat.toFixed(5)}, // Plus Code ${code.split(/\s+/)[0]}, verified by ${by}`],
    [/lng: [\d.-]+,/g, `lng: ${lng.toFixed(5)},`],
    [/coordSource: "[^"]+"/g, 'coordSource: "supplied-plus-code"'],
    [/lastVerified: "[^"]*"/g, `lastVerified: "${today}"`],
  ];
  let next = block;
  for (const [re, text] of edits) {
    if ((next.match(re) ?? []).length !== 1) throw new Error(`${id}: expected one ${re.source.split(":")[0]} field to update, nothing was written.`);
    next = next.replace(re, text);
  }
  src = src.slice(0, start) + next + src.slice(end);
  changed++;
  console.log(`${id}: ${r[cLat]}, ${r[cLng]} → ${lat.toFixed(5)}, ${lng.toFixed(5)} (${moved < 1 ? Math.round(moved * 1000) + " m" : moved.toFixed(2) + " km"})`);
}
writeFileSync(OFFICES, src);
console.log(`${changed} pin(s) updated in offices.ts`);
