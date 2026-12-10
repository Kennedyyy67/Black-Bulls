/**
 * With Vercel Blob failing, reading and asking keep working from the last known data,
 * and writes fail loudly instead of saving against stale data.
 * A local stand-in for the Blob API answers 503 and counts the calls, so nothing here touches the internet.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

let blobCalls = 0;
const fakeBlob = createServer((_req, res) => {
  blobCalls++;
  res.writeHead(503, { "Content-Type": "application/json" }).end('{"error":{"code":"service_unavailable","message":"down"}}');
});

let server: Server;
let base = "";

before(async () => {
  await new Promise<void>((r) => fakeBlob.listen(0, "127.0.0.1", r));
  process.env.VERCEL_BLOB_API_URL = `http://127.0.0.1:${(fakeBlob.address() as AddressInfo).port}`;
  process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_teststore_fakefakefakefake";
  process.env.GOVPATH_ADMIN_PASSWORD = "test-admin-password";
  const { app } = await import("../src/app.js");
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

after(() => {
  server?.close();
  fakeBlob.close();
});

test("asking and browsing still work while storage is down", async () => {
  const ask = await fetch(base + "/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: "how much is a PSA birth certificate?" }) });
  assert.equal(ask.status, 200);
  assert.equal(((await ask.json()) as { type: string }).type, "answer");
  assert.equal((await fetch(base + "/offices")).status, 200);
  assert.equal((await fetch(base + "/services")).status, 200);
  assert.ok(blobCalls > 0, "the stand-in storage was really asked");
});

test("after a failure, reads do not each retry storage during the pause", async () => {
  await fetch(base + "/offices");
  const before = blobCalls;
  for (let i = 0; i < 5; i++) assert.equal((await fetch(base + "/offices")).status, 200);
  assert.equal(blobCalls, before);
});

test("saving fails with an error instead of writing while storage is down", async () => {
  const r = await fetch(base + "/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "outage@test.local", password: "correct-horse-battery" }),
  });
  assert.equal(r.status, 500);
});
