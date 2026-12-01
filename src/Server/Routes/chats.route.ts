import type { FastifyInstance } from 'fastify'
import { chatService } from '#/Services/chat.serve.js'

export async function registerChatRoutes(app: FastifyInstance): Promise<void> {
  app.get<{ Querystring: { q?: string } }>('/api/chats', async (request) => {
    return chatService.list(String(request.query?.q || ''))
  })

  app.post<{ Body: { title?: string } }>('/api/chats', async (request) => {
    return chatService.create(request.body?.title)
  })

  app.get<{ Params: { id: string } }>('/api/chats/:id', async (request) => {
    return chatService.getWithMessages(request.params.id)
  })

  app.patch<{ Params: { id: string }; Body: { title?: string } }>('/api/chats/:id', async (request) => {
    return chatService.rename(request.params.id, String(request.body?.title || ''))
  })

  app.delete<{ Params: { id: string } }>('/api/chats/:id', async (request) => {
    chatService.remove(request.params.id)
    return { ok: true }
  })

  app.delete<{ Params: { id: string; messageId: string } }>(
    '/api/chats/:id/messages/:messageId',
    async (request) => {
      chatService.deleteMessagesFrom(request.params.id, request.params.messageId)
      return { ok: true }
    },
  )
}
