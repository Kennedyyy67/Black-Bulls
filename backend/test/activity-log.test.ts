/**
 * The admin Activity tab lists changes to office data. Sign-ups are logged apart, so many of them can't push those changes out.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

const dataDir = mkdtempSync(join(tmpdir(), "govpath-activity-"));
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

test("an office change stays in the Activity tab after hundreds of sign-ups", async () => {
  const login = await fetch(base + "/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@test.local", password: "test-admin-password" }),
  });
  const cookie = login.headers.get("set-cookie")!.split(";")[0];
  const edit = await fetch(base + "/admin/offices/psa-iloilo", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ phone: "(033) 000 0000" }),
  });
  assert.equal(edit.status, 200);

  const { audit } = await import("../src/lib/store.js");
  for (let i = 0; i < 300; i++) audit(`resident${i}@test.local`, "account.create", `u${i}`);

  const overview = await (await fetch(base + "/admin/overview", { headers: { Cookie: cookie } })).json();
  assert.deepEqual(
    overview.audit.map((e: { action: string; target: string }) => `${e.action} ${e.target}`),
    ["office.update psa-iloilo"],
  );
});
