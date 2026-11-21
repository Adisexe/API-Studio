import { Check, Copy } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { ApiRequest, CodeGenTarget, Environment } from '../../types'
import { generateCode } from '../../lib/codegen'
import { describeRequest } from '../../lib/http/buildRequest'
import { getEnabledVariables } from '../../lib/http/variables'
import { copyText } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { Segmented } from '../ui/Segmented'

type Props = {
  open: boolean
  onClose: () => void
  request: ApiRequest | null
  environment?: Environment
}

const TARGETS: { id: CodeGenTarget; label: string }[] = [
  { id: 'fetch', label: 'fetch' },
  { id: 'axios', label: 'Axios' },
  { id: 'curl', label: 'cURL' },
]

export function CodeGenModal({ open, onClose, request, environment }: Props) {
  const [target, setTarget] = useState<CodeGenTarget>('fetch')
  const [copied, setCopied] = useState(false)
  const [resolveEnv, setResolveEnv] = useState(true)

  const code = useMemo(() => {
    if (!request) return ''
    const variables = resolveEnv ? getEnabledVariables(environment) : {}
    return generateCode(describeRequest(request, variables), request.body.type, target)
  }, [request, target, environment, resolveEnv])

  const copy = async () => {
    if (!(await copyText(code))) return
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Code"
      wide
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" onClick={copy} disabled={!code}>
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </Button>
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Segmented value={target} onChange={setTarget} options={TARGETS} />
        <label className="ml-auto flex items-center gap-2 text-xs text-text-muted">
          <input
            type="checkbox"
            checked={resolveEnv}
            onChange={(e) => setResolveEnv(e.target.checked)}
            className="accent-accent"
          />
          Fill in variables from {environment?.name ?? 'environment'}
        </label>
      </div>
      <pre className="code-area max-h-[420px] overflow-auto rounded-md border border-border bg-surface-1 p-4 text-text">
        <code>{code}</code>
      </pre>
    </Modal>
  )
}
