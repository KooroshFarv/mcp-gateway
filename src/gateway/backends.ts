import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { isAllowed } from './auth.js';
import { type McpRequestContext, McpServer, fromJsonSchema, type JsonSchemaType } from '@modelcontextprotocol/server';
import { logCall } from './logger.js';

type ServerConfig = { command: string; args: string[]; env?: Record<string, string> };
type BackendTool = { server: string; tool: Awaited<ReturnType<Client['listTools']>>['tools'][number] };

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const connections = new Map<string, Client>();
const toolbox: BackendTool[] = [];


export function buildGateway(ctx: McpRequestContext) {
    const user = ctx.authInfo?.clientId ?? 'local'
    const gateway = new McpServer({name: 'mcp-gateway', version: '0.1.0'})

    for(const {server, tool} of toolbox) {
        const name = `${server}__${tool.name}`
        if (!isAllowed(user, name)) continue

        gateway.registerTool(
            name,
            {
                description: `[${server}] ${tool.description ?? ''}`,
                inputSchema: fromJsonSchema(tool.inputSchema as JsonSchemaType),
            },
                async (args) => {
                console.error(`[gateway] ${user} → ${server}.${tool.name}`, JSON.stringify(args));
                const start = performance.now();
                try {
                    const result = await connections.get(server)!.callTool({ name: tool.name, arguments: args as Record<string, unknown> });
                    logCall({
                    user, server, tool: tool.name, args,
                    ok: !result.isError,
                    error: result.isError ? textOf(result) : undefined,
                    durationMs: Math.round(performance.now() - start),
                    });
                    return result;
                } catch (err) {
                    const message = err instanceof Error ? err.message : String(err);
                    logCall({ user, server, tool: tool.name, args, ok: false, error: message, durationMs: Math.round(performance.now() - start) });
                    return { isError: true, content: [{ type: 'text', text: `Backend "${server}" failed: ${message}` }] };
                }
                },

        )
    }
    return gateway
}
async function connectOne(name: string, cfg: ServerConfig) {
  const client = new Client({ name: 'mcp-gateway', version: '0.1.0' });
  await client.connect(new StdioClientTransport({
    command: cfg.command === 'node' ? process.execPath : cfg.command,
    args: cfg.args,
    env: cfg.env,
    cwd: projectRoot,
  }));
  connections.set(name, client);
}

export async function startBackends() {
  const config: Record<string, ServerConfig> = JSON.parse(
    await readFile(`${projectRoot}servers.json`, 'utf8'),
  );
  const results = await Promise.allSettled(
    Object.entries(config).map(([name, cfg]) => connectOne(name, cfg)),
  );
  const names = Object.keys(config);
  results.forEach((r, i) => {
    if (r.status === 'rejected') console.error(`[gateway] ${names[i]} failed to connect`);
  });

  for (const [server, client] of connections) {
    const { tools } = await client.listTools();
    for (const tool of tools) toolbox.push({ server, tool });
  }
  console.error(`[gateway] ${toolbox.length} tools from: ${[...connections.keys()].join(', ')}`);
}

function textOf(result: { content?: unknown }) {
  const first = Array.isArray(result.content) ? result.content[0] : undefined;
  return first?.type === 'text' ? String(first.text) : 'unknown error';
}


export async function stopBackends() {
  await Promise.allSettled([...connections.values()].map((c) => c.close()));
}
