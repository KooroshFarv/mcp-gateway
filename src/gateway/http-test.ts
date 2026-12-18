import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const client = new Client({ name: 'http-tester', version: '0.1.0' });
await client.connect(new StreamableHTTPClientTransport(new URL('http://localhost:3000/mcp')));

const { tools } = await client.listTools();
console.log(`${tools.length} tools over HTTP`);

const result: any = await client.callTool({ name: 'notes__add_note', arguments: { text: 'over http' } });
console.log(result.content[0].text);

await client.close();