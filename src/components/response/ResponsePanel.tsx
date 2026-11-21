import { Check, Copy, Search, WrapText } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import type { ResponseData, ResponseTab } from '../../types'
import { isJsonContent } from '../../lib/json'
import { cn, copyText, formatBytes, formatDuration, statusClass } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Segmented } from '../ui/Segmented'
import { Tabs } from '../ui/Tabs'
import { JsonViewer } from './JsonViewer'

type Props = {
  response: ResponseData | null
  loading: boolean
  activeTab: ResponseTab
  onTabChange: (tab: ResponseTab) => void
  onCancel?: () => void
}

export function ResponsePanel({
  response,
  loading,
  activeTab,
  onTabChange,
  onCancel,
}: Props) {
  const [copied, setCopied] = useState(false)
  const [pretty, setPretty] = useState(true)
  const [wrap, setWrap] = useState(true)
  const [query, setQuery] = useState('')

  const copyBody = async () => {
    if (!response || !(await copyText(response.body))) return
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const canPretty =
    !!response && !response.error && isJsonContent(response.body, response.contentType)

  return (
    <div className="flex h-full flex-col bg-surface-0">
      <div className="flex h-10 shrink-0 items-center gap-3 px-4">
        <span className="text-[13px] font-semibold text-text">Response</span>

        {response && !loading && (
          <div className="ml-auto flex items-center gap-2.5 text-xs text-text-muted tabular-nums">
            <span
              className={cn(
                'rounded px-1.5 py-0.5 font-mono text-[11.5px] font-semibold',
                statusClass(response.status),
              )}
            >
              {response.error
                ? response.statusText
                : `${response.status} ${response.statusText}`}
            </span>
            <span>{formatDuration(response.duration)}</span>
            {!response.error && (
              <>
                <span className="text-text-dim">·</span>
                <span>{formatBytes(response.size)}</span>
              </>
            )}
          </div>
        )}
      </div>

      {loading && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <div className="flex items-center gap-2.5 text-[13px] text-text-muted">
            <span className="font-mono text-text-dim">…</span>
            Sending
          </div>
          {onCancel && (
            <Button variant="ghost" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
      )}

      {!loading && !response && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-[13px] text-text-dim">
          <p>No response yet</p>
          <p className="flex items-center gap-1 text-xs">
            Press <span className="kbd">Ctrl</span>
            <span className="kbd">Enter</span> to send
          </p>
        </div>
      )}

      {!loading && response && (
        <>
          <div className="flex items-center justify-between gap-2 border-b border-border pr-3">
            <Tabs
              tabs={[
                { id: 'body' as const, label: 'Body' },
                {
                  id: 'headers' as const,
                  label: 'Headers',
                  badge: Object.keys(response.headers).length || undefined,
                },
              ]}
              active={activeTab}
              onChange={onTabChange}
              className="border-b-0 px-2.5"
            />
            {activeTab === 'body' && (
              <div className="flex min-w-0 items-center gap-1.5">
                {!response.error && response.body && (
                  <div className="relative hidden w-44 md:block">
                    <Search className="pointer-events-none absolute top-1/2 left-2 h-3 w-3 -translate-y-1/2 text-text-dim" />
                    <Input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Find"
                      className="h-6 pl-6.5 text-xs"
                    />
                  </div>
                )}
                {canPretty && (
                  <Segmented
                    size="sm"
                    value={pretty ? 'pretty' : 'raw'}
                    onChange={(v) => setPretty(v === 'pretty')}
                    options={[
                      { id: 'pretty', label: 'Pretty' },
                      { id: 'raw', label: 'Raw' },
                    ]}
                  />
                )}
                <IconToggle
                  label="Wrap lines"
                  active={wrap}
                  onClick={() => setWrap((w) => !w)}
                >
                  <WrapText className="h-3.5 w-3.5" />
                </IconToggle>
                {response.body && (
                  <IconToggle label={copied ? 'Copied' : 'Copy body'} onClick={copyBody}>
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-success" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </IconToggle>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-auto">
            {activeTab === 'body' && (
              <JsonViewer
                content={response.body}
                contentType={response.contentType}
                error={response.error}
                pretty={pretty}
                wrap={wrap}
                highlightQuery={query}
              />
            )}
            {activeTab === 'headers' && (
              <div className="px-4 py-2">
                {Object.keys(response.headers).length === 0 ? (
                  <p className="py-2 text-[13px] text-text-dim">No response headers</p>
                ) : (
                  <table className="w-full text-left">
                    <tbody>
                      {Object.entries(response.headers).map(([key, value]) => (
                        <tr key={key} className="border-b border-border last:border-0">
                          <td className="w-[38%] py-1.5 pr-4 align-top font-mono text-[12px] text-text-muted">
                            {key}
                          </td>
                          <td className="py-1.5 font-mono text-[12px] break-all text-text">
                            {value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function IconToggle({
  children,
  label,
  active,
  onClick,
}: {
  children: ReactNode
  label: string
  active?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onClick}
      className={cn(
        'flex h-6 w-6 items-center justify-center rounded-md transition-colors duration-100',
        active
          ? 'bg-surface-3 text-text'
          : 'text-text-dim hover:bg-surface-3 hover:text-text',
      )}
    >
      {children}
    </button>
  )
}
