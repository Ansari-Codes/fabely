import { apiRequest } from '@/Funs/api'
import type { AppTool } from '@/Utils/general/types'

export function addTool(input: { name: string; description: string; command?: string }): Promise<AppTool> {
  return apiRequest<AppTool>('/api/tools', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function toggleTool(id: string, enabled: boolean): Promise<AppTool> {
  return apiRequest<AppTool>(`/api/tools/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ enabled }),
  })
}

export function approveTool(approvalId: string, approved: boolean): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/api/tool-approvals/${approvalId}`, {
    method: 'POST',
    body: JSON.stringify({ approved }),
  })
}
