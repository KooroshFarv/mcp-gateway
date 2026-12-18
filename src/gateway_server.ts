// import { fileURLToPath} from 'node:url'
// import { readFile } from 'node:fs/promises';
// import { Client } from '@modelcontextprotocol/client';
// import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
// import { McpServer, fromJsonSchema, type JsonSchemaType } from '@modelcontextprotocol/server';
// import { serveStdio } from '@modelcontextprotocol/server/stdio';



// type ServerConfig = { command: string; args: string[]; env?: Record<string, string> };
// const projectRoot = fileURLToPath(new URL('..', import.meta.url))

// const config: Record<string, ServerConfig> = JSON.parse( await readFile(`${projectRoot}servers.json`, 'utf8'))

// const connections = new Map<string, Client>()

// async function connectOne(name:string, cfg: ServerConfig) {
//     const client = new Client({name: 'mcp-gateway', version: '0.1.0'})
//     await client.connect(new StdioClientTransport({
//         command: cfg.command === 'node' ? process.execPath : cfg.command,
//         args: cfg.args,
//         env: cfg.env,
//         cwd: projectRoot,
//     }))
//     connections.set(name, client)
// }


// const result = await Promise.allSettled(
//     Object.entries(config).map(( [name, cfg]) => connectOne(name, cfg)),
// )
// const names = Object.keys(config)
// result.forEach((r,i) => {
//     if (r.status === 'rejected') console.error(`[gateway] ${names[i]} failed to connect`)
// })


// // collecting every backend tool 
// type BackendTool = { server: string; tool: Awaited<ReturnType<Client['listTools']>>['tools'][number]}
// const toolbox: BackendTool[] = []

// for (const [server, client] of connections) {
//     const { tools } = await client.listTools()
//     for ( const tool of tools) toolbox.push({server, tool})
// }
// console.error(`[gateway] ${toolbox.length} tools from: ${[...connections.keys()].join(', ')}`);


// serveStdio(() => {
//   const gateway = new McpServer({ name: 'mcp-gateway', version: '0.1.0' });

//   for (const { server, tool } of toolbox) {
//     gateway.registerTool(
//       `${server}__${tool.name}`,                          
//       {
//         title: tool.title,
//         description: `[${server}] ${tool.description ?? ''}`,
//         inputSchema: fromJsonSchema(tool.inputSchema as JsonSchemaType),
//       },
//       async (args) => {                                  
//         const backend = connections.get(server)!;
//         console.error(`[gateway] → ${server}.${tool.name}`, JSON.stringify(args));
//         try {
//           return await backend.callTool({ name: tool.name, arguments: args as Record<string, unknown> });
//         } catch (e) {
//           const message = e instanceof Error ? e.message : String(e);
//           return { content: [{ type: 'text', text: `Backend "${server}" failed: ${message}` }], isError: true };
//         }
//       },
//     );
//   }

//   return gateway;
// });


// async function shutdown() {
//   console.error('[gateway] shutting down');
//   await Promise.allSettled([...connections.values()].map((c) => c.close()));
//   process.exit(0);
// }
// process.stdin.on('end', shutdown);
// process.on('SIGINT', shutdown);
// process.on('SIGTERM', shutdown);