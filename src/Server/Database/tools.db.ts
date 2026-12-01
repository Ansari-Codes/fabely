import { appDb } from '#/Database/db.js'
import type { AppTool, ToolExecution } from '@/Utils/general/types.js'

export const BUILT_IN_TOOLS: AppTool[] = [
  {
    id: 'read_chat',
    name: 'Read chat',
    description: 'Read another conversation by its chat ID when referenced.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'read_file',
    name: 'Read file',
    description: 'Read text or code files from the local workspace.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'write_file',
    name: 'Write file',
    description: 'Create or update files in the local workspace.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'list_files',
    name: 'List files',
    description: 'List files and directories inside the workspace.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'delete_file',
    name: 'Delete file',
    description: 'Delete a file in the workspace (always requires explicit approval).',
    enabled: false,
    builtIn: true,
  },
  {
    id: 'web_search',
    name: 'Web search',
    description: 'Search the web for up-to-date information and links.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'fetch_url',
    name: 'Fetch web page',
    description: 'Fetch and extract readable text from a web page URL.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'open_browser',
    name: 'Open browser',
    description: 'Open a URL or local HTML file in your default web browser.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'run_command',
    name: 'Run command',
    description: 'Run PowerShell, Node.js, or Python commands with safety and approval checks.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'save_memory',
    name: 'Save memory',
    description: 'Save helpful facts or preferences to local workspace memory.',
    enabled: true,
    builtIn: true,
  },
  {
    id: 'search_memory',
    name: 'Search memory',
    description: 'Search saved notes and preferences in local workspace memory.',
    enabled: true,
    builtIn: true,
  },
]

export const toolsDb = {
  seedBuiltIns(): void {
    const insert = appDb.db.prepare('INSERT OR IGNORE INTO tools (id, value) VALUES (?, ?)')
    for (const tool of BUILT_IN_TOOLS) {
      insert.run(tool.id, JSON.stringify(tool))
    }
  },

  list(): AppTool[] {
    this.seedBuiltIns()
    const rows = appDb.db.prepare('SELECT value FROM tools ORDER BY id').all() as Array<{ value: string }>
    return rows.map((row) => JSON.parse(row.value) as AppTool)
  },

  getById(id: string): AppTool | null {
    const row = appDb.db.prepare('SELECT value FROM tools WHERE id = ?').get(id) as
      | { value: string }
      | undefined
    return row ? (JSON.parse(row.value) as AppTool) : null
  },

  insert(tool: AppTool): AppTool {
    appDb.db.prepare('INSERT INTO tools (id, value) VALUES (?, ?)').run(tool.id, JSON.stringify(tool))
    return tool
  },

  update(tool: AppTool): AppTool {
    appDb.db.prepare('UPDATE tools SET value = ? WHERE id = ?').run(JSON.stringify(tool), tool.id)
    return tool
  },

  delete(id: string): boolean {
    const result = appDb.db.prepare('DELETE FROM tools WHERE id = ?').run(id)
    return Number(result.changes) > 0
  },

  recordExecution(execution: ToolExecution): void {
    appDb.db
      .prepare(
        'INSERT INTO tool_executions (id, tool_id, input, status, output, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(
        execution.id,
        execution.tool_id,
        execution.input,
        execution.status,
        execution.output,
        execution.created_at,
      )
  },
}
