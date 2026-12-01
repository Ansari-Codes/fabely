import { escapeHtml } from '@/Utils/general/format.js'

const KEYWORDS = new Set([
  'as',
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'def',
  'default',
  'else',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'from',
  'function',
  'if',
  'import',
  'in',
  'interface',
  'let',
  'new',
  'null',
  'return',
  'switch',
  'throw',
  'true',
  'try',
  'type',
  'typeof',
  'undefined',
  'var',
  'while',
])

const TOKEN_PATTERN =
  /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/[^\n]*|#[^\n]*|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b)/g

export function highlightCode(rawCode: string): string {
  let result = ''
  let lastIndex = 0

  for (const match of rawCode.matchAll(TOKEN_PATTERN)) {
    const token = match[0]
    const start = match.index ?? 0
    if (start > lastIndex) {
      result += escapeHtml(rawCode.slice(lastIndex, start))
    }

    let style = ''
    if (/^(["'`])/.test(token)) style = 'syntax-string'
    else if (/^(\/\/|#)/.test(token)) style = 'syntax-comment'
    else if (/^\d/.test(token)) style = 'syntax-number'
    else if (KEYWORDS.has(token)) style = 'syntax-keyword'

    const safeToken = escapeHtml(token)
    result += style ? `<span class="${style}">${safeToken}</span>` : safeToken
    lastIndex = start + token.length
  }

  if (lastIndex < rawCode.length) {
    result += escapeHtml(rawCode.slice(lastIndex))
  }
  return result
}

function sanitizeHref(rawUrl: string): string {
  const trimmed = rawUrl.trim()
  if (/^(https?:\/\/|\/api\/files\/raw\?)/i.test(trimmed)) {
    return trimmed
  }
  return '#'
}

function renderInline(raw: string): string {
  const inlineCodeTokens: string[] = []
  const withCodePlaceholders = raw.replace(/`([^`\n]+)`/g, (_m: string, code: string) => {
    const idx = inlineCodeTokens.length
    inlineCodeTokens.push(`<code class="inline-code">${escapeHtml(code)}</code>`)
    return `@@INLINE_CODE_${idx}@@`
  })

  let text = escapeHtml(withCodePlaceholders)
    .replace(
      /!\[([^\]]*)\]\(([^)\s]+)\)/g,
      (_m: string, alt: string, src: string) =>
        `<img class="md-image" src="${sanitizeHref(src)}" alt="${alt}" loading="lazy" />`,
    )
    .replace(
      /\[([^\]]+)\]\(([^)\s]+)\)/g,
      (_m: string, label: string, href: string) =>
        `<a href="${sanitizeHref(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`,
    )
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/~~(.+?)~~/g, '<del>$1</del>')

  return text.replace(
    /@@INLINE_CODE_(\d+)@@/g,
    (_m: string, idx: string) => inlineCodeTokens[Number(idx)] ?? '',
  )
}

function parseTable(lines: string[], startIndex: number): { html: string; nextIndex: number } | null {
  if (startIndex + 1 >= lines.length) return null
  const headerLine = lines[startIndex].trim()
  const sepLine = lines[startIndex + 1].trim()
  if (!headerLine.includes('|') || !/^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(sepLine)) {
    return null
  }

  const splitRow = (row: string) =>
    row
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim())

  const headers = splitRow(headerLine)
  const alignments = splitRow(sepLine).map((cell) => {
    if (cell.startsWith(':') && cell.endsWith(':')) return 'center'
    if (cell.endsWith(':')) return 'right'
    return 'left'
  })

  let idx = startIndex + 2
  const rows: string[][] = []
  while (idx < lines.length && lines[idx].trim().includes('|') && lines[idx].trim() !== '') {
    rows.push(splitRow(lines[idx].trim()))
    idx++
  }

  const ths = headers
    .map((h, col) => `<th style="text-align:${alignments[col] || 'left'}">${renderInline(h)}</th>`)
    .join('')
  const trs = rows
    .map(
      (row) =>
        `<tr>${headers
          .map(
            (_h, col) =>
              `<td style="text-align:${alignments[col] || 'left'}">${renderInline(row[col] ?? '')}</td>`,
          )
          .join('')}</tr>`,
    )
    .join('')

  return {
    html: `<div class="md-table-wrap"><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`,
    nextIndex: idx,
  }
}

export function renderMarkdown(source: string): string {
  const normalized = source.replace(/\r\n/g, '\n')
  const codeBlocks: string[] = []

  const withPlaceholders = normalized.replace(
    /```([\w.+-]*)\n([\s\S]*?)```/g,
    (_match: string, language: string, code: string) => {
      const id = `code-${codeBlocks.length}`
      const cleanLang = escapeHtml(language || 'text')
      const cleanCode = highlightCode(code.replace(/\n$/, ''))
      codeBlocks.push(
        `<div class="code-frame"><div class="code-top"><span>${cleanLang}</span><button type="button" class="copy-code" data-code="${id}">Copy code</button></div><pre><code id="${id}" class="language-${cleanLang}">${cleanCode}</code></pre></div>`,
      )
      return `\n@@CODE_BLOCK_${codeBlocks.length - 1}@@\n`
    },
  )

  const lines = withPlaceholders.split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    const codeMatch = trimmed.match(/^@@CODE_BLOCK_(\d+)@@$/)
    if (codeMatch) {
      out.push(codeBlocks[Number(codeMatch[1])] ?? '')
      i++
      continue
    }

    if (/^(\*{3,}|-{3,}|_{3,})$/.test(trimmed)) {
      out.push('<hr />')
      i++
      continue
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/)
    if (headingMatch) {
      const level = headingMatch[1].length
      out.push(`<h${level}>${renderInline(headingMatch[2])}</h${level}>`)
      i++
      continue
    }

    const table = parseTable(lines, i)
    if (table) {
      out.push(table.html)
      i = table.nextIndex
      continue
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      out.push(`<blockquote>${quoteLines.map((q) => renderInline(q)).join('<br />')}</blockquote>`)
      continue
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const rawItem = lines[i].trim().replace(/^[-*]\s+/, '')
        const taskMatch = rawItem.match(/^\[( |x|X)\]\s+(.*)$/)
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === 'x'
          items.push(
            `<li class="task-item"><input type="checkbox" disabled ${checked ? 'checked' : ''} /><span>${renderInline(taskMatch[2])}</span></li>`,
          )
        } else {
          items.push(`<li>${renderInline(rawItem)}</li>`)
        }
        i++
      }
      out.push(`<ul>${items.join('')}</ul>`)
      continue
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const rawItem = lines[i].trim().replace(/^\d+\.\s+/, '')
        items.push(`<li>${renderInline(rawItem)}</li>`)
        i++
      }
      out.push(`<ol>${items.join('')}</ol>`)
      continue
    }

    const paraLines: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,6}\s|>|[-*]\s|\d+\.\s|@@CODE_BLOCK_\d+@@$|(\*{3,}|-{3,}|_{3,})$)/.test(lines[i].trim())
    ) {
      if (parseTable(lines, i)) break
      paraLines.push(renderInline(lines[i]))
      i++
    }
    if (paraLines.length) {
      out.push(`<p>${paraLines.join('<br />')}</p>`)
    }
  }

  return out.join('')
}
