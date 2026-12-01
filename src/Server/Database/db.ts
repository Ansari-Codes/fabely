import { mkdirSync } from 'node:fs'
import { dirname, isAbsolute, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { DEFAULT_SETTINGS } from '@/Utils/general/types.js'

const SCHEMA_SQL = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS chats (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS messages_chat_created ON messages(chat_id, created_at);
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tools (
    id TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY,
    chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    message_id TEXT,
    name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size INTEGER NOT NULL,
    content TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS memory (
    id TEXT PRIMARY KEY,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tool_executions (
    id TEXT PRIMARY KEY,
    tool_id TEXT NOT NULL,
    input TEXT NOT NULL,
    status TEXT NOT NULL,
    output TEXT,
    created_at TEXT NOT NULL
  );
`

class DatabaseManager {
  private connection: DatabaseSync | null = null
  private currentPath = ''

  constructor(initialPath = process.env.FABELY_DB || DEFAULT_SETTINGS.databasePath) {
    this.switchTo(initialPath)
  }

  get db(): DatabaseSync {
    if (!this.connection) {
      throw new Error('Database connection is not initialized')
    }
    return this.connection
  }

  get path(): string {
    return this.currentPath
  }

  switchTo(filePath: string): boolean {
    const resolved = isAbsolute(filePath) ? filePath : resolve(process.cwd(), filePath)
    mkdirSync(dirname(resolved), { recursive: true })

    const next = new DatabaseSync(resolved)
    next.exec(SCHEMA_SQL)

    const messageCols = next.prepare('PRAGMA table_info(messages)').all() as Array<{ name: string }>
    if (!messageCols.some((col) => col.name === 'parts')) {
      next.exec('ALTER TABLE messages ADD COLUMN parts TEXT')
    }

    const hadSettings = Boolean(next.prepare('SELECT value FROM settings WHERE id = 1').get())
    const previous = this.connection
    this.connection = next
    this.currentPath = resolved
    if (previous) {
      previous.close()
    }
    return hadSettings
  }
}

export const appDb = new DatabaseManager()
