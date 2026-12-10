/**
 * A data file that can't be read is moved aside, never overwritten: the accounts in it can still be repaired.
 */
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";

const dataDir = mkdtempSync(join(tmpdir(), "govpath-unreadable-"));
process.env.GOVPATH_DATA_DIR = dataDir;
delete process.env.BLOB_READ_WRITE_TOKEN;
const damaged = '{"users":[{"id":"u1","email":"keep@test.local"}], cut off mid-write';
writeFileSync(join(dataDir, "db.json"), damaged);

after(() => rmSync(dataDir, { recursive: true, force: true }));

test("an unreadable data file is moved aside before anything is saved", async () => {
  const { app } = await import("../src/app.js");
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  // a request boots the app (which seeds the admin and saves), and a sign-up saves again
  const r = await fetch(base + "/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "new@test.local", password: "password-123" }),
  });
  server.close();
  assert.equal(r.status, 201);
  const kept = readdirSync(dataDir).filter((f) => f.startsWith("db.json.unreadable-"));
  assert.equal(kept.length, 1);
  assert.equal(readFileSync(join(dataDir, kept[0]), "utf8"), damaged, "the damaged file is kept exactly as it was");
  assert.match(readFileSync(join(dataDir, "db.json"), "utf8"), /new@test\.local/, "a fresh file is used from then on");
});
