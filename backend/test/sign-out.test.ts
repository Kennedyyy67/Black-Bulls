/**
 * Signing out ends the session everywhere: the cookie it was sent with, and any copy of it, stop working.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

const dataDir = mkdtempSync(join(tmpdir(), "govpath-sign-out-"));
process.env.GOVPATH_DATA_DIR = dataDir;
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

async function call(path: string, method = "GET", body?: unknown, cookie?: string) {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json(), cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
const me = async (cookie: string) => (await call("/auth/me", "GET", undefined, cookie)).body.user?.email ?? null;

test("a copied cookie stops working once its owner signs out", async () => {
  const phone = (await call("/auth/signup", "POST", { email: "shared@test.local", password: "password-123" })).cookie;
  const copy = phone; // the same cookie, taken from the browser before signing out
  assert.equal(await me(copy), "shared@test.local");
  assert.equal((await call("/auth/logout", "POST", {}, phone)).status, 200);
  assert.equal(await me(copy), null);
  assert.equal((await call("/checklist", "GET", undefined, copy)).status, 401);
});

test("signing out signs out the account's other devices too, and signing in again works", async () => {
  const laptop = (await call("/auth/login", "POST", { email: "shared@test.local", password: "password-123" })).cookie;
  const phone = (await call("/auth/login", "POST", { email: "shared@test.local", password: "password-123" })).cookie;
  await call("/auth/logout", "POST", {}, phone);
  assert.equal(await me(laptop), null);
  const again = (await call("/auth/login", "POST", { email: "shared@test.local", password: "password-123" })).cookie;
  assert.equal(await me(again), "shared@test.local");
});

test("signing out with no session still answers ok", async () => {
  assert.equal((await call("/auth/logout", "POST", {})).status, 200);
});
