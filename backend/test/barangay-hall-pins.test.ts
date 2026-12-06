/**
 * Pins taken from a hall listed in OpenStreetMap or Overture Maps are reported as such: the source shown to
 * residents says where the pin came from, and the note says it is a listed hall, not just the barangay.
 */
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { BARANGAY_COORDS } from "../src/data/barangay-coords.js";
import { allOffices } from "../src/lib/directory.js";
import { BARANGAYS, DISTRICTS, barangayId } from "../src/data/barangays.js";

test("halls pinned from a map listing say so", () => {
  const listed = Object.entries(BARANGAY_COORDS).filter(([, c]) => c.source === "osm-hall" || c.source === "overture-hall");
  assert.ok(listed.length > 0, "at least one hall comes from a listing");
  const offices = new Map(allOffices().map((o) => [o.id, o]));
  for (const [id, c] of listed) {
    const o = offices.get(id)!;
    assert.equal(o.coordSource, c.source === "osm-hall" ? "osm" : "overture", id);
    assert.match(o.note ?? "", c.source === "osm-hall" ? /OpenStreetMap/ : /Overture/, id);
    assert.ok(o.lat === c.lat && o.lng === c.lng, `${id} keeps the listed position`);
  }
});

test("no hall pin sits on a point shared with another barangay's hall", () => {
  const seen = new Map<string, string>();
  for (const [id, c] of Object.entries(BARANGAY_COORDS)) {
    const key = `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`;
    assert.equal(seen.get(key), undefined, `${id} shares a pin with ${seen.get(key)}`);
    seen.set(key, id);
  }
});

// barangayId() is the key the pin file, both pin generators and the directory share: a collision or an orphan key
// would hand a hall another barangay's pin, or none, without any error.
test("every barangay has a unique id and exactly one pin entry, and no pin entry is orphaned", () => {
  const ids = DISTRICTS.flatMap((d) => BARANGAYS[d].map((n) => barangayId(n, d)));
  assert.equal(new Set(ids).size, ids.length, "two barangays share an id");
  assert.deepEqual(Object.keys(BARANGAY_COORDS).sort(), [...ids].sort());
});

// the README states the pin counts; it was wrong once after the numbers changed, so keep it tied to the data
test("the README states the same hall pin counts as the pin file", () => {
  const readme = readFileSync(fileURLToPath(new URL("../../README.md", import.meta.url)), "utf8");
  const count = (source: string) => Object.values(BARANGAY_COORDS).filter((c) => c.source === source).length;
  const osm = count("osm-hall");
  const overture = count("overture-hall");
  const total = Object.keys(BARANGAY_COORDS).length;
  const m = readme.match(/Of the (\d+) barangay-hall pins, (\d+) mark a hall listed in OpenStreetMap \((\d+)\) or Overture Maps \((\d+)\)[^]*?the other (\d+) do not mark the hall/);
  assert.ok(m, "the README sentence about hall pins is still there and in the expected form");
  assert.deepEqual(m.slice(1).map(Number), [total, osm + overture, osm, overture, total - osm - overture]);
});
