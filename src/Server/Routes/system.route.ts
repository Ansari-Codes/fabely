import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import type { FastifyInstance } from 'fastify'
import { memoryService } from '#/Services/memory.serve.js'
import { settingsService } from '#/Services/settings.serve.js'

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
}

export async function registerSystemRoutes(app: FastifyInstance, publicDir: string): Promise<void> {
  app.get('/api/health', async () => {
    const settings = settingsService.get()
    return { status: 'ok', database: settings.databasePath }
  })

  app.get('/api/memory', async () => {
    return memoryService.list()
  })

  app.post<{ Body: { content?: string } }>('/api/memory', async (request, reply) => {
    const item = memoryService.create(String(request.body?.content || ''))
    return reply.code(201).send(item)
  })

  app.delete<{ Params: { id: string } }>('/api/memory/:id', async (request) => {
    memoryService.remove(request.params.id)
    return { ok: true }
  })

  app.get('/*', async (request, reply) => {
    const requestedPath = (request.params as { '*'?: string })['*'] || 'index.html'
    const safePath = requestedPath
      .split('/')
      .filter((part) => part && part !== '..' && part !== '.')
      .join('/')

    const candidate = join(publicDir, safePath || 'index.html')
    try {
      const data = await readFile(candidate)
      return reply.type(CONTENT_TYPES[extname(candidate)] || 'application/octet-stream').send(data)
    } catch {
      try {
        const indexHtml = await readFile(join(publicDir, 'index.html'))
        return reply.type('text/html; charset=utf-8').send(indexHtml)
      } catch {
        return reply.code(404).send({ error: 'Frontend build not found. Run npm run build first.' })
      }
    }
  })
}
