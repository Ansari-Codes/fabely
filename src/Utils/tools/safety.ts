export type RiskLevel = 'safe' | 'moderate' | 'restricted'

export type SafetyAssessment = {
  risk: RiskLevel
  reason?: string
}

export const SAFE_READ_ONLY_COMMANDS = [
  'Get-Location',
  'Get-ChildItem',
  'node --version',
  'python --version',
  'git status --short',
] as const

const RESTRICTED_COMMAND_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\b(rm\s+-[rf]*r|rmdir\s+\/s|del\s+\/[sfq]|erase\s+\/[sfq])/i, reason: 'Recursive or forced file deletion' },
  { pattern: /\bRemove-Item\b[^;\n]*(-Recurse|-Force)/i, reason: 'Recursive or forced PowerShell deletion' },
  { pattern: /\b(format|diskpart|bcdedit|cipher\s+\/w|mkfs|dd\s+if=)\b/i, reason: 'Disk or system partition modification' },
  { pattern: /\b(shutdown|restart-computer|stop-computer|taskkill\s+\/f)\b/i, reason: 'System power or forced process termination' },
  { pattern: /\b(reg\s+(delete|add)|Set-ExecutionPolicy|net\s+user|icacls|chmod\s+777)\b/i, reason: 'Registry, permission, or account modification' },
  { pattern: /\b(Invoke-Expression|iex)\b|\|\s*(sh|bash|pwsh|powershell)\b/i, reason: 'Remote or dynamic shell code evaluation' },
  { pattern: /\bgit\s+push\b[^;\n]*(--force|-f)\b|\bgit\s+reset\s+--hard\b/i, reason: 'Destructive Git history or remote overwrite' },
  { pattern: /(\.ssh|\.aws|\.gnupg|id_rsa|credentials|\.env\b)/i, reason: 'Access to sensitive credentials or environment secrets' },
  { pattern: /\b(sudo|runas)\b/i, reason: 'Elevated privilege execution' },
]

const SAFE_COMMAND_PATTERNS: RegExp[] = [
  /^(Get-Location|Get-ChildItem|pwd|ls|dir|whoami)$/i,
  /^(node|npm|python|python3|git)\s+--version$/i,
  /^git\s+(status|log\s+-n\s+\d+|branch|diff)(\s+--short)?$/i,
]

export function assessCommandSafety(command: string): SafetyAssessment {
  const trimmed = command.trim()
  if (!trimmed) {
    return { risk: 'restricted', reason: 'Empty command' }
  }
  for (const rule of RESTRICTED_COMMAND_PATTERNS) {
    if (rule.pattern.test(trimmed)) {
      return { risk: 'restricted', reason: rule.reason }
    }
  }
  for (const safe of SAFE_COMMAND_PATTERNS) {
    if (safe.test(trimmed)) {
      return { risk: 'safe' }
    }
  }
  return { risk: 'moderate' }
}

const SENSITIVE_FILE_RE = /(^|[\\/])(\.env(\..+)?|id_rsa|id_ed25519|.*\.pem|.*\.key|credentials\.json)$/i

export function assessFileSafety(
  resolvedPath: string,
  outsideWorkspace: boolean,
  operation: 'read' | 'write' | 'delete',
): SafetyAssessment {
  if (operation === 'delete') {
    return {
      risk: 'restricted',
      reason: outsideWorkspace
        ? 'Deleting a path outside the workspace'
        : 'File deletion always requires explicit approval',
    }
  }
  if (SENSITIVE_FILE_RE.test(resolvedPath)) {
    return { risk: 'restricted', reason: 'Accessing sensitive credential or environment file' }
  }
  if (outsideWorkspace) {
    return {
      risk: 'restricted',
      reason: `${operation === 'write' ? 'Writing' : 'Reading'} outside the workspace directory`,
    }
  }
  return { risk: operation === 'read' ? 'safe' : 'moderate' }
}

export function assessUrlSafety(rawUrl: string): { valid: boolean } & SafetyAssessment {
  try {
    const parsed = new URL(rawUrl)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, risk: 'restricted', reason: 'Only http:// and https:// URLs are allowed' }
    }
    const host = parsed.hostname.toLowerCase()
    if (
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return { valid: true, risk: 'restricted', reason: 'Private or link-local network URL' }
    }
    return { valid: true, risk: 'moderate' }
  } catch {
    return { valid: false, risk: 'restricted', reason: 'Invalid URL format' }
  }
}
