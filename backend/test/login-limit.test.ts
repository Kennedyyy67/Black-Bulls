/**
 * The sign-in limit counts every spelling of the address together: Express routes /auth/Login and /auth/login/ to the
 * same handler, so they must not each get a fresh set of attempts.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

const dataDir = mkdtempSync(join(tmpdir(), "govpath-login-limit-"));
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

const login = (path: string) =>
  fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "someone@test.local", password: "wrong-password" }),
  }).then((r) => r.status);

test("changing the case or adding a slash does not reset the sign-in limit", async () => {
  for (let i = 0; i < 12; i++) assert.equal(await login("/auth/login"), 401);
  assert.equal(await login("/auth/login"), 429);
  for (const variant of ["/auth/Login", "/auth/LOGIN", "/auth/login/", "/AUTH/login"]) {
    assert.equal(await login(variant), 429, variant);
  }
});

test("signing up keeps its own count, separate from signing in", async () => {
  const r = await fetch(base + "/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "new@test.local", password: "password-123" }),
  });
  assert.equal(r.status, 201);
});
