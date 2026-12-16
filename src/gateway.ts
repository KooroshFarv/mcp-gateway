import { readFile } from 'node:fs/promises';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';


type ServerConfig = { command: string, args: string[] }

const config: Record<string, ServerConfig> = JSON.parse(await readFile('server.json', 'utf8'))

const connections = new Map<string, Client>()

async function connectOne(name: string, cfg: ServerConfig) {
    const client = new Client({name: 'mcp_gateway', version: '0.1.0'})
    await client.connect(new StdioClientTransport ({command: cfg.command, args: cfg.args}))
    connections.set(name, client)
    
}

const results = await Promise.allSettled(
    Object.entries(config).map(([name, cfg]) => connectOne(name, cfg))
)

const names = Object.keys(config)
results.forEach((r, i) => {
    if (r.status === 'fulfilled') console.log(`${names[i]} connected`)
    else console.log(` ${names[i]} failed: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`)
})

for( const [name, client] of connections) {
    const {tools} = await client.listTools()
    for(const tool of tools) {
        console.log(`${name}__${tool.name}`)
    }
}


for (const client of connections.values()) await client.close()