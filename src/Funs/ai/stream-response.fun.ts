import { sendChatRequest } from '@/Funs/chat/send-message.fun'
import type { SendMessageInput, StreamEvent } from '@/Utils/general/types'

export async function streamResponse(
  chatId: string,
  input: SendMessageInput,
  signal: AbortSignal,
  onEvent: (event: StreamEvent) => Promise<void> | void,
): Promise<void> {
  const response = await sendChatRequest(chatId, input, signal)
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string }
    throw new Error(body.error || `Request failed (${response.status})`)
  }
  if (!response.body) {
    throw new Error('Streaming response is not available in this browser')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const chunks = buffer.split('\n\n')
    buffer = chunks.pop() || ''

    for (const chunk of chunks) {
      const line = chunk.split('\n').find((item) => item.startsWith('data: '))
      if (!line) continue
      const event = JSON.parse(line.slice(6)) as StreamEvent
      if (event.error) throw new Error(event.error)
      await onEvent(event)
    }
  }
}
