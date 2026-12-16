import * as readline from 'node:readline/promises'
import { stdin as input, stdout as output} from 'node:process'
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const client = new Client({name: 'first-client', version: '0.1.0'})
const transport = new StdioClientTransport({
    command: 'npx',
    args: ['tsx', 'src/server.ts']
})

await client.connect(transport)


function textOf(result: any): String{
    return result.content
    .filter((block:any) => block.type === 'text')
    .map((block:any) => block.text)
    .join('\n')
}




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

const rl = readline.createInterface ({input, output})
rl.setPrompt('> ')
rl.prompt()

for await(const raw of rl) {
    const line = raw.trim()
    if(!line){
        rl.prompt()
        continue
    }

    if(line === 'quit' || line === 'q') break

    if(line === 'list') {
        const { tools } = await client.listTools()
        console.log(tools.map((t) => t.name).join(', '));
        rl.prompt()
        continue

    }

    const space = line.indexOf(' ')

    const name = space === -1 ? line : line.slice(0, space)
    const jsonText = space === -1 ? '{}' : line.slice(space + 1)

    let args
    try {
        args = JSON.parse(jsonText)
    } catch {
        console.log('not valid json')
        rl.prompt()
        continue
    }
    await safeCall(name, args)
    rl.prompt()
}

rl.close()
await client.close()