import type { FastifyInstance } from 'fastify'
import { settingsService } from '#/Services/settings.serve.js'
import type { Settings } from '@/Utils/general/types.js'

export async function registerSettingsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/settings', async () => {
    return settingsService.get()
  })

  app.put<{ Body: Partial<Settings> }>('/api/settings', async (request) => {
    return settingsService.update(request.body || {})
  })
}
