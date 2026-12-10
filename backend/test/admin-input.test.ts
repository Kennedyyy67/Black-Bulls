/**
 * Admin edits store only what the page can show: real dates that aren't in the future, and text for text fields.
 * Dates are Manila's, not UTC's.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { isPastOrToday, todayInManila } from "../src/lib/dates.js";

const dataDir = mkdtempSync(join(tmpdir(), "govpath-admin-input-"));
process.env.GOVPATH_DATA_DIR = dataDir;
process.env.GOVPATH_ADMIN_EMAIL = "admin@test.local";
process.env.GOVPATH_ADMIN_PASSWORD = "test-admin-password";
delete process.env.BLOB_READ_WRITE_TOKEN;

let server: Server;
let base = "";
let cookie = "";

before(async () => {
  const { app } = await import("../src/app.js");
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  const r = await fetch(base + "/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@test.local", password: "test-admin-password" }),
  });
  cookie = r.headers.get("set-cookie")!.split(";")[0];
});

after(() => {
  server?.close();
  rmSync(dataDir, { recursive: true, force: true });
});

async function edit(body: unknown) {
  const r = await fetch(base + "/admin/offices/psa-iloilo", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
  });
  return { status: r.status, body: await r.json() };
}

test("the last-verified date must be a real day, sent as text, and not in the future", async () => {
  for (const bad of ["2026-99-99", "2026-02-30", "2999-01-01", ["2026-01-01"], 20260101, "Dec 1"]) {
    const r = await edit({ lastVerified: bad });
    assert.equal(r.status, 400, JSON.stringify(bad));
    assert.equal(r.body.field, "lastVerified");
  }
  const ok = await edit({ lastVerified: "2026-12-01" });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.office.lastVerified, "2026-12-01");
  assert.equal((await edit({ lastVerified: null })).body.office.lastVerified, null);
});

test("text fields take text only", async () => {
  assert.equal((await edit({ name: 12345 })).status, 400);
  assert.equal((await edit({ phone: { a: 1 } })).status, 400);
  const ok = await edit({ phone: " (033) 123 4567 ", note: null });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.office.phone, "(033) 123 4567");
  assert.equal(ok.body.office.note, "");
});

test("today is Manila's date, which is ahead of UTC until 8 a.m.", () => {
  assert.equal(todayInManila(new Date("2026-12-10T23:30:00Z")), "2026-12-11"); // 7:30 a.m. on the 11th in Manila
  assert.equal(todayInManila(new Date("2026-12-10T15:59:00Z")), "2026-12-10"); // 11:59 p.m. on the 10th
  assert.equal(isPastOrToday("2026-12-11", new Date("2026-12-10T23:30:00Z")), true);
  assert.equal(isPastOrToday("2026-12-12", new Date("2026-12-10T23:30:00Z")), false);
});
