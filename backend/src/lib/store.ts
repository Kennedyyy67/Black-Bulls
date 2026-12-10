/**
 * Persistence for accounts, saved checklists and admin edits.
 *
 * - Local / single process: a JSON file (backend/data/db.json), kept in memory.
 * - Vercel (BLOB_READ_WRITE_TOKEN set): one private Vercel Blob. Every API request
 *   re-reads it (a cheap 304 when unchanged) so all serverless instances agree, and
 *   writes use the blob's ETag so concurrent updates are detected, not lost.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import type { Office } from "../data/types.js";

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: "resident" | "admin";
  createdAt: string;
}

export interface ChecklistItem {
  serviceId: string;
  /** requirement labels the resident has ticked off */
  checked: string[];
  /** for barangay services: which hall the resident picked */
  barangayId?: string | null;
  addedAt: string;
}

export interface AuditEntry {
  at: string;
  by: string;
  action: string;
  target: string;
}

export interface DB {
  secret: string;
  users: User[];
  checklists: Record<string, ChecklistItem[]>;
  officeOverrides: Record<string, Partial<Office>>;
  serviceVerifications: Record<string, { date: string; by: string }>;
  audit: AuditEntry[];
}

/** thrown when another instance saved first; the request is retried once */
export class ConflictError extends Error {
  constructor() {
    super("GovPath data changed while saving. Please try again.");
  }
}

// The Blob client retries failed calls 10 times with growing waits, which can outlast a 30 second function.
// Two retries plus the per-call time limits below make an outage fail within seconds.
process.env.VERCEL_BLOB_RETRIES ??= "2";
const READ_LIMIT_MS = 5_000;
const WRITE_LIMIT_MS = 10_000;

const here = dirname(fileURLToPath(import.meta.url));
const USE_BLOB = !!process.env.BLOB_READ_WRITE_TOKEN;
const BLOB_PATH = process.env.GOVPATH_BLOB_PATH ?? "govpath/db.json";
const DATA_DIR =
  process.env.GOVPATH_DATA_DIR ?? (process.env.VERCEL ? "/tmp/govpath" : join(here, "../../data"));
const FILE = join(DATA_DIR, "db.json");

export const storageMode: "blob" | "file" = USE_BLOB ? "blob" : "file";

function empty(): DB {
  return {
    secret: randomBytes(32).toString("hex"),
    users: [],
    checklists: {},
    officeOverrides: {},
    serviceVerifications: {},
    audit: [],
  };
}

/** the live database object — always mutated in place so imports stay valid */
export const db: DB = empty();
let etag: string | null = null;

function replace(data: Partial<DB>): void {
  const next = { ...empty(), ...data };
  Object.assign(db, next);
}

/** the last copy known to be in storage (loaded or saved); a failed save puts this back so reads never show unsaved edits */
let committed = JSON.stringify(db);

function loadFile(): void {
  if (!existsSync(FILE)) return;
  try {
    const text = readFileSync(FILE, "utf8");
    replace(JSON.parse(text));
    committed = JSON.stringify(db);
  } catch {
    console.warn(`[store] ${FILE} is unreadable — starting fresh (the old file is left untouched).`);
  }
}

if (!USE_BLOB) {
  loadFile();
  if (process.env.VERCEL) {
    console.warn("[store] BLOB_READ_WRITE_TOKEN is not set — data lives in /tmp and resets on cold starts.");
  }
}

/** pull the latest copy (blob mode); a no-op for the local file */
export async function refresh(): Promise<void> {
  if (!USE_BLOB) return;
  const res = await get(BLOB_PATH, {
    access: "private",
    useCache: false,
    abortSignal: AbortSignal.timeout(READ_LIMIT_MS),
    ...(etag ? { ifNoneMatch: etag } : {}),
  });
  if (!res) return; // not created yet — first save will create it
  if (res.statusCode === 304) return;
  const text = await new Response(res.stream).text();
  replace(JSON.parse(text));
  replacements++;
  committed = JSON.stringify(db);
  etag = res.blob.etag;
}

/** saves run one after another: a save that starts while another is in flight would otherwise write that save's edits even if it then fails */
let queue: Promise<unknown> = Promise.resolve();

/**
 * Counts the times memory was replaced wholesale (a rollback, or a refresh that found newer data). A save queued before
 * one lost its own edit in it, so it must fail rather than write the replaced copy and report success.
 */
let replacements = 0;

/** write the database; if that fails, undo the in-memory edits so the failed change is not served to later reads */
export function save(): Promise<void> {
  const queuedAt = replacements;
  const run = queue.then(async () => {
    if (replacements !== queuedAt) throw new ConflictError();
    const body = JSON.stringify(db, null, 2);
    const startedAt = replacements;
    try {
      await write(body);
    } catch (err) {
      replace(JSON.parse(committed));
      replacements++;
      throw err;
    }
    // A refresh replaced memory while the write was in flight. The put only lands on the copy we held (ifMatch), and that
    // refresh saw a new etag, so it read this write or a later one built on it: the edit is saved, not a conflict.
    // Memory and `committed` already hold what the refresh read, so leave them. If storage has moved past this write,
    // the etag from our put is stale and the next save gets a 412, which retries safely.
    if (replacements !== startedAt) return;
    committed = JSON.stringify(JSON.parse(body));
  });
  queue = run.catch(() => {});
  return run;
}

/** after a write failed without a clear answer: is our copy in storage anyway? If the read-back also fails, treat it as not saved. */
async function landed(body: string): Promise<boolean> {
  try {
    const res = await get(BLOB_PATH, { access: "private", useCache: false, abortSignal: AbortSignal.timeout(READ_LIMIT_MS) });
    if (!res || res.statusCode === 304) return false;
    if ((await new Response(res.stream).text()) !== body) return false;
    etag = res.blob.etag;
    return true;
  } catch {
    return false;
  }
}

async function write(body: string): Promise<void> {
  if (USE_BLOB) {
    try {
      const res = await put(BLOB_PATH, body, {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: 60,
        abortSignal: AbortSignal.timeout(WRITE_LIMIT_MS),
        ...(etag ? { ifMatch: etag } : {}),
      });
      etag = res.etag;
    } catch (err) {
      if (err instanceof BlobPreconditionFailedError) throw new ConflictError();
      if (await landed(body)) return; // the answer was lost (e.g. a timeout) but the write went through
      throw err;
    }
    return;
  }
  mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  writeFileSync(tmp, body);
  renameSync(tmp, FILE);
}

/** changes to office and service data, the entries the admin Activity tab is for */
const ADMIN_ACTIONS = new Set(["office.update", "service.verify"]);
export const isAdminAction = (e: AuditEntry): boolean => ADMIN_ACTIONS.has(e.action);

/** newest first; at most 200 admin changes and 200 other events, so a wave of sign-ups can't push admin changes out */
export function audit(by: string, action: string, target: string): void {
  db.audit.unshift({ at: new Date().toISOString(), by, action, target });
  let admin = 0;
  let other = 0;
  db.audit = db.audit.filter((e) => (isAdminAction(e) ? ++admin : ++other) <= 200);
}

/** signing key for session cookies: env override in production, else persisted with the data */
export function sessionSecret(): string {
  return process.env.GOVPATH_SESSION_SECRET || db.secret;
}
