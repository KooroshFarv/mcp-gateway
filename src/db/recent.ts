import { desc } from 'drizzle-orm';
import { db, sql } from './client.js';
import { toolCalls } from './schema.js';

if (!db) throw new Error('DATABASE_URL is not set');

const rows = await db.select().from(toolCalls).orderBy(desc(toolCalls.id)).limit(10);

console.table(rows.map((r) => ({
  when: r.createdAt.toLocaleTimeString(),
  user: r.user,
  call: `${r.server}.${r.tool}`,
  ok: r.ok ? '✅' : '❌',
  ms: r.durationMs,
  args: JSON.stringify(r.args).slice(0, 40),
  error: r.error?.slice(0, 40) ?? '',
})));

await sql!.end();