/**
 * Blob mode, two saves in flight at once. Save A fails and puts memory back. Save B was started while A was in flight,
 * so its edit went with the rollback: it must fail too, and must not write a body that still holds A's failed edit.
 * Saves also wait for each other, so when A succeeds B writes after it.
 * A queued save also fails if a refresh replaced memory while it waited, because that wiped its edit too. A save whose write
 * landed while a refresh read it back succeeds: its edit is in storage, and failing it would make the request run twice.
 * When a put fails without an answer (timeout), storage is read back: if it holds our copy the save succeeded, otherwise
 * (or if the read-back fails too) it is rolled back.
 * Another instance saving first makes our put fail with a 412; that save is a conflict, rolled back without a read-back.
 * @vercel/blob is replaced by an in-memory fake. Its put() calls stay pending until the test settles them, except in the
 * 412 test, where honourIfMatch makes put() answer at once and refuse a stale ifMatch the way the real service does.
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
let honourIfMatch = false;
let lastIfMatch: string | undefined;
let getCalls = 0;

mock.module("@vercel/blob", {
  namedExports: {
    BlobPreconditionFailedError,
    put: (_path: string, body: string, opts: { ifMatch?: string }) => {
      lastIfMatch = opts.ifMatch;
      if (honourIfMatch) {
        if (opts.ifMatch && opts.ifMatch !== etag()) return Promise.reject(new BlobPreconditionFailedError());
        stored = body;
        etagNo++;
        return Promise.resolve({ etag: etag() });
      }
      return new Promise((resolve, reject) => pendingPuts.push({ body, resolve, reject }));
    },
    get: async (_path: string, opts: { ifNoneMatch?: string }) => {
      getCalls++;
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
  // the refresh read this save's own write, so the save succeeded; reporting a conflict would make its request run again
  await first;
  assert.equal(db.officeOverrides["lto-iloilo"]?.address, "Edit five");
  await secondFailed;
  assert.equal(pendingPuts.length, before + 1, "the second save did not write a copy without its edit");
  // the next save is still conditional: never an unconditional overwrite of storage
  db.officeOverrides["psa-iloilo"] = { address: "Edit seven" };
  const third = save();
  await tick();
  assert.equal(lastIfMatch, etag(), "the next put carries the etag of the copy in storage");
  settleOk(pendingPuts[before + 1]);
  await third;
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

test("a save that lost the race to another instance gets a 412, fails as a conflict and is rolled back", async () => {
  await refresh();
  honourIfMatch = true;
  try {
    // another instance saves first, so the etag we hold is stale
    stored = JSON.stringify({ officeOverrides: { "dti-iloilo": { address: "Other instance" } } });
    etagNo++;
    const newer = etag();

    db.officeOverrides["bpld-iloilo"] = { address: "Edit nine" };
    const reads = getCalls;
    await assert.rejects(save(), /try again/);
    assert.notEqual(lastIfMatch, newer, "the put carried the stale etag we held, which is why it was refused");
    assert.equal(getCalls, reads, "a refused write is a conflict, not an ambiguous failure: no read-back");
    assert.equal(db.officeOverrides["bpld-iloilo"], undefined, "the failed edit was rolled back");
    assert.match(stored, /Other instance/, "the other instance's copy is untouched");

    // the retry reloads storage, then writes with the new etag and succeeds
    await refresh();
    assert.equal(db.officeOverrides["dti-iloilo"]?.address, "Other instance");
    db.officeOverrides["bpld-iloilo"] = { address: "Edit nine" };
    await save();
    assert.equal(lastIfMatch, newer, "the retry sent the etag it had just loaded");
    assert.match(stored, /Edit nine/);
    assert.match(stored, /Other instance/, "the retry kept the other instance's edit");
  } finally {
    honourIfMatch = false;
  }
});
