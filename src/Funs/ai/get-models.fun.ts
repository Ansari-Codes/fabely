import { apiRequest } from '@/Funs/api'

export async function getModels(): Promise<string[]> {
  const result = await apiRequest<{ models: string[] }>('/api/models')
  return result.models
}
