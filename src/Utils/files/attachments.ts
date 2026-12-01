import type { AttachmentKind } from '@/Utils/general/types.js'

export const MAX_TEXT_ATTACHMENT_BYTES = 2 * 1024 * 1024
export const MAX_MEDIA_ATTACHMENT_BYTES = 10 * 1024 * 1024

export const ACCEPTED_ATTACHMENT_TYPES =
  '.txt,.md,.csv,.json,.xml,.yaml,.yml,.log,.ts,.tsx,.js,.jsx,.py,.html,.css,.sql,.png,.jpg,.jpeg,.webp,.gif,.svg,.pdf,.zip,.bin,text/*,image/*'

const TEXT_EXTENSION_RE = /\.(md|txt|csv|json|xml|yaml|yml|log|ts|tsx|js|jsx|py|html|css|sql|ini|toml|env|sh|ps1)$/i
const IMAGE_EXTENSION_RE = /\.(png|jpe?g|webp|gif|bmp|svg|ico|avif)$/i

export function detectAttachmentKind(file: { name: string; type: string }): AttachmentKind {
  if (file.type.startsWith('image/') || IMAGE_EXTENSION_RE.test(file.name)) {
    return 'image'
  }
  if (file.type.startsWith('text/') || TEXT_EXTENSION_RE.test(file.name) || file.type === 'application/json') {
    return 'text'
  }
  return 'binary'
}

export function validateAttachment(
  file: { name: string; type: string; size: number },
  options: { allowImages: boolean },
): string | null {
  const kind = detectAttachmentKind(file)
  if (kind === 'image' && !options.allowImages) {
    return `${file.name} cannot be sent because the selected model does not support images`
  }
  const limit = kind === 'text' ? MAX_TEXT_ATTACHMENT_BYTES : MAX_MEDIA_ATTACHMENT_BYTES
  if (file.size > limit) {
    const mb = Math.round(limit / (1024 * 1024))
    return `${file.name} exceeds the ${mb} MB limit`
  }
  return null
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
