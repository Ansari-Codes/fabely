import { apiRequest } from '@/Funs/api'
import type { Settings } from '@/Utils/general/types'

export function getSettings(): Promise<Settings> {
  return apiRequest<Settings>('/api/settings')
}

export function saveSettings(settings: Settings): Promise<Settings> {
  return apiRequest<Settings>('/api/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  })
}
