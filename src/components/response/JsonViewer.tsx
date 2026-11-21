import { useMemo } from 'react'
import { formatJson, isJsonContent, segmentsToHtml, tokenizeJson } from '../../lib/json'

type Props = {
  content: string
  contentType?: string
  error?: boolean
  pretty?: boolean
  wrap?: boolean
  highlightQuery?: string
}

export function JsonViewer({
  content,
  contentType,
  error,
  pretty = true,
  wrap = true,
  highlightQuery = '',
}: Props) {
  const asJson = !error && isJsonContent(content, contentType)

  const display = useMemo(() => {
    if (!content) return ''
    if (!asJson) return content
    return formatJson(content, pretty) ?? content
  }, [content, asJson, pretty])

  const html = useMemo(() => {
    if (!display) return '<span class="text-text-dim">(empty)</span>'
    const segments =
      asJson && display.length < 1_000_000 ? tokenizeJson(display) : [{ text: display }]
    return segmentsToHtml(segments, highlightQuery).html
  }, [display, asJson, highlightQuery])

  return (
    <pre
      className={`code-area m-0 overflow-auto px-4 py-3 ${
        wrap ? 'break-words whitespace-pre-wrap' : 'whitespace-pre'
      } ${error ? 'text-danger' : 'text-text'}`}
    >
      <code dangerouslySetInnerHTML={{ __html: html }} />
    </pre>
  )
}
