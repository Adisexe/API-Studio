import type { AuthConfig, AuthType } from '../../types'
import { Input } from '../ui/Input'
import { Segmented } from '../ui/Segmented'

const AUTH_TYPES: { id: AuthType; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'bearer', label: 'Bearer' },
  { id: 'basic', label: 'Basic' },
  { id: 'apiKey', label: 'API key' },
]

type Props = {
  auth: AuthConfig
  onChange: (auth: AuthConfig) => void
}

export function AuthEditor({ auth, onChange }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Segmented
          value={auth.type}
          onChange={(type) => onChange({ ...auth, type })}
          options={AUTH_TYPES}
        />
      </div>

      {auth.type === 'bearer' && (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-text-muted">Token</label>
          <Input
            mono
            type="password"
            value={auth.bearerToken ?? ''}
            onChange={(e) => onChange({ ...auth, bearerToken: e.target.value })}
            placeholder="{{token}}"
          />
          <p className="text-[11px] text-text-dim">
            Sent as <code className="font-mono text-text-muted">Authorization: Bearer &lt;token&gt;</code>
          </p>
        </div>
      )}

      {auth.type === 'basic' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-text-muted">Username</label>
            <Input
              mono
              value={auth.basicUsername ?? ''}
              onChange={(e) => onChange({ ...auth, basicUsername: e.target.value })}
              placeholder="username"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-text-muted">Password</label>
            <Input
              mono
              type="password"
              value={auth.basicPassword ?? ''}
              onChange={(e) => onChange({ ...auth, basicPassword: e.target.value })}
              placeholder="password"
            />
          </div>
        </div>
      )}

      {auth.type === 'apiKey' && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-text-muted">Key</label>
            <Input
              mono
              value={auth.apiKeyName ?? ''}
              onChange={(e) => onChange({ ...auth, apiKeyName: e.target.value })}
              placeholder="X-API-Key"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-text-muted">Value</label>
            <Input
              mono
              value={auth.apiKeyValue ?? ''}
              onChange={(e) => onChange({ ...auth, apiKeyValue: e.target.value })}
              placeholder="{{apiKey}}"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-text-muted">Add to</label>
            <select
              value={auth.apiKeyIn ?? 'header'}
              onChange={(e) =>
                onChange({ ...auth, apiKeyIn: e.target.value as 'header' | 'query' })
              }
              className="h-8 rounded-md border border-border bg-surface-2 px-2 text-[13px] text-text hover:border-border-strong focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none"
            >
              <option value="header">Header</option>
              <option value="query">Query string</option>
            </select>
          </div>
        </div>
      )}

    </div>
  )
}
