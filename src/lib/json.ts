function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function isJsonContent(text: string, contentType?: string): boolean {
  if (contentType?.includes('application/json') || contentType?.includes('+json')) return true
  const t = text.trim()
  if (!(t.startsWith('{') || t.startsWith('['))) return false
  try {
    JSON.parse(t)
    return true
  } catch {
    return false
  }
}

// Re-indents the source text instead of JSON.stringify(JSON.parse()), which
// would round integers above 2^53. Returns null for invalid JSON.
export function formatJson(text: string, pretty = true): string | null {
  try {
    JSON.parse(text)
  } catch {
    return null
  }

  const indent = '  '
  let out = ''
  let depth = 0
  let i = 0
  const n = text.length
  const newline = () => (pretty ? `\n${indent.repeat(depth)}` : '')

  while (i < n) {
    const ch = text[i]

    if (ch === '"') {
      let j = i + 1
      while (j < n && text[j] !== '"') j += text[j] === '\\' ? 2 : 1
      out += text.slice(i, j + 1)
      i = j + 1
      continue
    }

    if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t') {
      i++
      continue
    }

    if (ch === '{' || ch === '[') {
      const close = ch === '{' ? '}' : ']'
      let k = i + 1
      while (k < n && ' \n\r\t'.includes(text[k])) k++
      if (text[k] === close) {
        out += ch + close
        i = k + 1
        continue
      }
      depth++
      out += ch + newline()
      i++
      continue
    }

    if (ch === '}' || ch === ']') {
      depth--
      out += newline() + ch
    } else if (ch === ',') {
      out += ',' + newline()
    } else if (ch === ':') {
      out += pretty ? ': ' : ':'
    } else {
      out += ch
    }
    i++
  }

  return out
}

type Segment = { text: string; cls?: string }

const TOKEN_RE =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g

export function tokenizeJson(text: string): Segment[] {
  const segments: Segment[] = []
  let last = 0

  for (const m of text.matchAll(TOKEN_RE)) {
    const start = m.index ?? 0
    if (start > last) segments.push({ text: text.slice(last, start) })

    if (m[1] !== undefined) {
      if (m[2] !== undefined) {
        segments.push({ text: m[1], cls: 'text-json-key' })
        segments.push({ text: m[2] })
      } else {
        segments.push({ text: m[1], cls: 'text-json-string' })
      }
    } else if (m[3] !== undefined) {
      segments.push({ text: m[3], cls: m[3] === 'null' ? 'text-json-null' : 'text-json-boolean' })
    } else {
      segments.push({ text: m[0], cls: 'text-json-number' })
    }
    last = start + m[0].length
  }

  if (last < text.length) segments.push({ text: text.slice(last) })
  return segments
}

const MARK_OPEN = '<mark class="rounded-[2px] bg-warning/30 text-inherit">'

function markMatches(text: string, needle: string): { html: string; count: number } {
  const lower = text.toLowerCase()
  let html = ''
  let count = 0
  let from = 0
  let at = lower.indexOf(needle)
  while (at !== -1) {
    html += escapeHtml(text.slice(from, at))
    html += MARK_OPEN + escapeHtml(text.slice(at, at + needle.length)) + '</mark>'
    count++
    from = at + needle.length
    at = lower.indexOf(needle, from)
  }
  return { html: html + escapeHtml(text.slice(from)), count }
}

export function segmentsToHtml(
  segments: Segment[],
  query = '',
): { html: string; matches: number } {
  const needle = query.trim().toLowerCase()
  let matches = 0

  const html = segments
    .map((seg) => {
      let inner: string
      if (needle) {
        const marked = markMatches(seg.text, needle)
        matches += marked.count
        inner = marked.html
      } else {
        inner = escapeHtml(seg.text)
      }
      return seg.cls ? `<span class="${seg.cls}">${inner}</span>` : inner
    })
    .join('')

  return { html, matches }
}
