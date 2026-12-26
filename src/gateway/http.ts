import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { startBackends, buildGateway, stopBackends } from './backends.js';
import { loadPolicy, authenticate } from './auth.js';
import { closeLogger } from './logger.js';

await loadPolicy();
await startBackends();


const mcp = createMcpHandler(buildGateway)
const app = new Hono()

app.get('/health', (c) => c.json({ok: true}))
app.all('/mcp', async (c) => {
  const header = c.req.header('Authorization') ?? '';
  const key = header.startsWith('Bearer ') ? header.slice(7) : '';
  const user = key ? authenticate(key) : null;

  if (!user) return c.json({ error: 'Missing or invalid API key' }, 401);   

  return mcp.fetch(c.req.raw, { authInfo: { token: key, clientId: user, scopes: [] } });
});
const port = Number(process.env.PORT ?? 3000)
const server = serve(
    {fetch: app.fetch, port, hostname: '127.0.0.1'},
    () => console.error(`[gateway] listening on http://localhost:${port}/mcp`),
 
)

async function shutdown() {
  console.error('[gateway] shutting down');
  server.close();
  await mcp.close();
  await stopBackends();
  await closeLogger();
  await stopBackends();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

