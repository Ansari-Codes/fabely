import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve } from 'node:path'
import { assessFileSafety, type SafetyAssessment } from '@/Utils/tools/safety.js'
import type { WorkspaceFileEntry } from '@/Utils/general/types.js'

const WORKSPACE_ROOT = resolve(process.cwd())

export function resolveWorkspaceTarget(targetPath: string): {
  resolved: string
  relativePath: string
  outsideWorkspace: boolean
} {
  const clean = targetPath.trim() || '.'
  const resolved = isAbsolute(clean) ? resolve(clean) : resolve(WORKSPACE_ROOT, clean)
  const rel = relative(WORKSPACE_ROOT, resolved)
  const outsideWorkspace = rel.startsWith('..') || isAbsolute(rel)
  return {
    resolved,
    relativePath: outsideWorkspace ? resolved : rel || '.',
    outsideWorkspace,
  }
}

export const filesService = {
  getWorkspaceRoot(): string {
    return WORKSPACE_ROOT
  },

  assessPath(targetPath: string, operation: 'read' | 'write' | 'delete'): SafetyAssessment & { resolved: string } {
    const { resolved, outsideWorkspace } = resolveWorkspaceTarget(targetPath)
    return {
      ...assessFileSafety(resolved, outsideWorkspace, operation),
      resolved,
    }
  },

  async list(dirPath = '.'): Promise<WorkspaceFileEntry[]> {
    const { resolved } = resolveWorkspaceTarget(dirPath)
    const entries = await readdir(resolved, { withFileTypes: true })
    const results: WorkspaceFileEntry[] = []

    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue
      const full = resolve(resolved, entry.name)
      const info = await stat(full).catch(() => null)
      results.push({
        name: entry.name,
        path: relative(WORKSPACE_ROOT, full).replaceAll('\\', '/') || entry.name,
        isDirectory: entry.isDirectory(),
        size: info?.isFile() ? info.size : 0,
      })
    }
    return results.sort((a, b) => Number(b.isDirectory) - Number(a.isDirectory) || a.name.localeCompare(b.name))
  },

  async read(filePath: string): Promise<string> {
    const { resolved } = resolveWorkspaceTarget(filePath)
    const content = await readFile(resolved, 'utf8')
    return content.slice(0, 120_000)
  },

  async readRaw(filePath: string): Promise<{ resolved: string; data: Buffer }> {
    const { resolved } = resolveWorkspaceTarget(filePath)
    const data = await readFile(resolved)
    return { resolved, data }
  },

  async write(filePath: string, content: string): Promise<{ path: string; bytes: number }> {
    const { resolved, relativePath } = resolveWorkspaceTarget(filePath)
    await mkdir(dirname(resolved), { recursive: true })
    await writeFile(resolved, content, 'utf8')
    return {
      path: relativePath.replaceAll('\\', '/'),
      bytes: Buffer.byteLength(content, 'utf8'),
    }
  },

  async remove(filePath: string): Promise<{ path: string }> {
    const { resolved, relativePath } = resolveWorkspaceTarget(filePath)
    await rm(resolved, { force: false })
    return { path: relativePath.replaceAll('\\', '/') }
  },
}
