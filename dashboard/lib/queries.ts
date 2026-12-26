import 'server-only';
import { connection } from 'next/server';
import { avg, count, desc, eq, gte, sql } from 'drizzle-orm';
import { db } from './db';
import { toolCalls } from './schema';

const since = () => new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); 

export async function getSummary() {
  await connection();
  const [row] = await db
    .select({
      total: count(),
      errors: count(sql`case when ${toolCalls.ok} = false then 1 end`),
      avgMs: avg(toolCalls.durationMs),
      users: sql<number>`count(distinct ${toolCalls.user})`.mapWith(Number),
    })
    .from(toolCalls)
    .where(gte(toolCalls.createdAt, since()));
  return { ...row, avgMs: Math.round(Number(row.avgMs ?? 0)) };
}

export async function getCallsPerUser() {
  await connection();
  return db
    .select({ user: toolCalls.user, calls: count() })
    .from(toolCalls)
    .where(gte(toolCalls.createdAt, since()))
    .groupBy(toolCalls.user)
    .orderBy(desc(count()));
}

export async function getSlowestTools() {
  await connection();
  const rows = await db
    .select({
      server: toolCalls.server,
      tool: toolCalls.tool,
      calls: count(),
      avgMs: avg(toolCalls.durationMs),
    })
    .from(toolCalls)
    .where(gte(toolCalls.createdAt, since()))
    .groupBy(toolCalls.server, toolCalls.tool)
    .orderBy(desc(avg(toolCalls.durationMs)))
    .limit(5);
  return rows.map((r) => ({ ...r, avgMs: Math.round(Number(r.avgMs)) }));
}

export async function getRecentErrors() {
  await connection();
  return db
    .select()
    .from(toolCalls)
    .where(eq(toolCalls.ok, false))
    .orderBy(desc(toolCalls.id))
    .limit(10);
}