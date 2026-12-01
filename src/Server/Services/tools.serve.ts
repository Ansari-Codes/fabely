import { randomUUID } from 'node:crypto'
import { toolsDb } from '#/Database/tools.db.js'
import { chatService } from '#/Services/chat.serve.js'
import { executionService, type ShellKind } from '#/Services/execution.serve.js'
import { filesService } from '#/Services/files.serve.js'
import { memoryService } from '#/Services/memory.serve.js'
import { ServiceError } from '#/Services/settings.serve.js'
import { assessCommandSafety, assessUrlSafety } from '@/Utils/tools/safety.js'
import type { AppTool, ApprovalRequest, StreamEvent } from '@/Utils/general/types.js'

const nowIso = () => new Date().toISOString()
const pendingApprovals = new Map<string, (approved: boolean) => void>()

export type ToolEmit = (event: StreamEvent) => void

function requestApproval(req: Omit<ApprovalRequest, 'id'>, emit: ToolEmit): Promise<boolean> {
  const id = randomUUID()
  emit({ approvalRequired: { id, ...req } })
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      pendingApprovals.delete(id)
      resolve(false)
    }, 120_000)
    pendingApprovals.set(id, (approved) => {
      clearTimeout(timeout)
      resolve(approved)
    })
  })
}

export const toolsService = {
  list(): AppTool[] {
    return toolsDb.list()
  },

  create(input: { name?: string; description?: string; command?: string }): AppTool {
    const name = String(input.name || '').trim()
    const description = String(input.description || '').trim()
    const command = String(input.command || '').trim()
    if (!name || !description) {
      throw new ServiceError(400, 'Tool name and description are required')
    }
    const tool: AppTool = {
      id: randomUUID(),
      name: name.slice(0, 80),
      description: description.slice(0, 1000),
      enabled: true,
      builtIn: false,
      ...(command ? { command: command.slice(0, 500) } : {}),
    }
    return toolsDb.insert(tool)
  },

  toggle(id: string, enabled: boolean): AppTool {
    const existing = toolsDb.getById(id)
    if (!existing) throw new ServiceError(404, 'Tool not found')
    return toolsDb.update({ ...existing, enabled })
  },

  remove(id: string): void {
    const existing = toolsDb.getById(id)
    if (!existing) throw new ServiceError(404, 'Tool not found')
    if (existing.builtIn) throw new ServiceError(400, 'Built-in tools cannot be removed')
    toolsDb.delete(id)
  },

  resolveApproval(id: string, approved: boolean): void {
    const resolver = pendingApprovals.get(id)
    if (!resolver) throw new ServiceError(404, 'Approval request expired or no longer exists')
    pendingApprovals.delete(id)
    resolver(approved)
  },

  buildOpenAITools(enabledTools: AppTool[], memoryEnabled: boolean) {
    const enabledIds = new Set(enabledTools.map((tool) => tool.id))
    const defs: Array<{
      type: 'function'
      function: { name: string; description: string; parameters: Record<string, unknown> }
    }> = []

    if (enabledIds.has('read_chat')) {
      defs.push({
        type: 'function',
        function: {
          name: 'read_chat',
          description: 'Read a prior conversation by its chat ID when referenced.',
          parameters: {
            type: 'object',
            properties: { chat_id: { type: 'string', description: 'The chat ID to read' } },
            required: ['chat_id'],
            additionalProperties: false,
          },
        },
      })
    }

    if (enabledIds.has('read_file')) {
      defs.push({
        type: 'function',
        function: {
          name: 'read_file',
          description: 'Read the contents of a file in the workspace.',
          parameters: {
            type: 'object',
            properties: { path: { type: 'string', description: 'Relative or absolute file path' } },
            required: ['path'],
            additionalProperties: false,
          },
        },
      })
    }

    if (enabledIds.has('write_file')) {
      defs.push({
        type: 'function',
        function: {
          name: 'write_file',
          description: 'Create or overwrite a file in the workspace (e.g. HTML, JS, Python, Markdown, scripts).',
          parameters: {
            type: 'object',
            properties: {
              path: { type: 'string', description: 'Target file path relative to workspace root' },
              content: { type: 'string', description: 'Full text content to write to the file' },
            },
            required: ['path', 'content'],
            additionalProperties: false,
          },
        },
      })
    }

    if (enabledIds.has('list_files')) {
      defs.push({
        type: 'function',
        function: {
          name: 'list_files',
          description: 'List files and directories inside a workspace folder.',
          parameters: {
            type: 'object',
            properties: { path: { type: 'string', description: 'Directory path (defaults to ".")' } },
            additionalProperties: false,
          },
        },
      })
    }

    if (enabledIds.has('delete_file')) {
      defs.push({
        type: 'function',
        function: {
          name: 'delete_file',
          description: 'Delete a file in the workspace. Always requires user approval.',
          parameters: {
            type: 'object',
            properties: { path: { type: 'string', description: 'Path of the file to delete' } },
            required: ['path'],
            additionalProperties: false,
          },
        },
      })
    }

    if (enabledIds.has('web_search')) {
      defs.push({
        type: 'function',
        function: {
          name: 'web_search',
          description: 'Search the web for current information, documentation, news, or links.',
          parameters: {
            type: 'object',
            properties: {
              query: { type: 'string', description: 'Search query string' },
              max_results: { type: 'number', description: 'Maximum results to return (default 6)' },
            },
            required: ['query'],
            additionalProperties: false,
          },
        },
      })
    }

    if (enabledIds.has('fetch_url')) {
      defs.push({
        type: 'function',
        function: {
          name: 'fetch_url',
          description: 'Fetch and extract readable text from an HTTP/HTTPS web page.',
          parameters: {
            type: 'object',
            properties: { url: { type: 'string', description: 'The http:// or https:// URL to fetch' } },
            required: ['url'],
            additionalProperties: false,
          },
        },
      })
    }

    if (enabledIds.has('open_browser')) {
      defs.push({
        type: 'function',
        function: {
          name: 'open_browser',
          description: 'Open a URL or a local HTML file in the user default web browser.',
          parameters: {
            type: 'object',
            properties: {
              target: { type: 'string', description: 'URL (https://...) or local file path (e.g. demo.html)' },
            },
            required: ['target'],
            additionalProperties: false,
          },
        },
      })
    }

    if (enabledIds.has('run_command')) {
      defs.push({
        type: 'function',
        function: {
          name: 'run_command',
          description: 'Execute a local command or inline script using PowerShell, Node.js, or Python.',
          parameters: {
            type: 'object',
            properties: {
              shell: { type: 'string', enum: ['powershell', 'node', 'python'] },
              command: { type: 'string', description: 'Command or script code to execute' },
            },
            required: ['command'],
            additionalProperties: false,
          },
        },
      })
    }

    if (memoryEnabled && enabledIds.has('save_memory')) {
      defs.push({
        type: 'function',
        function: {
          name: 'save_memory',
          description: 'Save an important user preference, fact, or project note to local memory.',
          parameters: {
            type: 'object',
            properties: { content: { type: 'string', description: 'Concise memory note to store' } },
            required: ['content'],
            additionalProperties: false,
          },
        },
      })
    }

    if (memoryEnabled && enabledIds.has('search_memory')) {
      defs.push({
        type: 'function',
        function: {
          name: 'search_memory',
          description: 'Search previously saved local workspace memories.',
          parameters: {
            type: 'object',
            properties: { query: { type: 'string', description: 'Keyword to search for' } },
            additionalProperties: false,
          },
        },
      })
    }

    for (const custom of enabledTools.filter((tool) => !tool.builtIn)) {
      const safeName = custom.name.toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_|_$/g, '') || `custom_${custom.id.slice(0, 6)}`
      defs.push({
        type: 'function',
        function: {
          name: safeName,
          description: custom.description,
          parameters: {
            type: 'object',
            properties: { input: { type: 'string', description: 'Optional input argument for the custom tool' } },
            additionalProperties: false,
          },
        },
      })
    }

    return defs
  },

  async executeCall(
    name: string,
    rawArgs: string,
    options: { enabledTools: AppTool[]; autoApprove: boolean; memoryEnabled: boolean; emit: ToolEmit },
  ): Promise<string> {
    const { enabledTools, autoApprove, memoryEnabled, emit } = options
    const activityId = randomUUID()
    let args: Record<string, unknown> = {}
    try {
      args = JSON.parse(rawArgs || '{}') as Record<string, unknown>
    } catch {
      return JSON.stringify({ error: 'Invalid JSON tool arguments' })
    }

    const enabledIds = new Set(enabledTools.map((tool) => tool.id))
    const emitActivity = (
      status: 'running' | 'awaiting_approval' | 'completed' | 'denied' | 'error',
      summary: string,
      extra?: { restricted?: boolean; reason?: string; output?: string },
    ) => {
      emit({
        toolEvent: {
          id: activityId,
          toolName: name,
          summary,
          status,
          input: rawArgs.slice(0, 600),
          ...extra,
        },
      })
    }

    const requireApprovalIfNeeded = async (
      summary: string,
      commandPreview: string,
      risk: 'safe' | 'moderate' | 'restricted',
      reason?: string,
    ): Promise<boolean> => {
      const canAutoApprove = autoApprove && risk !== 'restricted'
      if (canAutoApprove) return true
      const restricted = risk === 'restricted'
      emitActivity('awaiting_approval', summary, { restricted, reason })
      const approved = await requestApproval(
        { toolName: name, command: commandPreview, restricted, reason },
        emit,
      )
      if (!approved) {
        emitActivity('denied', summary, { restricted, reason, output: 'Denied by user' })
        toolsDb.recordExecution({
          id: randomUUID(),
          tool_id: name,
          input: JSON.stringify(args).slice(0, 2000),
          status: 'denied',
          output: null,
          created_at: nowIso(),
        })
      }
      return approved
    }

    const recordAndFinish = (summary: string, resultObj: unknown) => {
      const text = JSON.stringify(resultObj)
      emitActivity('completed', summary, { output: text.slice(0, 1200) })
      toolsDb.recordExecution({
        id: randomUUID(),
        tool_id: name,
        input: JSON.stringify(args).slice(0, 2000),
        status: 'completed',
        output: text.slice(0, 4000),
        created_at: nowIso(),
      })
      return text
    }

    try {
      if (name === 'read_chat' && enabledIds.has('read_chat')) {
        const chatId = String(args.chat_id || '')
        emitActivity('running', `Reading chat ${chatId.slice(0, 8)}`)
        const chat = chatService.readChatForTool(chatId)
        return recordAndFinish(`Read chat ${chatId.slice(0, 8)}`, chat ?? { error: 'Chat not found' })
      }

      if (name === 'list_files' && enabledIds.has('list_files')) {
        const dirPath = String(args.path || '.')
        const check = filesService.assessPath(dirPath, 'read')
        if (check.risk === 'restricted') {
          const ok = await requireApprovalIfNeeded(`List ${dirPath}`, `list_files ${dirPath}`, check.risk, check.reason)
          if (!ok) return JSON.stringify({ error: 'User denied directory listing' })
        }
        emitActivity('running', `Listing files in ${dirPath}`)
        const entries = await filesService.list(dirPath)
        return recordAndFinish(`Listed ${entries.length} items in ${dirPath}`, { entries })
      }

      if (name === 'read_file' && enabledIds.has('read_file')) {
        const filePath = String(args.path || '')
        const check = filesService.assessPath(filePath, 'read')
        if (check.risk === 'restricted') {
          const ok = await requireApprovalIfNeeded(`Read ${filePath}`, `read_file ${filePath}`, check.risk, check.reason)
          if (!ok) return JSON.stringify({ error: 'User denied reading this file' })
        }
        emitActivity('running', `Reading ${filePath}`)
        const content = await filesService.read(filePath)
        return recordAndFinish(`Read ${filePath}`, { path: filePath, content })
      }

      if (name === 'write_file' && enabledIds.has('write_file')) {
        const filePath = String(args.path || '')
        const content = String(args.content ?? '')
        const check = filesService.assessPath(filePath, 'write')
        const ok = await requireApprovalIfNeeded(
          `Write ${filePath}`,
          `write_file ${filePath} (${content.length} chars)`,
          check.risk,
          check.reason,
        )
        if (!ok) return JSON.stringify({ error: 'User denied file write' })
        emitActivity('running', `Writing ${filePath}`)
        const res = await filesService.write(filePath, content)
        return recordAndFinish(`Wrote ${res.path}`, res)
      }

      if (name === 'delete_file' && enabledIds.has('delete_file')) {
        const filePath = String(args.path || '')
        const check = filesService.assessPath(filePath, 'delete')
        const ok = await requireApprovalIfNeeded(`Delete ${filePath}`, `delete_file ${filePath}`, check.risk, check.reason)
        if (!ok) return JSON.stringify({ error: 'User denied file deletion' })
        emitActivity('running', `Deleting ${filePath}`)
        const res = await filesService.remove(filePath)
        return recordAndFinish(`Deleted ${res.path}`, res)
      }

      if (name === 'web_search' && enabledIds.has('web_search')) {
        const query = String(args.query || '')
        const maxResults = Number(args.max_results) || 6
        emitActivity('running', `Searching web: "${query}"`)
        const results = await executionService.webSearch(query, maxResults)
        return recordAndFinish(`Found ${results.length} results for "${query}"`, { results })
      }

      if (name === 'fetch_url' && enabledIds.has('fetch_url')) {
        const url = String(args.url || '')
        const check = assessUrlSafety(url)
        if (!check.valid) return JSON.stringify({ error: check.reason })
        if (check.risk === 'restricted') {
          const ok = await requireApprovalIfNeeded(`Fetch ${url}`, `fetch_url ${url}`, check.risk, check.reason)
          if (!ok) return JSON.stringify({ error: 'User denied fetching URL' })
        }
        emitActivity('running', `Fetching ${url}`)
        const page = await executionService.fetchUrl(url)
        return recordAndFinish(`Fetched ${page.title}`, page)
      }

      if (name === 'open_browser' && enabledIds.has('open_browser')) {
        const target = String(args.target || '')
        const ok = await requireApprovalIfNeeded(`Open browser: ${target}`, `open_browser ${target}`, 'moderate')
        if (!ok) return JSON.stringify({ error: 'User denied opening browser' })
        emitActivity('running', `Opening browser: ${target}`)
        const opened = await executionService.openBrowser(target)
        return recordAndFinish(`Opened ${opened.opened}`, opened)
      }

      if (name === 'run_command' && enabledIds.has('run_command')) {
        const command = String(args.command || '')
        const shell = (['powershell', 'node', 'python'].includes(String(args.shell))
          ? String(args.shell)
          : 'powershell') as ShellKind
        const check = assessCommandSafety(command)
        const ok = await requireApprovalIfNeeded(
          `Run ${shell}: ${command.slice(0, 60)}`,
          `[${shell}] ${command}`,
          check.risk,
          check.reason,
        )
        if (!ok) return JSON.stringify({ error: 'The user did not approve this command.' })
        emitActivity('running', `Running ${shell} command`)
        const output = await executionService.runCommand(command, shell)
        return recordAndFinish(`Ran ${shell} command`, { output })
      }

      if (memoryEnabled && name === 'save_memory' && enabledIds.has('save_memory')) {
        const content = String(args.content || '')
        emitActivity('running', 'Saving memory note')
        const saved = memoryService.create(content)
        return recordAndFinish('Saved memory note', saved)
      }

      if (memoryEnabled && name === 'search_memory' && enabledIds.has('search_memory')) {
        const query = String(args.query || '')
        emitActivity('running', `Searching memory: "${query}"`)
        const matches = memoryService.search(query)
        return recordAndFinish(`Found ${matches.length} memory items`, { items: matches })
      }

      const customTool = enabledTools.find(
        (tool) =>
          !tool.builtIn &&
          (tool.name.toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_|_$/g, '') || `custom_${tool.id.slice(0, 6)}`) ===
            name,
      )
      if (customTool) {
        if (customTool.command) {
          const rendered = customTool.command.replace(/\{\{input\}\}/g, String(args.input || ''))
          const check = assessCommandSafety(rendered)
          const ok = await requireApprovalIfNeeded(`Run custom tool ${customTool.name}`, rendered, check.risk, check.reason)
          if (!ok) return JSON.stringify({ error: 'User denied custom tool execution' })
          emitActivity('running', `Running ${customTool.name}`)
          const output = await executionService.runCommand(rendered, 'powershell')
          return recordAndFinish(`Executed ${customTool.name}`, { output })
        }
        return recordAndFinish(`Invoked ${customTool.name}`, {
          tool: customTool.name,
          description: customTool.description,
          input: args.input ?? '',
        })
      }

      emitActivity('error', `Tool "${name}" is not enabled`)
      return JSON.stringify({ error: `Tool "${name}" is not enabled` })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Tool execution failed'
      emitActivity('error', `${name} failed`, { output: msg })
      toolsDb.recordExecution({
        id: randomUUID(),
        tool_id: name,
        input: JSON.stringify(args).slice(0, 2000),
        status: 'error',
        output: msg.slice(0, 4000),
        created_at: nowIso(),
      })
      return JSON.stringify({ error: msg })
    }
  },
}
