import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let dbInstance: DatabaseSync | null = null;

export function createDatabase(dbFilePath: string): DatabaseSync {
  if (dbFilePath !== ':memory:') {
    const dir = path.dirname(dbFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbFilePath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = OFF;'); // Documents can decouple from deleted templates via frozen_template (Invariant 4)

  db.exec(`
    CREATE TABLE IF NOT EXISTS templates (
      template_id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      target_type TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      allow_published_edit INTEGER NOT NULL DEFAULT 0,
      metadata_contract TEXT NOT NULL,
      layout_structure TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS documents (
      document_id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      content_type TEXT NOT NULL,
      status TEXT NOT NULL,
      template_id TEXT NOT NULL,
      frozen_template TEXT,
      metadata_values TEXT,
      canvas_blocks TEXT NOT NULL,
      latest_review TEXT,
      updated_at TEXT NOT NULL,
      published_at TEXT
    );

    CREATE TABLE IF NOT EXISTS idempotency_keys (
      idempotency_key TEXT NOT NULL,
      endpoint_scope TEXT NOT NULL,
      request_hash TEXT NOT NULL,
      status_code INTEGER NOT NULL,
      response_body TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      PRIMARY KEY (idempotency_key, endpoint_scope)
    );

    CREATE TABLE IF NOT EXISTS pipeline_jobs (
      job_id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL,
      slug TEXT NOT NULL,
      trigger_reason TEXT NOT NULL,
      status TEXT NOT NULL,
      snapshot_path TEXT,
      triggered_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      event_id TEXT PRIMARY KEY,
      site_slug TEXT NOT NULL,
      document_id TEXT,
      doc_slug TEXT,
      page_path TEXT NOT NULL,
      visitor_hash TEXT NOT NULL,
      dwell_sec INTEGER NOT NULL DEFAULT 0,
      is_bot INTEGER NOT NULL DEFAULT 0,
      referrer TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_doc ON analytics_events (document_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_analytics_site ON analytics_events (site_slug, created_at);
  `);

  return db;
}

export function getDatabase(customPath?: string): DatabaseSync {
  if (!dbInstance) {
    const defaultPath =
      customPath ||
      process.env.CMS_DB_PATH ||
      path.resolve(import.meta.dirname, '../../data/cms-core.sqlite');
    dbInstance = createDatabase(defaultPath);
  }
  return dbInstance;
}

export function setDatabase(db: DatabaseSync): void {
  dbInstance = db;
}

/**
 * Executes a callback inside an ACID SQLite transaction.
 */
export function runInTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE TRANSACTION;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // Ignore rollback error if transaction already closed
    }
    throw err;
  }
}
