/**
 * The /route endpoint over real HTTP, with the public routing server made to fail: bad input is a plain 400, a dead
 * routing server still gives the labelled straight-line estimate (never a 5xx), and the endpoint is rate limited.
 * fetch is wrapped for the whole file: calls to the test listener pass through, anything else answers 503.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

const dataDir = mkdtempSync(join(tmpdir(), "govpath-route-test-"));
process.env.GOVPATH_DATA_DIR = dataDir;
delete process.env.BLOB_READ_WRITE_TOKEN;

const realFetch = globalThis.fetch;
let outbound = 0;
globalThis.fetch = ((input: Parameters<typeof fetch>[0], init?: RequestInit) => {
  if (String(input).startsWith("http://127.0.0.1")) return realFetch(input, init);
  outbound++;
  return Promise.resolve(new Response("routing server down", { status: 503 }));
}) as typeof fetch;

let server: Server;
let base = "";

before(async () => {
  const { app } = await import("../src/app.js");
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

after(() => {
  globalThis.fetch = realFetch;
  server?.close();
  rmSync(dataDir, { recursive: true, force: true });
});

const get = async (path: string) => {
  const res = await fetch(base + path);
  return { status: res.status, body: (await res.json()) as Record<string, unknown>, headers: res.headers };
};

const FROM = "10.69683,122.54628";
const TO = "10.69262,122.57262";

test("a missing, malformed or out-of-range point is a 400 and never reaches the routing server", async () => {
  const bad = [
    "/route",
    `/route?from=${FROM}`,
    `/route?to=${TO}`,
    `/route?from=abc,def&to=${TO}`,
    `/route?from=10.7&to=${TO}`,
    `/route?from=91,122.5&to=${TO}`,
    `/route?from=10.7,181&to=${TO}`,
    `/route?from=${FROM}&to=NaN,122.5`,
  ];
  for (const path of bad) {
    const r = await get(path);
    assert.equal(r.status, 400, path);
    assert.match(String(r.body.error), /from=lat,lng and to=lat,lng/, path);
  }
  assert.equal(outbound, 0, "no request left the server for bad input");
});

test("a dead routing server still answers car and foot with the labelled estimate", async () => {
  for (const mode of ["car", "foot"]) {
    const r = await get(`/route?from=${FROM}&to=${TO}&mode=${mode}`);
    assert.equal(r.status, 200, mode);
    assert.equal(r.body.source, "estimate", `${mode} is labelled an estimate, not a real route`);
    assert.equal(r.body.mode, mode);
    assert.ok(Number(r.body.distance) > 0 && Number.isFinite(Number(r.body.duration)), mode);
    assert.ok(Array.isArray(r.body.geometry) && (r.body.geometry as unknown[]).length >= 2, mode);
  }
  assert.ok(outbound > 0, "the routing server was tried first");
});

test("an unknown mode is treated as car, not an error", async () => {
  const r = await get(`/route?from=${FROM}&to=${TO}&mode=teleport`);
  assert.equal(r.status, 200);
  assert.equal(r.body.mode, "car");
});

test("the route endpoint is rate limited per address, with a Retry-After", async () => {
  // invalid requests are cheap and still count; the 90 per minute limit is shared with the calls above
  let limited: Awaited<ReturnType<typeof get>> | null = null;
  for (let i = 0; i < 100 && !limited; i++) {
    const r = await get("/route");
    if (r.status === 429) limited = r;
  }
  assert.ok(limited, "a 429 arrives before 100 requests");
  assert.match(String(limited.body.error), /Too many route requests/);
  assert.ok(Number(limited.headers.get("retry-after")) > 0);
});
