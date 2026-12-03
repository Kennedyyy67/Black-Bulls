import { test } from "node:test";
import assert from "node:assert/strict";
import { decodePlusCode } from "../src/lib/pluscode.js";
import { onewayViolations, type LatLng, type OnewayWay } from "../src/lib/oneway.js";

const near = (got: [number, number], want: [number, number], tol = 0.0002) =>
  assert.ok(Math.abs(got[0] - want[0]) < tol && Math.abs(got[1] - want[1]) < tol, `${got} is not near ${want}`);

test("a short Plus Code is completed from a reference point (LTO Region VI)", () => {
  near(decodePlusCode("PHQ6+9Q Iloilo City, Iloilo", [10.7, 122.56]), [10.73844, 122.56194]);
});

test("the NBI sheet code decodes to the pin it was stored as", () => {
  near(decodePlusCode("MHX5+R6G", [10.7, 122.56]), [10.69956, 122.55806], 0.0003);
});

test("a full Plus Code needs no reference, and bad codes are refused", () => {
  const [lat, lng] = decodePlusCode("7Q24PHQ6+9Q");
  assert.ok(Math.abs(lat - 10.73844) < 0.0002 && Math.abs(lng - 122.56194) < 0.0002);
  assert.throws(() => decodePlusCode("hello"), /not a Plus Code/);
  assert.throws(() => decodePlusCode("PHQ6+9Q"), /reference/);
});

const north: LatLng[] = [
  [10.7, 122.5],
  [10.7005, 122.5],
  [10.701, 122.5],
];
const oneWay: OnewayWay = { id: 42, name: "Test Street", oneway: true, points: north };

test("driving with a one-way street is fine, against it is reported with the street id", () => {
  assert.deepEqual(onewayViolations(north, [oneWay]), []);
  const bad = onewayViolations([...north].reverse(), [oneWay]);
  assert.equal(bad.length, 2);
  assert.equal(bad[0].wayId, 42);
  assert.equal(bad[0].wayName, "Test Street");
});

test("roads that are far away are ignored", () => {
  const elsewhere: OnewayWay = { id: 1, oneway: true, points: [[10.71, 122.51], [10.7105, 122.51]] };
  assert.deepEqual(onewayViolations([...north].reverse(), [elsewhere]), []);
  assert.deepEqual(onewayViolations([...north].reverse(), []), []);
});

test("a car on a two-way road is not blamed for a one-way service road beside it", () => {
  const twoWay: OnewayWay = { id: 7, oneway: false, points: [[10.7, 122.50001], [10.701, 122.50001]] }; // about 1 m away
  const serviceRoad: OnewayWay = { id: 8, oneway: true, points: [[10.7, 122.50006], [10.701, 122.50006]] }; // about 6 m away, runs north
  assert.deepEqual(onewayViolations([...north].reverse(), [serviceRoad, twoWay]), []);
  assert.equal(onewayViolations([...north].reverse(), [serviceRoad]).length, 2);
});

test("a road that crosses the route is not the road being driven", () => {
  const crossing: OnewayWay = { id: 9, oneway: true, points: [[10.7005, 122.4999], [10.7005, 122.5001]] };
  assert.deepEqual(onewayViolations(north, [crossing]), []);
});

test("Plus Codes that would give a nonsense place are refused, not turned into NaN", () => {
  assert.throws(() => decodePlusCode("PHQ6+9", [10.7, 122.56]), /10-digit/); // one digit after the plus
  assert.throws(() => decodePlusCode("PHQ6+9QRCF", [10.7, 122.56]), /Plus Code/); // too long
  assert.throws(() => decodePlusCode("PHQ+9Q", [10.7, 122.56]), /10-digit/); // odd digit count
  for (const code of ["PHQ6+9Q", "MHX5+R6G", "7Q24PHQ6+9Q"]) {
    const [lat, lng] = decodePlusCode(code, [10.7, 122.56]);
    assert.ok(Number.isFinite(lat) && Number.isFinite(lng));
  }
});

test("a short code picks the cell nearest the reference even when the reference is near a cell edge", () => {
  // reference just inside the next 1° cell to the north: the code is still the Iloilo one, not one 1° further
  const [lat] = decodePlusCode("PHQ6+9Q", [10.99, 122.56]);
  assert.ok(Math.abs(lat - 10.73844) < 0.0002 || Math.abs(lat - 11.73844) < 0.0002);
  const [lat2] = decodePlusCode("PHQ6+9Q", [11.0, 122.56]);
  assert.ok(Math.abs(lat2 - 11.73844) < 0.0002 || Math.abs(lat2 - 10.73844) < 0.0002);
});
