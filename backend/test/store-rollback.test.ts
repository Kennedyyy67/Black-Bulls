/**
 * A save that fails must not leave the edit in memory: otherwise the admin is told "failed"
 * while residents keep reading the unsaved address, and it vanishes on the next restart.
 * The data folder sits under a regular file, so every write fails without touching the network.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "govpath-rollback-"));
const blocker = join(dir, "not-a-folder");
writeFileSync(blocker, "x");
process.env.GOVPATH_DATA_DIR = join(blocker, "data");
delete process.env.BLOB_READ_WRITE_TOKEN;

const { db, save, audit } = await import("../src/lib/store.js");

test("a failed save puts the database back as it was", async () => {
  const usersBefore = db.users.length;
  const auditBefore = db.audit.length;

  db.officeOverrides["lto-iloilo"] = { address: "Unsaved address" };
  db.checklists["someone"] = [];
  audit("admin@test.local", "office.update", "lto-iloilo");

  await assert.rejects(save());

  assert.equal(db.officeOverrides["lto-iloilo"], undefined);
  assert.equal(db.checklists["someone"], undefined);
  assert.equal(db.users.length, usersBefore);
  assert.equal(db.audit.length, auditBefore);
});
