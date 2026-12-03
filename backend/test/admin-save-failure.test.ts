/**
 * Review finding: an admin edit whose save failed (500) was still served by the next GET /offices.
 * This follows the same steps over HTTP: the data folder is swapped for a plain file after the app has booted,
 * so the next save fails without touching the network.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

const root = mkdtempSync(join(tmpdir(), "govpath-savefail-"));
const dataDir = join(root, "data");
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
  rmSync(root, { recursive: true, force: true });
});

async function call(path: string, init: RequestInit & { cookie?: string } = {}) {
  const res = await fetch(base + path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.cookie ? { Cookie: init.cookie } : {}) },
  });
  return { status: res.status, body: (await res.json()) as any, cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "" };
}

test("an admin edit that fails to save is not shown to later reads", async () => {
  const before = (await call("/offices")).body.offices.find((o: { id: string }) => o.id === "psa-iloilo");
  const login = await call("/auth/login", { method: "POST", body: JSON.stringify({ email: "admin@test.local", password: "test-admin-password" }) });
  assert.equal(login.status, 200);

  rmSync(dataDir, { recursive: true, force: true });
  writeFileSync(dataDir, "now a file, so saving cannot create the folder");

  const edit = await call("/admin/offices/psa-iloilo", { method: "PATCH", cookie: login.cookie, body: JSON.stringify({ address: "Unsaved test address" }) });
  assert.equal(edit.status, 500);

  const after = (await call("/offices")).body.offices.find((o: { id: string }) => o.id === "psa-iloilo");
  assert.equal(after.address, before.address);

  const overview = await call("/admin/overview", { cookie: login.cookie });
  assert.ok(!overview.body.audit.some((a: { action: string }) => a.action === "office.update"), "the failed edit is not in the activity log");
});
