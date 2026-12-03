/**
 * Blob mode, two saves in flight at once. Save A fails and puts memory back. Save B was started while A was in flight,
 * so its edit went with the rollback: it must fail too, and must not write a body that still holds A's failed edit.
 * Saves also wait for each other, so when A succeeds B writes after it.
 * A queued save also fails if a refresh replaced memory while it waited, because that wiped its edit too. A save whose write
 * was in flight when a refresh replaced memory fails too, and the etag is dropped so the next refresh reloads storage.
 * When a put fails without an answer (timeout), storage is read back: if it holds our copy the save succeeded, otherwise
 * (or if the read-back fails too) it is rolled back.
 * @vercel/blob is replaced by an in-memory fake whose put() calls stay pending until the test settles them. The fake
 * does not check ifMatch, so the 412 conflict path of a real put is not exercised here.
 */
import { mock, test } from "node:test";
import assert from "node:assert/strict";

class BlobPreconditionFailedError extends Error {}
interface PendingPut { body: string; resolve: (v: { etag: string }) => void; reject: (e: Error) => void }
const pendingPuts: PendingPut[] = [];
let stored = "{}";
let etagNo = 1;
const etag = () => `etag-${etagNo}`;
const tick = () => new Promise((r) => setImmediate(r));
let getFails = false;
let lastIfNoneMatch: string | undefined;

mock.module("@vercel/blob", {
  namedExports: {
    BlobPreconditionFailedError,
    put: (_path: string, body: string) => new Promise((resolve, reject) => pendingPuts.push({ body, resolve, reject })),
    get: async (_path: string, opts: { ifNoneMatch?: string }) => {
      if (getFails) throw new Error("read timed out");
      lastIfNoneMatch = opts.ifNoneMatch;
      return opts.ifNoneMatch === etag() ? { statusCode: 304 } : { statusCode: 200, stream: new Response(stored).body, blob: { etag: etag() } };
    },
  },
});
process.env.BLOB_READ_WRITE_TOKEN = "test-token";

const { db, refresh, save } = await import("../src/lib/store.js");

function settleOk(p: PendingPut): void {
  stored = p.body;
  etagNo++;
  p.resolve({ etag: etag() });
}

test("a save that overlaps a failed one fails too and never writes the failed edit", async () => {
  await refresh();

  db.officeOverrides["lto-iloilo"] = { address: "Edit one" };
  const first = save();
  db.officeOverrides["psa-iloilo"] = { address: "Edit two" };
  const second = save();
  const secondFailed = assert.rejects(second, /try again/);

  await tick();
  assert.equal(pendingPuts.length, 1, "the second save waits for the first");
  pendingPuts[0].reject(new Error("network down"));
  await assert.rejects(first, /network down/);
  await secondFailed;

  assert.equal(pendingPuts.length, 1, "the second save never wrote");
  assert.equal(stored, "{}", "storage never saw either edit");
  assert.equal(db.officeOverrides["lto-iloilo"], undefined);
  assert.equal(db.officeOverrides["psa-iloilo"], undefined);
});

test("saves queued behind one that succeeds are written in order, and a later save works after a failure", async () => {
  db.officeOverrides["lto-iloilo"] = { address: "Edit three" };
  const first = save();
  await tick();
  db.officeOverrides["psa-iloilo"] = { address: "Edit four" };
  const second = save();
  await tick();
  assert.equal(pendingPuts.length, 2, "the first save of this test is waiting");
  settleOk(pendingPuts[1]);
  await first;
  await tick();
  assert.equal(pendingPuts.length, 3, "the second save starts once the first is done");
  assert.match(pendingPuts[2].body, /Edit three/);
  assert.match(pendingPuts[2].body, /Edit four/);
  settleOk(pendingPuts[2]);
  await second;
  assert.match(stored, /Edit four/);
});

test("a save queued behind another fails if a refresh replaced memory while it waited", async () => {
  const before = pendingPuts.length;
  db.officeOverrides["lto-iloilo"] = { address: "Edit five" };
  const first = save();
  await tick();
  db.officeOverrides["dti-iloilo"] = { address: "Edit six" };
  const second = save();
  const secondFailed = assert.rejects(second, /try again/);
  await tick();
  assert.equal(pendingPuts.length, before + 1, "only the first save is writing");

  // the first write lands in storage, but its answer has not come back; another request refreshes and finds newer data
  stored = pendingPuts[before].body;
  etagNo++;
  await refresh();
  assert.equal(db.officeOverrides["dti-iloilo"], undefined, "the refresh replaced memory and with it the second edit");

  pendingPuts[before].resolve({ etag: etag() });
  // memory was replaced while this write was in flight, so it counts as a conflict and the etag is forgotten
  await assert.rejects(first, /try again/);
  await secondFailed;
  await refresh();
  assert.equal(lastIfNoneMatch, undefined, "the next refresh reloads storage instead of trusting a stale etag");
  assert.equal(pendingPuts.length, before + 1, "the second save did not write a copy without its edit");
});

test("a put that times out but landed counts as saved, and the next refresh knows the new etag", async () => {
  const before = pendingPuts.length;
  db.officeOverrides["lto-iloilo"] = { address: "Edit seven" };
  const saving = save();
  await tick();
  stored = pendingPuts[before].body; // the write reached storage, the answer never came back
  etagNo++;
  pendingPuts[before].reject(new Error("timed out"));
  await saving;
  assert.equal(db.officeOverrides["lto-iloilo"]?.address, "Edit seven", "the saved edit is kept");
  await refresh();
  assert.equal(lastIfNoneMatch, etag(), "the etag from the read-back was adopted");
});

test("a put that fails and cannot be confirmed is rolled back", async () => {
  const before = pendingPuts.length;
  db.officeOverrides["lto-iloilo"] = { address: "Edit eight" };
  const saving = assert.rejects(save(), /timed out/);
  await tick();
  getFails = true;
  pendingPuts[before].reject(new Error("timed out"));
  await saving;
  getFails = false;
  assert.equal(db.officeOverrides["lto-iloilo"]?.address, "Edit seven", "memory went back to the last saved copy");
});
