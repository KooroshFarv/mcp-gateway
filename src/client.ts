import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const client = new Client({name: 'first-client', version: '0.1.0'})
const transport = new StdioClientTransport({
    command: 'npx',
    args: ['tsx', 'src/server.ts']
})

await client.connect(transport)

console.log('connect to', client.getServerVersion())
console.log('it supports:', client.getServerCapabilities())


const { tools } = await client.listTools()
for(const tool of tools) {
    console.log(`- ${tool.name}: ${tool.description}`);
    console.log('  input:', JSON.stringify(tool.inputSchema));
}

const added = await client.callTool({name: 'add_note', arguments: {text: 'learn the client'}})
console.log(added)

const list = await client.callTool({name: 'list_notes', arguments: {} })
console.log(list)

function textOf(result: any): String{
    return result.content
    .filter((block:any) => block.type === 'text')
    .map((block:any) => block.text)
    .join('\n')
}

console.log(textOf(added))
console.log(textOf(list))


async function safeCall(name:string, args: Record<string,unknown>) {
    try{
        const result = await client.callTool({name, arguments: args})
    if(result.isError){
        console.log('tool error', textOf(result))
    } else {
        console.log('done', textOf(result))
    }
    } catch(e) {
            const message = e instanceof Error ? e.message: String(e)
            console.log('protocol error', message)
        } 

    }
    await safeCall('delete_note', { number: 0 });
    await safeCall('delete_note', { number: 99 });
    await safeCall('fly_to_moon', {});
    await safeCall('list_notes', {});

await client.close()