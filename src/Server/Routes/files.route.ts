import { extname } from 'node:path'
import type { FastifyInstance } from 'fastify'
import { filesService } from '#/Services/files.serve.js'
import { ServiceError } from '#/Services/settings.serve.js'

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
}

export async function registerFilesRoutes(app: FastifyInstance): Promise<void> {
  app.get<{ Querystring: { path?: string } }>('/api/files', async (request) => {
    const dirPath = String(request.query?.path || '.')
    const check = filesService.assessPath(dirPath, 'read')
    if (check.risk === 'restricted') {
      throw new ServiceError(403, check.reason || 'Access denied')
    }
    return { root: filesService.getWorkspaceRoot(), entries: await filesService.list(dirPath) }
  })

  app.get<{ Querystring: { path: string } }>('/api/files/read', async (request) => {
    const filePath = String(request.query?.path || '')
    if (!filePath) throw new ServiceError(400, 'File path is required')
    const check = filesService.assessPath(filePath, 'read')
    if (check.risk === 'restricted') {
      throw new ServiceError(403, check.reason || 'Access denied')
    }
    return { path: filePath, content: await filesService.read(filePath) }
  })

  app.get<{ Querystring: { path: string } }>('/api/files/raw', async (request, reply) => {
    const filePath = String(request.query?.path || '')
    if (!filePath) throw new ServiceError(400, 'File path is required')
    const check = filesService.assessPath(filePath, 'read')
    if (check.risk === 'restricted') {
      throw new ServiceError(403, check.reason || 'Access denied')
    }
    const { resolved, data } = await filesService.readRaw(filePath)
    const mime = MIME_BY_EXT[extname(resolved).toLowerCase()] || 'application/octet-stream'
    return reply.type(mime).send(data)
  })

  app.post<{ Body: { path?: string; content?: string } }>('/api/files/write', async (request) => {
    const filePath = String(request.body?.path || '')
    if (!filePath) throw new ServiceError(400, 'File path is required')
    const check = filesService.assessPath(filePath, 'write')
    if (check.risk === 'restricted') {
      throw new ServiceError(403, check.reason || 'Access denied')
    }
    return filesService.write(filePath, String(request.body?.content ?? ''))
  })
}
