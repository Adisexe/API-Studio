import { useEffect, useMemo } from 'react'
import { ChevronDown, Send, Square } from 'lucide-react'
import type {
  ApiRequest,
  AuthConfig,
  Environment,
  HttpMethod,
  KeyValuePair,
  RequestBody,
  RequestTab,
} from '../../types'
import { describeRequest } from '../../lib/http/buildRequest'
import { getEnabledVariables } from '../../lib/http/variables'
import { cn, METHOD_COLORS } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Tabs } from '../ui/Tabs'
import { KeyValueEditor } from '../ui/KeyValueEditor'
import { AuthEditor } from './AuthEditor'
import { BodyEditor } from './BodyEditor'

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

const BODY_BADGE: Record<RequestBody['type'], string | undefined> = {
  none: undefined,
  json: 'JSON',
  raw: 'raw',
  'form-data': 'form',
  'x-www-form-urlencoded': 'urlenc',
}

const AUTH_BADGE: Record<AuthConfig['type'], string | undefined> = {
  none: undefined,
  bearer: 'Bearer',
  basic: 'Basic',
  apiKey: 'key',
}

type Props = {
  request: ApiRequest
  environment?: Environment
  sending: boolean
  useCorsProxy: boolean
  activeTab: RequestTab
  onTabChange: (tab: RequestTab) => void
  onChange: (patch: Partial<ApiRequest>) => void
  onSend: () => void
  onCancel?: () => void
  onToggleProxy: (value: boolean) => void
}

export function RequestBuilder({
  request,
  environment,
  sending,
  useCorsProxy,
  activeTab,
  onTabChange,
  onChange,
  onSend,
  onCancel,
  onToggleProxy,
}: Props) {
  const enabledParams = request.params.filter((p) => p.enabled && p.key).length
  const enabledHeaders = request.headers.filter((h) => h.enabled && h.key).length

  const resolvedPreview = useMemo(
    () => describeRequest(request, getEnabledVariables(environment)).url || null,
    [request, environment],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (document.querySelector('[role="dialog"]')) return
        e.preventDefault()
        if (!sending && request.url.trim()) onSend()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onSend, sending, request.url])

  const showResolved =
    resolvedPreview &&
    resolvedPreview !== request.url.trim() &&
    request.url.includes('{{')

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-4 pt-3">
        <input
          value={request.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="Untitled request"
          className="-ml-1.5 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-0.5 text-[15px] font-semibold text-text placeholder:text-text-dim hover:border-border focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none"
        />
        <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs text-text-muted select-none hover:text-text">
          <input
            type="checkbox"
            checked={useCorsProxy}
            onChange={(e) => onToggleProxy(e.target.checked)}
            className="accent-accent"
          />
          CORS proxy
        </label>
      </div>

      <div className="flex items-center gap-2 px-4 pt-2.5">
        <div className="flex h-9 min-w-0 flex-1 items-stretch rounded-md border border-border bg-surface-2 transition-[border-color,box-shadow] duration-100 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 hover:border-border-strong">
          <div className="relative flex shrink-0 items-center border-r border-border">
            <select
              value={request.method}
              onChange={(e) => onChange({ method: e.target.value as HttpMethod })}
              aria-label="HTTP method"
              className={cn(
                'h-full cursor-pointer appearance-none rounded-l-md bg-transparent pr-7 pl-3',
                'font-mono text-xs font-semibold focus:outline-none',
                METHOD_COLORS[request.method],
              )}
            >
              {METHODS.map((m) => (
                <option key={m} value={m} className="bg-surface-2 text-text">
                  {m}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-text-dim" />
          </div>
          <input
            value={request.url}
            onChange={(e) => onChange({ url: e.target.value })}
            placeholder="https://api.example.com/users"
            spellCheck={false}
            aria-label="Request URL"
            className="min-w-0 flex-1 bg-transparent px-3 font-mono text-[12.5px] text-text placeholder:text-text-dim focus:outline-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !sending) onSend()
            }}
          />
        </div>

        {sending ? (
          <Button variant="secondary" size="lg" onClick={onCancel} className="min-w-[92px]">
            <Square className="h-3 w-3 fill-current" />
            Cancel
          </Button>
        ) : (
          <Button
            variant="primary"
            size="lg"
            onClick={onSend}
            disabled={!request.url.trim()}
            title="Send (Ctrl+Enter)"
            className="min-w-[92px]"
          >
            <Send className="h-3.5 w-3.5" />
            Send
          </Button>
        )}
      </div>

      {showResolved && (
        <div className="truncate px-4 pt-1.5 font-mono text-[11px] text-text-dim">
          <span className="font-sans">Resolves to </span>
          {resolvedPreview}
        </div>
      )}

      <Tabs
        tabs={[
          { id: 'params' as const, label: 'Params', badge: enabledParams || undefined },
          { id: 'headers' as const, label: 'Headers', badge: enabledHeaders || undefined },
          {
            id: 'body' as const,
            label: 'Body',
            badge: BODY_BADGE[request.body.type],
          },
          {
            id: 'auth' as const,
            label: 'Auth',
            badge: AUTH_BADGE[request.auth.type],
          },
        ]}
        active={activeTab}
        onChange={onTabChange}
        className="mt-2 px-2.5"
      />

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {activeTab === 'params' && (
          <KeyValueEditor
            pairs={request.params}
            onChange={(params: KeyValuePair[]) => onChange({ params })}
            keyPlaceholder="Parameter"
            valuePlaceholder="Value"
          />
        )}
        {activeTab === 'headers' && (
          <KeyValueEditor
            pairs={request.headers}
            onChange={(headers: KeyValuePair[]) => onChange({ headers })}
            keyPlaceholder="Header"
            valuePlaceholder="Value"
          />
        )}
        {activeTab === 'body' && (
          <BodyEditor
            body={request.body}
            method={request.method}
            onChange={(body: RequestBody) => onChange({ body })}
          />
        )}
        {activeTab === 'auth' && (
          <AuthEditor
            auth={request.auth}
            onChange={(auth: AuthConfig) => onChange({ auth })}
          />
        )}
      </div>
    </div>
  )
}
