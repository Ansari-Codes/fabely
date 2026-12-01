import { execFile, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { isAbsolute, resolve } from 'node:path'
import { promisify } from 'node:util'
import { assessUrlSafety } from '@/Utils/tools/safety.js'

const execFileAsync = promisify(execFile)

export type ShellKind = 'powershell' | 'node' | 'python'

export type WebSearchResult = {
  title: string
  url: string
  snippet: string
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
}

function extractDuckDuckGoUrl(rawHref: string): string {
  const decoded = decodeHtmlEntities(rawHref)
  try {
    const full = decoded.startsWith('//') ? `https:${decoded}` : decoded
    const parsed = new URL(full, 'https://duckduckgo.com')
    const uddg = parsed.searchParams.get('uddg')
    return uddg || full
  } catch {
    return decoded
  }
}

export const executionService = {
  async runCommand(command: string, shell: ShellKind = 'powershell'): Promise<string> {
    const cwd = process.cwd()
    const timeout = 25_000
    const maxBuffer = 1024 * 1024

    if (shell === 'node') {
      const result = await execFileAsync(process.execPath, ['-e', command], { cwd, timeout, maxBuffer })
      return `${result.stdout}${result.stderr}`.trim() || '(no output)'
    }

    if (shell === 'python') {
      const pyBin = process.platform === 'win32' ? 'python' : 'python3'
      const result = await execFileAsync(pyBin, ['-c', command], { cwd, timeout, maxBuffer })
      return `${result.stdout}${result.stderr}`.trim() || '(no output)'
    }

    if (process.platform === 'win32') {
      const result = await execFileAsync(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-Command', command],
        { cwd, timeout, maxBuffer },
      )
      return `${result.stdout}${result.stderr}`.trim() || '(no output)'
    }

    const result = await execFileAsync('sh', ['-lc', command], { cwd, timeout, maxBuffer })
    return `${result.stdout}${result.stderr}`.trim() || '(no output)'
  },

  async webSearch(query: string, maxResults = 6): Promise<WebSearchResult[]> {
    const cleanQuery = query.trim()
    if (!cleanQuery) throw new Error('Search query cannot be empty')

    const endpoint = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(cleanQuery)}`
    const response = await fetch(endpoint, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(12_000),
    })

    if (!response.ok) {
      throw new Error(`Search provider returned ${response.status}`)
    }

    const html = await response.text()
    const results: WebSearchResult[] = []
    const linkPattern = /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi
    const snippetPattern = /<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<div[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/div>/gi

    const links: Array<{ url: string; title: string }> = []
    for (const match of html.matchAll(linkPattern)) {
      const url = extractDuckDuckGoUrl(match[1])
      const title = stripTags(match[2])
      if (url && title) links.push({ url, title })
    }

    const snippets: string[] = []
    for (const match of html.matchAll(snippetPattern)) {
      snippets.push(stripTags(match[1] || match[2] || ''))
    }

    for (let i = 0; i < Math.min(links.length, maxResults); i++) {
      results.push({
        title: links[i].title,
        url: links[i].url,
        snippet: snippets[i] || '',
      })
    }

    if (results.length > 0) return results

    // Fallback to DuckDuckGo Instant Answer JSON API
    const iaResponse = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(cleanQuery)}&format=json&no_html=1&skip_disambig=1`,
      { signal: AbortSignal.timeout(8_000) },
    )
    if (iaResponse.ok) {
      const data = (await iaResponse.json()) as {
        AbstractText?: string
        AbstractURL?: string
        Heading?: string
        RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>
      }
      if (data.AbstractText && data.AbstractURL) {
        results.push({
          title: data.Heading || cleanQuery,
          url: data.AbstractURL,
          snippet: data.AbstractText,
        })
      }
      for (const topic of data.RelatedTopics || []) {
        if (results.length >= maxResults) break
        if (topic.Text && topic.FirstURL) {
          results.push({
            title: topic.Text.split(' - ')[0] || topic.FirstURL,
            url: topic.FirstURL,
            snippet: topic.Text,
          })
        }
      }
    }
    return results
  },

  async fetchUrl(rawUrl: string): Promise<{ url: string; title: string; content: string }> {
    const check = assessUrlSafety(rawUrl)
    if (!check.valid) throw new Error(check.reason || 'Invalid URL')

    const response = await fetch(rawUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Fabely/1.0)',
      },
      signal: AbortSignal.timeout(15_000),
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while fetching ${rawUrl}`)
    }

    const contentType = response.headers.get('content-type') || ''
    const raw = await response.text()
    if (!contentType.includes('html')) {
      return { url: rawUrl, title: rawUrl, content: raw.slice(0, 24_000) }
    }

    const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    const title = titleMatch ? stripTags(titleMatch[1]) : rawUrl
    const bodyOnly = raw
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    const text = stripTags(bodyOnly).slice(0, 24_000)
    return { url: rawUrl, title, content: text }
  },

  async openBrowser(target: string): Promise<{ opened: string }> {
    const clean = target.trim()
    if (!clean) throw new Error('A URL or local file path is required')

    let targetToOpen = clean
    if (!/^https?:\/\//i.test(clean)) {
      const resolved = isAbsolute(clean) ? resolve(clean) : resolve(process.cwd(), clean)
      if (!existsSync(resolved)) {
        throw new Error(`Local file not found: ${clean}`)
      }
      targetToOpen = resolved
    }

    if (process.platform === 'win32') {
      const child = spawn('cmd.exe', ['/c', 'start', '', targetToOpen], {
        detached: true,
        stdio: 'ignore',
      })
      child.unref()
    } else if (process.platform === 'darwin') {
      const child = spawn('open', [targetToOpen], { detached: true, stdio: 'ignore' })
      child.unref()
    } else {
      const child = spawn('xdg-open', [targetToOpen], { detached: true, stdio: 'ignore' })
      child.unref()
    }

    return { opened: targetToOpen }
  },
}
