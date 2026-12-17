import { readFile } from 'node:fs/promises';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import * as readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process';

type ServerConfig = { command: string, args: string[] }

const config: Record<string, ServerConfig> = JSON.parse(await readFile('servers.json', 'utf8'));
const connections = new Map<string, Client>()


async function connectOne(name: string, cfg: ServerConfig) {
  const client = new Client({ name: 'mcp-gateway', version: '0.1.0' });
  await client.connect(new StdioClientTransport({ command: cfg.command, args: cfg.args }));
  connections.set(name, client);
}

const results = await Promise.allSettled(
  Object.entries(config).map(([name, cfg]) => connectOne(name, cfg)),
);
const names = Object.keys(config);
results.forEach((r, i) => {
  if (r.status === 'rejected') console.log(` ${names[i]} failed to connect`);
});
console.log(`Connected: ${[...connections.keys()].join(', ')}`);


function textOf(result: any): string {
  return result.content
    .filter((block: any) => block.type === 'text')
    .map((block: any) => block.text)
    .join('\n');
}

async function safeCall(client: Client, toolName: string, args: Record<string, unknown>) {
  try {
    const result = await client.callTool({ name: toolName, arguments: args });
    if (result.isError) console.log(' tool error:', textOf(result));
    else console.log( textOf(result));
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.log('💥 protocol error:', message);
  }
}

const rl = readline.createInterface({ input, output });
rl.setPrompt('> ');
rl.prompt();

for await (const raw of rl) {
  const line = raw.trim();

  if (!line) { rl.prompt(); continue; }
  if (line === 'quit' || line === 'q') break;

  // 🆕 list = your Step 4 loop
  if (line === 'list') {
    for (const [serverName, client] of connections) {
      const { tools } = await client.listTools();
      for (const tool of tools) console.log(`${serverName}__${tool.name}`);
    }
    rl.prompt();
    continue;
  }

  // split "name {json}", same as cli.ts
  const space = line.indexOf(' ');
  const fullName = space === -1 ? line : line.slice(0, space);
  const jsonText = space === -1 ? '{}' : line.slice(space + 1);

  let args;
  try {
    args = JSON.parse(jsonText);
  } catch {
    console.log(' not valid JSON');
    rl.prompt();
    continue;
  }

  const sep = fullName.indexOf('__');
  if (sep === -1) {
    console.log('use server__tool format, e.g. notes__list_notes');
    rl.prompt();
    continue;
  }
  const serverName = fullName.slice(0, sep);
  const toolName = fullName.slice(sep + 2);     

  // 🆕 find the right server
  const client = connections.get(serverName);
  if (!client) {
    console.log(`unknown server: ${serverName}`);
    rl.prompt();
    continue;
  }

  await safeCall(client, toolName, args);
  rl.prompt();
}

rl.close();
for (const client of connections.values()) await client.close();

