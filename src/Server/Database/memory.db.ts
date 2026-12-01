import { appDb } from '#/Database/db.js'
import type { MemoryItem } from '@/Utils/general/types.js'

export const memoryDb = {
  list(): MemoryItem[] {
    return appDb.db
      .prepare('SELECT id, content, created_at, updated_at FROM memory ORDER BY updated_at DESC')
      .all() as MemoryItem[]
  },

  search(query: string): MemoryItem[] {
    const trimmed = query.trim()
    if (!trimmed) return this.list().slice(0, 20)
    return appDb.db
      .prepare(
        'SELECT id, content, created_at, updated_at FROM memory WHERE content LIKE ? ORDER BY updated_at DESC LIMIT 20',
      )
      .all(`%${trimmed}%`) as MemoryItem[]
  },

  insert(item: MemoryItem): MemoryItem {
    appDb.db
      .prepare('INSERT INTO memory (id, content, created_at, updated_at) VALUES (?, ?, ?, ?)')
      .run(item.id, item.content, item.created_at, item.updated_at)
    return item
  },

  delete(id: string): boolean {
    const result = appDb.db.prepare('DELETE FROM memory WHERE id = ?').run(id)
    return Number(result.changes) > 0
  },
}
