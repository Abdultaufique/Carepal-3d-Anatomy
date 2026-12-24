import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type Database from 'better-sqlite3';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_PATH = path.resolve(__dirname, '../../data/carepal.sqlite');
const MIGRATIONS_DIR = fs.existsSync(path.resolve(__dirname, 'migrations'))
  ? path.resolve(__dirname, 'migrations')
  : path.resolve(process.cwd(), 'server/database/migrations');

export function resolveDbPath(customPath?: string): string {
  if (customPath) return path.resolve(customPath);
  if (process.env.CAREPAL_DB_PATH) return path.resolve(process.env.CAREPAL_DB_PATH);
  if (process.env.DATABASE_URL) {
    const dbUrl = process.env.DATABASE_URL.trim();
    if (dbUrl.startsWith('file:')) {
      return path.resolve(dbUrl.slice(5));
    }
    if (!dbUrl.includes('://')) {
      return path.resolve(dbUrl);
    }
  }
  if (process.env.VERCEL) return '/tmp/carepal.sqlite';
  return path.resolve(DEFAULT_DB_PATH);
}

function openSqliteWithFallback(dbPath: string): Database.Database {
  if (!process.env.VERCEL) {
    try {
      const BetterSqlite3 = require('better-sqlite3') as typeof Database;
      return new BetterSqlite3(dbPath);
    } catch {
      // Fall back to built-in node:sqlite (Node 22.5+ / 26.x)
    }
  }

  const { DatabaseSync } = require('node:sqlite') as {
    DatabaseSync: new (path: string) => {
      exec: (sql: string) => void;
      prepare: (sql: string) => unknown;
      close: () => void;
    };
  };
  const nativeDb = new DatabaseSync(dbPath) as unknown as Record<string, unknown>;
  nativeDb.name = dbPath;
  nativeDb.pragma = (pragmaSql: string) => {
    (nativeDb.exec as (s: string) => void)(`PRAGMA ${pragmaSql};`);
  };
  nativeDb.transaction = <T extends (...args: unknown[]) => unknown>(fn: T) => {
    return (...args: unknown[]) => {
      (nativeDb.exec as (s: string) => void)('BEGIN');
      try {
        const result = fn(...args);
        (nativeDb.exec as (s: string) => void)('COMMIT');
        return result;
      } catch (err) {
        try {
          (nativeDb.exec as (s: string) => void)('ROLLBACK');
        } catch {
          // ignore rollback error
        }
        throw err;
      }
    };
  };
  return nativeDb as unknown as Database.Database;
}

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const appliedStmt = db.prepare('SELECT 1 FROM schema_migrations WHERE id = ?');
  const insertStmt = db.prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)');

  const pendingFiles = files.filter((file) => !appliedStmt.get(file));
  if (pendingFiles.length > 0 && db.name && db.name !== ':memory:' && fs.existsSync(db.name)) {
    const stat = fs.statSync(db.name);
    if (stat.size > 0) {
      const backupDir = path.join(path.dirname(db.name), 'backups');
      fs.mkdirSync(backupDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupPath = path.join(backupDir, `${path.basename(db.name)}.pre-migration-${stamp}.bak`);
      try {
        fs.copyFileSync(db.name, backupPath);
      } catch {
        // Non-fatal if DB file is locked on first init
      }
    }
  }

  for (const file of pendingFiles) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    const apply = db.transaction(() => {
      db.exec(sql);
      insertStmt.run(file, new Date().toISOString());
    });
    apply();
  }
}

export function createDatabaseConnection(customPath?: string): Database.Database {
  const dbPath = resolveDbPath(customPath);
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = openSqliteWithFallback(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  runMigrations(db);
  return db;
}
