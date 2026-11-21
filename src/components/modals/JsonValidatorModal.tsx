import { useMemo, useState } from 'react'
import { Check, AlertCircle } from 'lucide-react'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { JsonViewer } from '../response/JsonViewer'
import { formatJson } from '../../lib/json'
import { cn } from '../../lib/utils'

type Props = {
  open: boolean
  onClose: () => void
}

export function JsonValidatorModal({ open, onClose }: Props) {
  const [input, setInput] = useState('')

  const result = useMemo(() => {
    if (!input.trim()) return { valid: null as boolean | null, formatted: '', error: '' }
    try {
      JSON.parse(input)
      return {
        valid: true as boolean | null,
        formatted: formatJson(input) ?? input,
        error: '',
      }
    } catch (e) {
      return {
        valid: false as boolean | null,
        formatted: '',
        error: e instanceof Error ? e.message : 'Invalid JSON',
      }
    }
  }, [input])

  const format = () => {
    if (result.valid && result.formatted) setInput(result.formatted)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="JSON validator"
      subtitle="Paste JSON to validate and pretty-print"
      wide
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button variant="secondary" onClick={format} disabled={!result.valid}>
            Format
          </Button>
        </>
      }
    >
      <div className="mb-2 flex items-center gap-2">
        {result.valid === true && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
            <Check className="h-3 w-3" />
            Valid JSON
          </span>
        )}
        {result.valid === false && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-danger">
            <AlertCircle className="h-3 w-3" />
            {result.error}
          </span>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          className={cn(
            'code-area min-h-[280px] w-full resize-none rounded-md border bg-surface-2 p-3 text-text',
            'focus:ring-2 focus:ring-accent/20 focus:outline-none',
            result.valid === false ? 'border-danger/60' : 'border-border focus:border-accent',
          )}
        />
        <div className="min-h-[280px] overflow-auto rounded-md border border-border bg-surface-1">
          {result.valid ? (
            <JsonViewer content={result.formatted} />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-sm text-text-dim">
              Formatted preview appears when JSON is valid
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
