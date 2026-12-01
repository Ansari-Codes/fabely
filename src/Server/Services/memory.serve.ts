import { randomUUID } from 'node:crypto'
import { memoryDb } from '#/Database/memory.db.js'
import { ServiceError } from '#/Services/settings.serve.js'
import type { MemoryItem } from '@/Utils/general/types.js'

const nowIso = () => new Date().toISOString()

export const memoryService = {
  list(): MemoryItem[] {
    return memoryDb.list()
  },

  search(query: string): MemoryItem[] {
    return memoryDb.search(query)
  },

  create(rawContent: string): MemoryItem {
    const content = String(rawContent || '').trim()
    if (!content) throw new ServiceError(400, 'Memory content cannot be empty')
    const timestamp = nowIso()
    return memoryDb.insert({
      id: randomUUID(),
      content: content.slice(0, 4000),
      created_at: timestamp,
      updated_at: timestamp,
    })
  },

  remove(id: string): void {
    if (!memoryDb.delete(id)) {
      throw new ServiceError(404, 'Memory item not found')
    }
  },
}
