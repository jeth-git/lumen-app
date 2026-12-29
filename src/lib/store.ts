import fs from 'node:fs';
import path from 'node:path';
import type { DB } from './types';
import { seedDatabase } from './seed';

function dataDir(): string {
  return process.env.LUMEN_DATA_DIR || path.join(process.cwd(), 'data');
}

function dbFile(): string {
  return path.join(dataDir(), 'db.json');
}

/**
 * The store is intentionally simple: a single JSON document that is read fresh on
 * every request so every route handler and server component sees the same state.
 * Swap these four functions for a Supabase/Postgres client to go multi-instance.
 */
export function readDb(): DB {
  const file = dbFile();
  let raw: string | null = null;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    raw = null;
  }
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as DB;
      if (parsed && Array.isArray(parsed.users) && parsed.meta) return parsed;
    } catch {
      // corrupt file: fall through and re-seed
    }
  }
  const seeded = seedDatabase();
  writeDb(seeded);
  return seeded;
}

export function writeDb(db: DB): void {
  const dir = dataDir();
  fs.mkdirSync(dir, { recursive: true });
  const file = dbFile();
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

export function updateDb<T>(fn: (db: DB) => T): T {
  const db = readDb();
  const result = fn(db);
  writeDb(db);
  return result;
}

export function resetDb(): DB {
  const seeded = seedDatabase();
  writeDb(seeded);
  return seeded;
}
