export type Chat = {
  id: string
  title: string
  created_at: string
  updated_at: string
}

export type MessageRole = 'user' | 'assistant'

export type AttachmentKind = 'text' | 'image' | 'binary'

export type Attachment = {
  id?: string
  name: string
  type: string
  size: number
  kind: AttachmentKind
  content: string
}

export type ToolActivityStatus = 'running' | 'awaiting_approval' | 'completed' | 'denied' | 'error'

export type ToolActivityItem = {
  id: string
  toolName: string
  summary: string
  status: ToolActivityStatus
  restricted?: boolean
  reason?: string
  input?: string
  output?: string
}

export type MessagePart =
  | { type: 'text'; text: string }
  | { type: 'tool'; tool: ToolActivityItem }

export type Message = {
  id: string
  chat_id: string
  role: MessageRole
  content: string
  parts?: MessagePart[]
  attachments?: Attachment[]
  created_at: string
}

export type ApiKey = {
  id: string
  label: string
  value: string
}

export type AppTool = {
  id: string
  name: string
  description: string
  enabled: boolean
  builtIn: boolean
  command?: string
}

export type AppearanceMode = 'light' | 'dark' | 'system'

export type ThinkingEffort = 'off' | 'low' | 'medium' | 'high'

export type Settings = {
  apiBaseUrl: string
  apiKeys: ApiKey[]
  activeKeyId: string
  defaultModel: string
  appearance: AppearanceMode
  accent: string
  systemPrompt: string
  databasePath: string
  memoryEnabled: boolean
  autoApprove: boolean
}

export type MemoryItem = {
  id: string
  content: string
  created_at: string
  updated_at: string
}

export type ToolExecution = {
  id: string
  tool_id: string
  input: string
  status: 'running' | 'completed' | 'denied' | 'error'
  output: string | null
  created_at: string
}

export type ApprovalRequest = {
  id: string
  toolName: string
  command: string
  restricted: boolean
  reason?: string
}

export type SendMessageInput = {
  content: string
  references: string[]
  attachments: Attachment[]
  thinking: boolean
  thinkingEffort?: ThinkingEffort
}

export type StreamEvent = {
  delta?: string
  error?: string
  done?: boolean
  message?: Message
  chat?: Chat
  approvalRequired?: ApprovalRequest
  toolEvent?: ToolActivityItem
}

export type WorkspaceFileEntry = {
  name: string
  path: string
  isDirectory: boolean
  size: number
}

export const DEFAULT_SETTINGS: Settings = {
  apiBaseUrl: 'https://api.openai.com/v1',
  apiKeys: [],
  activeKeyId: '',
  defaultModel: '',
  appearance: 'light',
  accent: '#7868e6',
  systemPrompt: 'You are a helpful assistant. Be clear, accurate, and concise.',
  databasePath: 'database.sqlite',
  memoryEnabled: true,
  autoApprove: false,
}
