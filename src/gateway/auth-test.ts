import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

async function tryAs(label: string, key?: string) {
  const client = new Client({ name: label, version: '0.1.0' });
  const headers: Record<string, string> = key ? { Authorization: `Bearer ${key}` } : {};
  try {
    await client.connect(new StreamableHTTPClientTransport(
      new URL('http://localhost:3000/mcp'),
      { requestInit: { headers } },
    ));
    const { tools } = await client.listTools();
    console.log(`${label}: ${tools.length} tools`);

    try {
      const r: any = await client.callTool({ name: 'notes__add_note', arguments: { text: 'hi' } });
      console.log(`${label} add_note:`, r.content[0].text);
    } catch (e) {
      console.log(`${label} add_note refused:`, e instanceof Error ? e.message : e);
    }
    await client.close();
  } catch (e) {
    console.log(`${label}: rejected →`, e instanceof Error ? e.message : e);
  }
}

const [yourKey, internKey] = process.argv.slice(2);   
await tryAs('no key');
await tryAs('wrong key', 'abc123');
await tryAs('koorosh', yourKey);
await tryAs('intern', internKey);