import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { COLLECTION_NAMES } from "@/lib/types";

let db: Database.Database | null = null;

export function getDb() {
  if (db) return db;
  const dir = process.env.DAYFORM_DATA_DIR || path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  db = new Database(path.join(dir, "dayform.db"));
  db.pragma("journal_mode = WAL");
  db.exec(`CREATE TABLE IF NOT EXISTS docs (
    collection TEXT NOT NULL,
    id TEXT NOT NULL,
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (collection, id)
  )`);
  return db;
}

export const allowed = new Set<string>(COLLECTION_NAMES);

export function readAll() {
  const rows = getDb().prepare("SELECT collection, data FROM docs").all() as { collection: string; data: string }[];
  const out: Record<string, unknown[]> = {};
  for (const n of COLLECTION_NAMES) out[n] = [];
  for (const r of rows) out[r.collection]?.push(JSON.parse(r.data));
  return out;
}

export interface Op {
  col: string;
  put?: Record<string, unknown>[];
  del?: string[];
}

export function applyOps(ops: Op[]) {
  const d = getDb();
  const up = d.prepare(
    "INSERT INTO docs (collection,id,data,updated_at) VALUES (?,?,?,datetime('now')) ON CONFLICT(collection,id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at",
  );
  const rm = d.prepare("DELETE FROM docs WHERE collection=? AND id=?");
  d.transaction(() => {
    for (const op of ops) {
      for (const item of op.put ?? []) up.run(op.col, String(item.id), JSON.stringify(item));
      for (const id of op.del ?? []) rm.run(op.col, id);
    }
  })();
}

export function resetAll() {
  getDb().prepare("DELETE FROM docs").run();
}
