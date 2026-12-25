import { BlobNotFoundError, get, put } from "@vercel/blob";
import fs from "node:fs";
import path from "node:path";
import { COLLECTION_NAMES } from "@/lib/types";

const BLOB_PATH = "dayform/collections.json";

type Collections = Record<string, unknown[]>;
type Item = { id: string };

let sqlite: import("better-sqlite3").Database | null = null;

function empty(): Collections {
  const out: Collections = {};
  for (const name of COLLECTION_NAMES) out[name] = [];
  return out;
}

function useBlob() {
  if (process.env.BLOB_READ_WRITE_TOKEN) return true;
  if (process.env.VERCEL) throw new Error("BLOB_READ_WRITE_TOKEN is not set");
  return false;
}

async function sqliteDb() {
  if (sqlite) return sqlite;
  const { default: Database } = await import("better-sqlite3");
  const dir = process.env.DAYFORM_DATA_DIR || path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  sqlite = new Database(path.join(dir, "dayform.db"));
  sqlite.pragma("journal_mode = WAL");
  sqlite.exec(`CREATE TABLE IF NOT EXISTS docs (
    collection TEXT NOT NULL,
    id TEXT NOT NULL,
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (collection, id)
  )`);
  return sqlite;
}

async function readBlob(): Promise<Collections> {
  try {
    const result = await get(BLOB_PATH, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200) return empty();
    const text = await new Response(result.stream).text();
    if (!text) return empty();
    const parsed = JSON.parse(text) as Collections;
    const out = empty();
    for (const name of COLLECTION_NAMES) {
      if (Array.isArray(parsed[name])) out[name] = parsed[name];
    }
    return out;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return empty();
    throw error;
  }
}

async function writeBlob(collections: Collections) {
  await put(BLOB_PATH, JSON.stringify(collections), {
    access: "private",
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}

function applyTo(collections: Collections, ops: Op[]) {
  for (const op of ops) {
    const list = (Array.isArray(collections[op.col]) ? collections[op.col] : []) as Item[];
    const map = new Map(list.map((item) => [item.id, item]));
    for (const item of op.put ?? []) {
      if (item && typeof item === "object" && typeof item.id === "string") map.set(item.id, item as Item);
    }
    for (const id of op.del ?? []) map.delete(id);
    collections[op.col] = [...map.values()];
  }
}

export const allowed = new Set<string>(COLLECTION_NAMES);

export async function readAll() {
  if (useBlob()) return readBlob();
  const db = await sqliteDb();
  const rows = db.prepare("SELECT collection, data FROM docs").all() as { collection: string; data: string }[];
  const out = empty();
  for (const row of rows) out[row.collection]?.push(JSON.parse(row.data));
  return out;
}

export interface Op {
  col: string;
  put?: Record<string, unknown>[];
  del?: string[];
}

export async function applyOps(ops: Op[]) {
  if (useBlob()) {
    const collections = await readBlob();
    applyTo(collections, ops);
    await writeBlob(collections);
    return;
  }
  const db = await sqliteDb();
  const up = db.prepare(
    "INSERT INTO docs (collection,id,data,updated_at) VALUES (?,?,?,datetime('now')) ON CONFLICT(collection,id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at",
  );
  const rm = db.prepare("DELETE FROM docs WHERE collection=? AND id=?");
  db.transaction(() => {
    for (const op of ops) {
      for (const item of op.put ?? []) up.run(op.col, String(item.id), JSON.stringify(item));
      for (const id of op.del ?? []) rm.run(op.col, id);
    }
  })();
}

export async function resetAll() {
  if (useBlob()) {
    await writeBlob(empty());
    return;
  }
  const db = await sqliteDb();
  db.prepare("DELETE FROM docs").run();
}
