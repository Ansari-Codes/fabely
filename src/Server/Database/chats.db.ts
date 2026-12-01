import { appDb } from '#/Database/db.js'
import type { Chat } from '@/Utils/general/types.js'

export const chatsDb = {
  list(query = ''): Chat[] {
    const trimmed = query.trim()
    if (!trimmed) {
      return appDb.db
        .prepare('SELECT id, title, created_at, updated_at FROM chats ORDER BY updated_at DESC')
        .all() as Chat[]
    }
    const pattern = `%${trimmed}%`
    return appDb.db
      .prepare(
        `
        SELECT DISTINCT c.id, c.title, c.created_at, c.updated_at
        FROM chats c
        LEFT JOIN messages m ON m.chat_id = c.id
        WHERE c.title LIKE ? OR m.content LIKE ?
        ORDER BY c.updated_at DESC
        `,
      )
      .all(pattern, pattern) as Chat[]
  },

  getById(id: string): Chat | null {
    const row = appDb.db
      .prepare('SELECT id, title, created_at, updated_at FROM chats WHERE id = ?')
      .get(id) as Chat | undefined
    return row ?? null
  },

  create(chat: Chat): Chat {
    appDb.db
      .prepare('INSERT INTO chats (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)')
      .run(chat.id, chat.title, chat.created_at, chat.updated_at)
    return chat
  },

  updateTitle(id: string, title: string, updatedAt: string): Chat | null {
    appDb.db
      .prepare('UPDATE chats SET title = ?, updated_at = ? WHERE id = ?')
      .run(title, updatedAt, id)
    return this.getById(id)
  },

  touch(id: string, updatedAt: string): void {
    appDb.db.prepare('UPDATE chats SET updated_at = ? WHERE id = ?').run(updatedAt, id)
  },

  delete(id: string): boolean {
    const result = appDb.db.prepare('DELETE FROM chats WHERE id = ?').run(id)
    return Number(result.changes) > 0
  },
}
