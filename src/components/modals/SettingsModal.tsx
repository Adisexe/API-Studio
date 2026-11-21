import { useState } from 'react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { useStudioStore } from '../../store'

type Props = {
  open: boolean
  onClose: () => void
}

export function SettingsModal({ open, onClose }: Props) {
  const useCorsProxy = useStudioStore((s) => s.useCorsProxy)
  const historyLimit = useStudioStore((s) => s.historyLimit)
  const historyCount = useStudioStore((s) => s.history.length)
  const setUseCorsProxy = useStudioStore((s) => s.setUseCorsProxy)
  const setHistoryLimit = useStudioStore((s) => s.setHistoryLimit)
  const clearHistory = useStudioStore((s) => s.clearHistory)
  const resetWorkspace = useStudioStore((s) => s.resetWorkspace)
  const [limitDraft, setLimitDraft] = useState<string | null>(null)

  const commitLimit = () => {
    if (limitDraft === null) return
    const n = Math.round(Number(limitDraft))
    if (Number.isFinite(n) && n > 0) setHistoryLimit(Math.min(500, Math.max(10, n)))
    setLimitDraft(null)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Settings"
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-5">
        <section className="space-y-2">
          <h3 className="text-sm font-medium text-text">CORS proxy</h3>
          <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border bg-surface-1 px-3 py-2.5 hover:border-border-strong">
            <input
              type="checkbox"
              checked={useCorsProxy}
              onChange={(e) => setUseCorsProxy(e.target.checked)}
              className="mt-0.5 accent-accent"
            />
            <span>
              <span className="block text-sm text-text">Send requests through the proxy</span>
              <span className="mt-0.5 block text-xs text-text-dim">
                For APIs that don't allow browser requests. The request goes from this app's server
                instead of your browser, so localhost and private network addresses won't work.
              </span>
            </span>
          </label>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-medium text-text">History</h3>
          <div className="flex items-center gap-3">
            <label htmlFor="history-limit" className="text-sm text-text-muted">
              Keep last
            </label>
            <Input
              id="history-limit"
              type="number"
              min={10}
              max={500}
              value={limitDraft ?? String(historyLimit)}
              onChange={(e) => setLimitDraft(e.target.value)}
              onBlur={commitLimit}
              onKeyDown={(e) => e.key === 'Enter' && commitLimit()}
              className="w-24"
            />
            <span className="text-xs text-text-dim">{historyCount} saved</span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => confirm('Clear history?') && clearHistory()}
            disabled={historyCount === 0}
          >
            Clear history
          </Button>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-medium text-text">Reset</h3>
          <p className="text-xs text-text-dim">
            Deletes everything stored in this browser and brings back the example collections.
          </p>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              if (confirm('Delete all collections, environments and history?')) {
                resetWorkspace()
                onClose()
              }
            }}
          >
            Reset
          </Button>
        </section>
      </div>
    </Modal>
  )
}
