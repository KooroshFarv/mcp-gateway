import { defineConfig } from 'drizzle-kit';
process.loadEnvFile('.env');

export default defineConfig({
  schema: './src/db/schema.ts',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL! },
});