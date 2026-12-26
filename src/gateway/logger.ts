import { db, sql } from '../db/client.js';
import { toolCalls } from '../db/schema.js';

const SECRET_KEYS = /pass|secret|token|api.?key|auth|credential/i;
const MAX_TEXT = 500;

export function redact(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.length > MAX_TEXT ? value.slice(0, MAX_TEXT) + `…[+${value.length - MAX_TEXT} chars]` : value;
  }
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      clean[k] = SECRET_KEYS.test(k) ? '[REDACTED]' : redact(v);
    }
    return clean;
  }
  return value;
}

type CallLog = { user: string; server: string; tool: string; args: unknown; ok: boolean; error?: string; durationMs: number };

export function logCall(entry: CallLog) {
  if (!db) return;
  db.insert(toolCalls)
    .values({ ...entry, args: redact(entry.args) })
    .catch((err) => console.error('[gateway] log failed:', err instanceof Error ? err.message : err));
}

if (!db) console.error('[gateway] DATABASE_URL not set: call logging is OFF');

export async function closeLogger() {
  await sql?.end({ timeout: 5 });
}