
import { pgTable, serial, text, jsonb, boolean, integer, timestamp } from 'drizzle-orm/pg-core';

export const toolCalls = pgTable('tool_calls', {
  id: serial('id').primaryKey(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  user: text('user').notNull(),
  server: text('server').notNull(),
  tool: text('tool').notNull(),
  args: jsonb('args'),
  ok: boolean('ok').notNull(),
  error: text('error'),
  durationMs: integer('duration_ms').notNull(),
});