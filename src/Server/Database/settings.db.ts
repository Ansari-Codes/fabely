import { appDb } from '#/Database/db.js'
import { DEFAULT_SETTINGS, type Settings } from '@/Utils/general/types.js'

export const settingsDb = {
  get(): Settings {
    const row = appDb.db.prepare('SELECT value FROM settings WHERE id = 1').get() as
      | { value: string }
      | undefined

    if (!row) {
      const initial: Settings = { ...DEFAULT_SETTINGS, databasePath: appDb.path }
      this.save(initial)
      return initial
    }

    return {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(row.value),
      databasePath: appDb.path,
    }
  },

  save(settings: Settings): void {
    appDb.db
      .prepare(
        `
        INSERT INTO settings (id, value) VALUES (1, ?)
        ON CONFLICT(id) DO UPDATE SET value = excluded.value
        `,
      )
      .run(JSON.stringify(settings))
  },
}
