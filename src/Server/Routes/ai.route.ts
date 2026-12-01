import type { FastifyInstance } from 'fastify'
import { aiService } from '#/Services/ai.serve.js'
import { chatService } from '#/Services/chat.serve.js'
import { ServiceError, settingsService } from '#/Services/settings.serve.js'
import type { SendMessageInput, StreamEvent } from '@/Utils/general/types.js'

export async function registerAiRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/models', async () => {
    const models = await aiService.listModels()
    return { models }
  })

  app.post<{ Params: { id: string }; Body: SendMessageInput }>('/api/chats/:id/send', async (request, reply) => {
    // Validate pre-conditions before hijacking SSE stream
    chatService.getWithMessages(request.params.id)
    const content = String(request.body?.content || '').trim()
    if (!content) throw new ServiceError(400, 'Message cannot be empty')
    const settings = settingsService.get()
    if (!settingsService.getActiveApiKey(settings)) {
      throw new ServiceError(400, 'Add an API key in Settings before sending a message')
    }
    if (!settings.defaultModel) {
      throw new ServiceError(400, 'Choose a default model in Settings before sending a message')
    }

    reply.hijack()
    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    })

    const abortController = new AbortController()
    reply.raw.on('close', () => {
      if (!reply.raw.writableEnded) {
        abortController.abort()
      }
    })

    const emit = (event: StreamEvent) => {
      if (!reply.raw.writableEnded) {
        reply.raw.write(`data: ${JSON.stringify(event)}\n\n`)
      }
    }

    try {
      await aiService.streamChat(request.params.id, request.body, emit, abortController.signal)
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        const message = error instanceof Error ? error.message : 'Streaming failed'
        emit({ error: message })
      }
    } finally {
      if (!reply.raw.writableEnded) {
        reply.raw.end()
      }
    }
  })
}
