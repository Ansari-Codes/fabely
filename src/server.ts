import { join } from 'node:path'
import Fastify from 'fastify'
import { registerAiRoutes } from '#/Routes/ai.route.js'
import { registerChatRoutes } from '#/Routes/chats.route.js'
import { registerFilesRoutes } from '#/Routes/files.route.js'
import { registerSettingsRoutes } from '#/Routes/settings.route.js'
import { registerToolsRoutes } from '#/Routes/tools.route.js'
import { registerSystemRoutes } from '#/Routes/system.route.js'
import { ServiceError } from '#/Services/settings.serve.js'

export async function createServer() {
  const app = Fastify({ logger: true, bodyLimit: 12 * 1024 * 1024 })
  const publicDir = join(import.meta.dirname, 'public')

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ServiceError) {
      return reply.code(error.status).send({ error: error.message })
    }
    const status = (error as { statusCode?: number }).statusCode || 500
    const message = error instanceof Error ? error.message : 'Internal server error'
    return reply.code(status).send({ error: message })
  })

  await registerAiRoutes(app)
  await registerChatRoutes(app)
  await registerToolsRoutes(app)
  await registerFilesRoutes(app)
  await registerSettingsRoutes(app)
  await registerSystemRoutes(app, publicDir)

  return app
}

export async function start() {
  const app = await createServer()
  const port = Number(process.env.PORT || 4173)
  const host = process.env.HOST || '127.0.0.1'
  await app.listen({ port, host })
}

start().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
