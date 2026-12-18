import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { startBackends, buildGateway, stopBackends } from './backends.js';

await startBackends();
serveStdio(buildGateway);

async function shutdown() {
  console.error('[gateway] shutting down');
  await stopBackends();
  process.exit(0);
}
process.stdin.on('end', shutdown);
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);