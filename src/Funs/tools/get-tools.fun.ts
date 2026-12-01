import { apiRequest } from '@/Funs/api'
import type { AppTool } from '@/Utils/general/types'

export function getTools(): Promise<AppTool[]> {
  return apiRequest<AppTool[]>('/api/tools')
}
