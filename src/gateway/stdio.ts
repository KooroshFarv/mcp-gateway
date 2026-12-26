import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { startBackends, buildGateway, stopBackends } from './backends.js';
import { closeLogger } from './logger.js';

await startBackends();
serveStdio(buildGateway);

async function shutdown() {
  console.error('[gateway] shutting down');
  await stopBackends();
  await closeLogger()
  process.exit(0);
}
process.stdin.on('end', shutdown);
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);