import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import {int, json, number, z} from "zod"


serveStdio(() => {
    const server = new McpServer({name: 'notes-server', version: '0.1.1'})
    const notes: string[] = []

    server.registerTool(
        'add_note',
        {
            title: 'Add note',
            description: 'save a short note for later',
            inputSchema: z.object({text: z.string().min(1)})
        },
        async({text}) => {
            notes.push(text)
            return {content: [{type: 'text', text: `Saved. You have ${notes.length} note(S)`}]}
        },

    )
            server.registerTool(
            'list_notes',
            {title: 'List notes', description: 'Return every saved note.'},
            async() => ({
                content: [{type: 'text', text: notes.length ? notes.map((n, i) => `${i + 1}. ${n}`).join('\n') : 'No notes yet!'}],
            })
        )

        server.registerTool(
            'delete_note',
            {
                title: 'Delete note',
                description: 'Delete a note by its number from list_notes (starting at 1)',
                inputSchema: z.object({number: z.number().int().min(1).describe('the note number shown by list_notes, starting at 1')})
            },
            async({number}) => {
                const index = number - 1
                if(index >= notes.length) {
                    return {
                        content: [{type: 'text', text: `Note ${number} doesn't exist. There are ${notes.length} note(s).`}],
                        isError: true,
                    }
                }
                const [removed] = notes.splice(index, 1)
                return{
                    content: [{ type: 'text', text: `Deleted note ${number}: "${removed}"` }],

            }
            })

        return server
})




