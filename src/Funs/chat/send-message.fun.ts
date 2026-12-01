import { apiRequest } from '@/Funs/api'
import type { SendMessageInput } from '@/Utils/general/types'

export function sendChatRequest(
  chatId: string,
  input: SendMessageInput,
  signal: AbortSignal,
): Promise<Response> {
  return fetch(`/api/chats/${chatId}/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal,
  })
}

export function deleteMessageFrom(chatId: string, messageId: string): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/api/chats/${chatId}/messages/${messageId}`, {
    method: 'DELETE',
  })
}
