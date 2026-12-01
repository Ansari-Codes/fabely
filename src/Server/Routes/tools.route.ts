import type { FastifyInstance } from 'fastify'
import { toolsService } from '#/Services/tools.serve.js'

export async function registerToolsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/tools', async () => {
    return toolsService.list()
  })

  app.post<{ Body: { name?: string; description?: string; command?: string } }>(
    '/api/tools',
    async (request, reply) => {
      const tool = toolsService.create(request.body || {})
      return reply.code(201).send(tool)
    },
  )

  app.patch<{ Params: { id: string }; Body: { enabled?: boolean } }>(
    '/api/tools/:id',
    async (request) => {
      return toolsService.toggle(request.params.id, Boolean(request.body?.enabled))
    },
  )

  app.delete<{ Params: { id: string } }>('/api/tools/:id', async (request) => {
    toolsService.remove(request.params.id)
    return { ok: true }
  })

  app.post<{ Params: { id: string }; Body: { approved?: boolean } }>(
    '/api/tool-approvals/:id',
    async (request) => {
      toolsService.resolveApproval(request.params.id, Boolean(request.body?.approved))
      return { ok: true }
    },
  )
}
