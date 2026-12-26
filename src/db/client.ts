import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
try { process.loadEnvFile(`${projectRoot}.env`); } catch {}

const url = process.env.DATABASE_URL;
export const sql = url ? postgres(url, { max: 5 }) : null;
export const db = sql ? drizzle(sql) : null;