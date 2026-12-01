import { apiRequest } from '@/Funs/api'
import type { Chat, Message } from '@/Utils/general/types'

export function readChat(chatId: string): Promise<Chat & { messages: Message[] }> {
  return apiRequest<Chat & { messages: Message[] }>(`/api/chats/${chatId}`)
}

export function createChat(title?: string): Promise<Chat> {
  return apiRequest<Chat>('/api/chats', {
    method: 'POST',
    body: JSON.stringify(title ? { title } : {}),
  })
}

export function renameChat(chatId: string, title: string): Promise<Chat> {
  return apiRequest<Chat>(`/api/chats/${chatId}`, {
    method: 'PATCH',
    body: JSON.stringify({ title }),
  })
}

export function deleteChat(chatId: string): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/api/chats/${chatId}`, {
    method: 'DELETE',
  })
}
