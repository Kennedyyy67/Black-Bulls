/**
 * Input checks and limits: rate limiting on /ask, checklist barangay validation, admin pin range, password length.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

const dataDir = mkdtempSync(join(tmpdir(), "govpath-hardening-"));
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
  return { status: res.status, body: await res.json(), cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "", retryAfter: res.headers.get("retry-after") };
}

const post = (path: string, body: unknown, cookie?: string) => call(path, { method: "POST", body: JSON.stringify(body), cookie });

test("signup refuses a password longer than 72 bytes", async () => {
  const r = await post("/auth/signup", { email: "long@test.local", password: "x".repeat(129) });
  assert.equal(r.status, 400);
  assert.equal(r.body.field, "password");
});

test("an unknown email and a wrong password get the same login error", async () => {
  await post("/auth/signup", { email: "known@test.local", password: "correct-horse-battery" });
  const wrong = await post("/auth/login", { email: "known@test.local", password: "not-the-password" });
  const unknown = await post("/auth/login", { email: "nobody@test.local", password: "not-the-password" });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.body.error, unknown.body.error);
});

test("a checklist only stores a barangay hall that exists", async () => {
  const su = await post("/auth/signup", { email: "list@test.local", password: "correct-horse-battery" });
  const offices = (await call("/offices")).body.offices as Array<{ id: string; kind: string }>;
  const hall = offices.find((o) => o.kind === "barangay")!.id;
  const bogus = await post("/checklist", { serviceId: "iloilo-barangay-certification-first-time-jobseeker", barangayId: "x".repeat(5000) }, su.cookie);
  assert.equal(bogus.body.items[0].barangayId, null);
  const real = await call("/checklist/iloilo-barangay-certification-first-time-jobseeker", { method: "PATCH", cookie: su.cookie, body: JSON.stringify({ barangayId: hall }) });
  assert.equal(real.body.items[0].barangayId, hall);
  const notAHall = await call("/checklist/iloilo-barangay-certification-first-time-jobseeker", { method: "PATCH", cookie: su.cookie, body: JSON.stringify({ barangayId: "dti-iloilo" }) });
  assert.equal(notAHall.body.items[0].barangayId, null);
});

test("admin pin edits must stay in the Iloilo area and cannot be empty", async () => {
  const li = await post("/auth/login", { email: "admin@test.local", password: "test-admin-password" });
  const patch = (b: unknown) => call("/admin/offices/psa-iloilo", { method: "PATCH", cookie: li.cookie, body: JSON.stringify(b) });
  assert.equal((await patch({ lat: 0, lng: 0 })).status, 400, "0,0 is the middle of the ocean");
  assert.equal((await patch({ lat: 122.56 })).status, 400, "swapped coordinates");
  assert.equal((await patch({ lat: "" })).status, 400, "empty");
  assert.equal((await patch({ lng: 125 })).status, 400, "far east");
  const ok = await patch({ lat: 10.71, lng: 122.56 });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.office.lat, 10.71);
});

test("/ask is rate limited per address and says when to retry", async () => {
  let limited: Awaited<ReturnType<typeof post>> | undefined;
  for (let i = 0; i < 260 && !limited; i++) {
    const r = await post("/ask", { question: "how much is a cedula?" });
    if (r.status === 429) limited = r;
    else assert.equal(r.status, 200);
  }
  assert.ok(limited, "expected a 429 within 260 requests");
  assert.match(limited.body.error, /wait a minute/i);
  assert.ok(Number(limited.retryAfter) > 0);
});

test("simultaneous signups for one email create one account and answer the rest with 409", async () => {
  const rs = await Promise.all([1, 2, 3, 4, 5].map(() => post("/auth/signup", { email: "race@test.local", password: "password-123" })));
  assert.equal(rs.filter((r) => r.status === 201).length, 1);
  assert.equal(rs.filter((r) => r.status === 409).length, 4);
  const login = await post("/auth/login", { email: "race@test.local", password: "password-123" });
  assert.equal(login.status, 200);
});

test("signup refuses an email longer than 254 characters", async () => {
  const r = await post("/auth/signup", { email: `${"a".repeat(250)}@test.local`, password: "password-123" });
  assert.equal(r.status, 400);
  assert.equal(r.body.field, "email");
});

test("signup counts bytes, not characters, against the 72-byte password limit", async () => {
  const ok = await post("/auth/signup", { email: "bytes-ok@test.local", password: "x".repeat(72) });
  assert.equal(ok.status, 201);
  const tooLong = await post("/auth/signup", { email: "bytes-long@test.local", password: "ñ".repeat(37) }); // 37 characters, 74 bytes
  assert.equal(tooLong.status, 400);
  assert.equal(tooLong.body.field, "password");
});

test("an admin edit that leaves the pin alone keeps its status; moving the pin makes it approximate", async () => {
  const li = await post("/auth/login", { email: "admin@test.local", password: "test-admin-password" });
  const patch = (b: unknown) => call("/admin/offices/dti-iloilo", { method: "PATCH", cookie: li.cookie, body: JSON.stringify(b) });
  const before = (await call("/offices")).body.offices.find((o: { id: string }) => o.id === "dti-iloilo");
  assert.equal(before.coordSource, "cross-checked");
  // the same coordinates sent back with a changed note: the pin and its status stay
  const same = await patch({ lat: before.lat, lng: before.lng, note: "Mon–Fri only." });
  assert.equal(same.status, 200);
  assert.equal(same.body.office.coordSource, "cross-checked");
  assert.equal(same.body.office.lat, before.lat);
  assert.equal(same.body.office.note, "Mon–Fri only.");
  // a coordinate that really changed: the pin is approximate again
  const moved = await patch({ lat: before.lat + 0.0005, lng: before.lng });
  assert.equal(moved.status, 200);
  assert.equal(moved.body.office.coordSource, "approximate");
});

test("a broken or oversized request body is a 4xx, not a server error", async () => {
  const broken = await call("/ask", { method: "POST", body: "{bad" });
  assert.equal(broken.status, 400);
  const huge = await call("/ask", { method: "POST", body: JSON.stringify({ question: "a".repeat(40_000) }) });
  assert.equal(huge.status, 413);
  assert.match(huge.body.error, /too large/);
});
