import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { ApiError } from '../utils/errors.ts';

export interface IdempotencyRecord {
  status_code: number;
  response_body: unknown;
  replayed: boolean;
}

export class IdempotencyStore {
  db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  static hashPayload(payload: unknown): string {
    const serialized = JSON.stringify(payload ?? {});
    return crypto.createHash('sha256').update(serialized).digest('hex');
  }

  /**
   * Checks if an Idempotency-Key has already been processed within its TTL.
   * If found with the same payload hash, returns the stored response.
   * If found with a different payload hash, throws 409 Conflict.
   */
  check(key: string | undefined, endpointScope: string, payload: unknown): IdempotencyRecord | null {
    if (!key || !key.trim()) {
      return null;
    }
    const cleanKey = key.trim();
    const now = Date.now();

    // Purge expired entries
    const deleteExpired = this.db.prepare('DELETE FROM idempotency_keys WHERE expires_at <= ?');
    deleteExpired.run(now);

    const stmt = this.db.prepare(`
      SELECT request_hash, status_code, response_body
      FROM idempotency_keys
      WHERE idempotency_key = ? AND endpoint_scope = ? AND expires_at > ?
    `);
    const row = stmt.get(cleanKey, endpointScope, now) as
      | { request_hash: string; status_code: number; response_body: string }
      | undefined;

    if (!row) {
      return null;
    }

    const incomingHash = IdempotencyStore.hashPayload(payload);
    if (row.request_hash !== incomingHash) {
      throw ApiError.conflict(
        `La cabecera Idempotency-Key "${cleanKey}" ya fue utilizada con un cuerpo de petición distinto en esta operación.`
      );
    }

    return {
      status_code: row.status_code,
      response_body: JSON.parse(row.response_body),
      replayed: true,
    };
  }

  save(
    key: string | undefined,
    endpointScope: string,
    payload: unknown,
    statusCode: number,
    responseBody: unknown,
    ttlMs: number
  ): void {
    if (!key || !key.trim()) {
      return;
    }
    const cleanKey = key.trim();
    const now = Date.now();
    const expiresAt = now + ttlMs;
    const requestHash = IdempotencyStore.hashPayload(payload);

    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO idempotency_keys
        (idempotency_key, endpoint_scope, request_hash, status_code, response_body, created_at, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(cleanKey, endpointScope, requestHash, statusCode, JSON.stringify(responseBody), now, expiresAt);
  }
}

export const TTL_24_HOURS_MS = 24 * 60 * 60 * 1000;
export const TTL_1_HOUR_MS = 60 * 60 * 1000;
