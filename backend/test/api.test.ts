/**
 * End-to-end API checks against a real Express listener with a throwaway data dir.
 * Routing is left out on purpose: it calls a public OSRM server and CI shouldn't depend on it.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

const dataDir = mkdtempSync(join(tmpdir(), "govpath-test-"));
process.env.GOVPATH_DATA_DIR = dataDir;
process.env.GOVPATH_ADMIN_EMAIL = "admin@test.local";
process.env.GOVPATH_ADMIN_PASSWORD = "test-admin-password";
delete process.env.BLOB_READ_WRITE_TOKEN;

let server: Server;
let base = "";

before(async () => {
  const { app } = await import("../src/app.js");
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

after(() => {
  server?.close();
  rmSync(dataDir, { recursive: true, force: true });
});

async function call(path: string, init: RequestInit & { cookie?: string } = {}) {
  const res = await fetch(base + path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.cookie ? { Cookie: init.cookie } : {}) },
  });
  const body = await res.json();
  return { status: res.status, body, cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "" };
}

test("health and catalogue", async () => {
  const h = await call("/health");
  assert.equal(h.status, 200);
  assert.equal(h.body.services, 15);
  const s = await call("/services");
  assert.equal(s.body.services.length, 15);
  const o = await call("/offices");
  assert.equal(o.body.offices.filter((x: { kind: string }) => x.kind === "barangay").length, 180);
});

test("every barangay hall has a pin inside Iloilo City, never the district-centre fallback", async () => {
  const o = await call("/offices");
  const halls = o.body.offices.filter((x: { kind: string }) => x.kind === "barangay");
  const fallback = halls.filter((x: { coordSource: string }) => x.coordSource === "district-centroid");
  assert.deepEqual(fallback.map((x: { id: string }) => x.id), []);
  const outside = halls.filter((x: { lat: number; lng: number }) => !(x.lat > 10.65 && x.lat < 10.78 && x.lng > 122.48 && x.lng < 122.63));
  assert.deepEqual(outside.map((x: { id: string }) => x.id), []);
});

test("key pins say how they were found; LTO keeps its supplied Plus Code", async () => {
  const o = await call("/offices");
  const by = (src: string) =>
    o.body.offices.filter((x: { coordSource: string; kind: string }) => x.kind !== "barangay" && x.coordSource === src).map((x: { id: string }) => x.id).sort();
  assert.deepEqual(by("osm"), ["clinic-life-extension", "clinic-medical-city", "dfa-iloilo", "sss-iloilo"]);
  assert.deepEqual(by("overture"), ["ds-imperial"]);
  assert.deepEqual(by("street-address"), ["ds-gjn"]);
  assert.deepEqual(by("cross-checked"), [
    "clinic-hlo", "ds-a2z", "ds-eagle", "ds-mj", "dti-iloilo", "iloilo-city-treasurer", "philhealth-iloilo",
  ]);
  const lto = o.body.offices.find((x: { id: string }) => x.id === "lto-iloilo");
  assert.equal(lto.coordSource, "supplied-plus-code");
  assert.ok(Math.abs(lto.lat - 10.73844) < 0.0005 && Math.abs(lto.lng - 122.56194) < 0.0005);
});

test("every provider and office pin is inside the Iloilo City area, and no two providers share a spot", async () => {
  const o = await call("/offices");
  const keyPins = o.body.offices.filter((x: { kind: string; lat: number | null }) => x.kind !== "barangay" && x.lat !== null);
  const outside = keyPins.filter((x: { lat: number; lng: number }) => !(x.lat > 10.65 && x.lat < 10.78 && x.lng > 122.48 && x.lng < 122.63));
  assert.deepEqual(outside.map((x: { id: string }) => x.id), []);
  const providers = keyPins.filter((x: { kind: string }) => x.kind === "driving-school" || x.kind === "clinic");
  for (const a of providers) {
    for (const b of providers) {
      if (a.id >= b.id) continue;
      const metres = Math.hypot((a.lat - b.lat) * 110600, (a.lng - b.lng) * 109300);
      if (a.id === "clinic-hlo" && b.id === "clinic-life-extension") continue; // both are inside Robinsons Place Iloilo
      assert.ok(metres > 40, `${a.id} and ${b.id} are ${Math.round(metres)} m apart`);
    }
  }
});

test("ask returns a cited answer and refuses unknowns", async () => {
  const r = await call("/ask", { method: "POST", body: JSON.stringify({ question: "Magkano ang PSA birth certificate?" }) });
  assert.equal(r.body.type, "answer");
  assert.equal(r.body.service.id, "psa-birth-certificate");
  assert.equal(r.body.language, "fil");
  const n = await call("/ask", { method: "POST", body: JSON.stringify({ question: "best lechon in town" }) });
  assert.equal(n.body.type, "nomatch");
  const bad = await call("/ask", { method: "POST", body: JSON.stringify({ question: "  " }) });
  assert.equal(bad.status, 400);
});

test("accounts and checklist", async () => {
  const weak = await call("/auth/signup", { method: "POST", body: JSON.stringify({ email: "a@b.co", password: "short" }) });
  assert.equal(weak.status, 400);

  const anon = await call("/checklist");
  assert.equal(anon.status, 401);

  const su = await call("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email: "resident@test.local", password: "resident-pass-1" }),
  });
  assert.equal(su.status, 201);
  assert.ok(su.cookie.startsWith("gp_session="));

  const dup = await call("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email: "resident@test.local", password: "resident-pass-1" }),
  });
  assert.equal(dup.status, 409);

  const saved = await call("/checklist", { method: "POST", cookie: su.cookie, body: JSON.stringify({ serviceId: "psa-cenomar" }) });
  assert.equal(saved.status, 201);
  assert.equal(saved.body.items.length, 1);

  const ticked = await call("/checklist/psa-cenomar", {
    method: "PATCH",
    cookie: su.cookie,
    body: JSON.stringify({ checked: ["Valid ID or authorization", "not a real requirement"] }),
  });
  assert.deepEqual(ticked.body.items[0].checked, ["Valid ID or authorization"]);

  const forbidden = await call("/admin/overview", { cookie: su.cookie });
  assert.equal(forbidden.status, 403);

  const removed = await call("/checklist/psa-cenomar", { method: "DELETE", cookie: su.cookie });
  assert.equal(removed.body.items.length, 0);
});

test("admin can edit office data", async () => {
  const bad = await call("/auth/login", { method: "POST", body: JSON.stringify({ email: "admin@test.local", password: "nope" }) });
  assert.equal(bad.status, 401);
  const li = await call("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "admin@test.local", password: "test-admin-password" }),
  });
  assert.equal(li.status, 200);
  assert.equal(li.body.user.role, "admin");

  const edit = await call("/admin/offices/psa-iloilo", {
    method: "PATCH",
    cookie: li.cookie,
    body: JSON.stringify({ phone: "(033) 123-4567", lat: "10.7" }),
  });
  assert.equal(edit.status, 200);
  assert.equal(edit.body.office.phone, "(033) 123-4567");
  assert.equal(edit.body.office.lat, 10.7);

  const invalid = await call("/admin/offices/psa-iloilo", { method: "PATCH", cookie: li.cookie, body: JSON.stringify({ lat: "north" }) });
  assert.equal(invalid.status, 400);

  const verify = await call("/admin/services/psa-cenomar/verify", { method: "POST", cookie: li.cookie });
  assert.equal(verify.body.service.verifiedByAdmin.by, "admin@test.local");
});

test("commute mode returns a jeepney route, or a plain 404 when none is mapped", async () => {
  const ok = await call("/route?from=10.69683,122.54628&to=10.69262,122.57262&mode=commute");
  assert.equal(ok.status, 200);
  assert.equal(ok.body.source, "jeepney");
  const none = await call("/route?from=10.6,122.5&to=10.69262,122.57262&mode=commute");
  assert.equal(none.status, 404);
  assert.match(none.body.error, /jeepney/);
  assert.equal((await call("/health")).body.jeepneyRoutes, 30);
});

test("commute mode says so when you are already at the office", async () => {
  const same = await call("/route?from=10.69262,122.57262&to=10.69262,122.57262&mode=commute");
  assert.equal(same.status, 400);
  assert.match(same.body.error, /already/);
});
