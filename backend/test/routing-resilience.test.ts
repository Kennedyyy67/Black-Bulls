/**
 * Routing against a failing server: no real network. fetch is replaced for the whole file.
 */
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { resetRouting, route } from "../src/lib/routing.js";

const realFetch = globalThis.fetch;
let calls = 0;

function okRoute() {
  return Response.json({
    code: "Ok",
    routes: [{ distance: 1200, duration: 300, geometry: { coordinates: [[122.55, 10.7], [122.56, 10.71]] }, legs: [{ steps: [] }] }],
  });
}

beforeEach(() => {
  calls = 0;
  resetRouting();
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const A: [number, number] = [10.70, 122.55];
const at = (n: number): [number, number] => [10.71 + n / 1000, 122.56];

test("simultaneous identical requests make one call to the routing server", async () => {
  globalThis.fetch = (async () => {
    calls++;
    await new Promise((r) => setTimeout(r, 20));
    return okRoute();
  }) as typeof fetch;
  const all = await Promise.all([route(A, at(0), "car"), route(A, at(0), "car"), route(A, at(0), "car")]);
  assert.equal(calls, 1);
  assert.ok(all.every((r) => r.source === "osrm"));
  await route(A, at(0), "car");
  assert.equal(calls, 1, "the finished route is served from the cache");
});

test("a server error is retried once, and a transient one still gives a real route", async () => {
  globalThis.fetch = (async () => (++calls === 1 ? new Response("down", { status: 503 }) : okRoute())) as typeof fetch;
  const r = await route(A, at(1), "car");
  assert.equal(r.source, "osrm");
  assert.equal(calls, 2);
});

test("after three failures in a row the server is skipped and the estimate comes back at once", async () => {
  globalThis.fetch = (async () => {
    calls++;
    return new Response("down", { status: 503 });
  }) as typeof fetch;
  for (let i = 0; i < 3; i++) assert.equal((await route(A, at(10 + i), "car")).source, "estimate");
  const before = calls;
  const r = await route(A, at(20), "car");
  assert.equal(r.source, "estimate");
  assert.equal(calls, before, "no call is made while the pause lasts");
});

test("'no route' answers do not count as a broken server", async () => {
  globalThis.fetch = (async () => {
    calls++;
    return Response.json({ code: "NoRoute" });
  }) as typeof fetch;
  for (let i = 0; i < 4; i++) assert.equal((await route(A, at(30 + i), "foot")).source, "estimate");
  assert.equal(calls, 4, "every request still asks the server");
});

test("a client error such as 429 is not retried", async () => {
  globalThis.fetch = (async () => {
    calls++;
    return new Response("slow down", { status: 429 });
  }) as typeof fetch;
  assert.equal((await route(A, at(40), "car")).source, "estimate");
  assert.equal(calls, 1);
});
