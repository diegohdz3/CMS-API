import crypto from 'node:crypto';

let lastTimestamp = -1;
let sequenceCounter = 0;

/**
 * Generates an RFC 9562 standard 36-character UUIDv7 string.
 * Format: xxxxxxxx-xxxx-7xxx-yxxx-xxxxxxxxxxxx (where y is 8, 9, a, or b).
 * Monotonically increasing within the same millisecond.
 */
export function generateUUIDv7(nowMs: number = Date.now()): string {
  const timestamp = BigInt(Math.floor(nowMs));
  if (nowMs === lastTimestamp) {
    sequenceCounter = (sequenceCounter + 1) & 0x0fff;
  } else {
    lastTimestamp = nowMs;
    sequenceCounter = crypto.randomInt(0, 0x1000);
  }

  const bytes = crypto.randomBytes(16);

  // 48-bit big-endian unix_ts_ms (bytes 0..5)
  bytes[0] = Number((timestamp >> 40n) & 0xffn);
  bytes[1] = Number((timestamp >> 32n) & 0xffn);
  bytes[2] = Number((timestamp >> 24n) & 0xffn);
  bytes[3] = Number((timestamp >> 16n) & 0xffn);
  bytes[4] = Number((timestamp >> 8n) & 0xffn);
  bytes[5] = Number(timestamp & 0xffn);

  // ver (4 bits = 0b0111 = 7) + 12-bit monotonic rand_a / sequence (bytes 6..7)
  bytes[6] = 0x70 | ((sequenceCounter >> 8) & 0x0f);
  bytes[7] = sequenceCounter & 0xff;

  // var (2 bits = 0b10) + 62-bit rand_b (bytes 8..15)
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

const UUIDV7_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const UUID_ANY_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUUIDv7(value: unknown): value is string {
  return typeof value === 'string' && UUIDV7_REGEX.test(value);
}

export function isValidUUID(value: unknown): value is string {
  return typeof value === 'string' && UUID_ANY_REGEX.test(value);
}
