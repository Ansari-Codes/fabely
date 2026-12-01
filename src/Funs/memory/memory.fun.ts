import { apiRequest } from '@/Funs/api'
import type { MemoryItem } from '@/Utils/general/types'

export function getMemories(): Promise<MemoryItem[]> {
  return apiRequest<MemoryItem[]>('/api/memory')
}

export function addMemory(content: string): Promise<MemoryItem> {
  return apiRequest<MemoryItem>('/api/memory', {
    method: 'POST',
    body: JSON.stringify({ content }),
  })
}

export function deleteMemory(id: string): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/api/memory/${id}`, {
    method: 'DELETE',
  })
}
