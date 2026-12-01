import { apiRequest } from '@/Funs/api'
import type { Chat } from '@/Utils/general/types'

export function searchChats(query = ''): Promise<Chat[]> {
  const suffix = query ? `?q=${encodeURIComponent(query)}` : ''
  return apiRequest<Chat[]>(`/api/chats${suffix}`)
}
