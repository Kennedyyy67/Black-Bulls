import { test } from "node:test";
import assert from "node:assert/strict";
import { commuteOptions, commuteRoute, MAX_WALK_M } from "../src/lib/commute.js";
import type { JeepneyRoute } from "../src/data/jeepney-routes.js";

// a straight road running east, about 2.2 km long, with the jeepney heading east
const eastbound: JeepneyRoute = {
  id: 1,
  ref: "99",
  name: "Route 99: West–East",
  from: "West",
  to: "East",
  points: [
    [10.7, 122.5],
    [10.7, 122.51],
    [10.7, 122.52],
  ],
};

test("a route is offered only in its direction of travel", () => {
  const west: [number, number] = [10.7, 122.5005];
  const east: [number, number] = [10.7, 122.5195];
  assert.equal(commuteOptions(west, east, [eastbound]).length, 1);
  assert.equal(commuteOptions(east, west, [eastbound]).length, 0);
});

test("nothing is offered when the walk to the route is too far, or the ride too short", () => {
  const farNorth: [number, number] = [10.7 + (MAX_WALK_M + 100) / 110_600, 122.5005];
  assert.equal(commuteOptions(farNorth, [10.7, 122.5195], [eastbound]).length, 0);
  assert.equal(commuteOptions([10.7, 122.5], [10.7, 122.5015], [eastbound]).length, 0); // about 160 m
});

test("the ridden line runs from the boarding point to the alighting point", () => {
  const [o] = commuteOptions([10.7, 122.5005], [10.7, 122.5195], [eastbound]);
  assert.deepEqual(o.ride[0], o.board);
  assert.deepEqual(o.ride[o.ride.length - 1], o.alight);
  assert.ok(o.rideM > 1900 && o.rideM < 2200, `ride was ${o.rideM} m`);
});

// the real data: these trips were checked against the mapped routes
test("Molo to City Hall is a direct jeepney ride with readable steps", () => {
  const r = commuteRoute([10.69683, 122.54628], [10.69262, 122.57262]);
  assert.ok(r);
  assert.equal(r.source, "jeepney");
  assert.equal(r.mode, "commute");
  assert.equal(r.steps.length, 4);
  assert.match(r.steps[1].instruction, /^Ride Route \d+ toward /);
  assert.deepEqual(r.geometry[0], [10.69683, 122.54628]);
  assert.deepEqual(r.geometry[r.geometry.length - 1], [10.69262, 122.57262]);
  assert.ok(r.duration > 10 * 60 && r.duration < 40 * 60, `estimate was ${r.duration / 60} min`);
});

test("no route is made up where none is mapped", () => {
  assert.equal(commuteRoute([10.6, 122.5], [10.69262, 122.57262]), null);
});

test("a loop route is ridden forward only: the stop after the start, not the one before it", () => {
  // a square about 1.1 km a side, ridden anticlockwise from the south-west corner
  const loop: JeepneyRoute = {
    id: 2, ref: "98", name: "Route 98: Loop", from: "Loop", to: "Loop",
    points: [[10.7, 122.5], [10.7, 122.51], [10.71, 122.51], [10.71, 122.5], [10.7, 122.5]],
  };
  const nearStart: [number, number] = [10.7, 122.5003];
  const northWest: [number, number] = [10.7095, 122.5003];
  const [o] = commuteOptions(nearStart, northWest, [loop]);
  assert.ok(o.rideM > 2800, `rode ${o.rideM} m the long way round, as the jeepney runs`);
});

test("the same place twice is not a ride", () => {
  assert.equal(commuteOptions([10.7, 122.505], [10.7, 122.505], [eastbound]).length, 0);
});
