import { randomUUID } from 'node:crypto'
import { appDb } from '#/Database/db.js'
import { settingsDb } from '#/Database/settings.db.js'
import { toolsDb } from '#/Database/tools.db.js'
import type { Settings } from '@/Utils/general/types.js'

export class ServiceError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const settingsService = {
  get(): Settings {
    return settingsDb.get()
  },

  getActiveApiKey(settings: Settings): string {
    return (
      settings.apiKeys.find((key) => key.id === settings.activeKeyId)?.value ||
      settings.apiKeys[0]?.value ||
      ''
    )
  },

  update(input: Partial<Settings>): Settings {
    const previous = settingsDb.get()
    const merged: Settings = {
      ...previous,
      ...input,
      apiKeys: Array.isArray(input.apiKeys)
        ? input.apiKeys
            .map((item) => ({
              id: String(item.id || randomUUID()),
              label: String(item.label || 'API key').slice(0, 60),
              value: String(item.value || ''),
            }))
            .filter((item) => item.value.trim().length > 0)
        : previous.apiKeys,
    }

    merged.apiBaseUrl = String(merged.apiBaseUrl || '').trim().replace(/\/+$/, '')
    if (!/^https?:\/\//i.test(merged.apiBaseUrl)) {
      throw new ServiceError(400, 'API base URL must start with http:// or https://')
    }

    merged.defaultModel = String(merged.defaultModel || '').trim()
    merged.systemPrompt = String(merged.systemPrompt || '').slice(0, 12000)
    merged.accent = /^#[\da-f]{6}$/i.test(merged.accent) ? merged.accent : previous.accent
    merged.databasePath = String(input.databasePath || previous.databasePath).trim() || 'database.sqlite'
    merged.activeKeyId = merged.apiKeys.some((key) => key.id === input.activeKeyId)
      ? String(input.activeKeyId)
      : merged.apiKeys[0]?.id || ''

    settingsDb.save(merged)

    if (merged.databasePath !== previous.databasePath) {
      try {
        const hadTargetSettings = appDb.switchTo(merged.databasePath)
        toolsDb.seedBuiltIns()
        if (!hadTargetSettings) {
          settingsDb.save({ ...merged, databasePath: appDb.path })
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        settingsDb.save({ ...merged, databasePath: previous.databasePath })
        throw new ServiceError(400, `Could not switch database: ${message}`)
      }
    }

    return settingsDb.get()
  },
}
