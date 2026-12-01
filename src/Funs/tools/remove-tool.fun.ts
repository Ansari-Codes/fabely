import { apiRequest } from '@/Funs/api'

export function removeTool(id: string): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/api/tools/${id}`, {
    method: 'DELETE',
  })
}
