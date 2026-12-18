import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { McpServer, fromJsonSchema, type JsonSchemaType } from '@modelcontextprotocol/server';

type ServerConfig = { command: string; args: string[]; env?: Record<string, string> };
type BackendTool = { server: string; tool: Awaited<ReturnType<Client['listTools']>>['tools'][number] };

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const connections = new Map<string, Client>();
const toolbox: BackendTool[] = [];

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

export function buildGateway() {
  const gateway = new McpServer({ name: 'mcp-gateway', version: '0.1.0' });

  for (const { server, tool } of toolbox) {
    gateway.registerTool(
      `${server}__${tool.name}`,
      {
        title: tool.title,
        description: `[${server}] ${tool.description ?? ''}`,
        inputSchema: fromJsonSchema(tool.inputSchema as JsonSchemaType),
      },
      async (args) => {
        const backend = connections.get(server)!;
        console.error(`[gateway] → ${server}.${tool.name}`, JSON.stringify(args));
        try {
          return await backend.callTool({ name: tool.name, arguments: args as Record<string, unknown> });
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e);
          return { content: [{ type: 'text', text: `Backend "${server}" failed: ${message}` }], isError: true };
        }
      },
    );
  }

  return gateway;
}

export async function stopBackends() {
  await Promise.allSettled([...connections.values()].map((c) => c.close()));
}