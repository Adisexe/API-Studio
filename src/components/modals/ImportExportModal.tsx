import { Download, FileUp, Upload } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import type { ApiRequest, Collection, Folder } from '../../types'
import { mergeCollectionBundle, parseCollectionBundle } from '../../lib/importExport'
import type { PersistedState } from '../../lib/storage'
import { copyText } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { Segmented } from '../ui/Segmented'

type Props = {
  mode: 'import' | 'export' | null
  onClose: () => void
  workspace: PersistedState
  onImportCollections: (data: {
    collections: Collection[]
    folders: Folder[]
    requests: ApiRequest[]
  }) => void
  onImportWorkspace: (data: Partial<PersistedState>) => void
}

export function ImportExportModal({
  mode,
  onClose,
  workspace,
  onImportCollections,
  onImportWorkspace,
}: Props) {
  const [scope, setScope] = useState<'collections' | 'workspace'>('collections')
  const [importText, setImportText] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const exportJson = useMemo(() => {
    if (mode !== 'export') return ''
    const { collections, folders, requests } = workspace
    const data =
      scope === 'workspace'
        ? { type: 'api-studio-workspace', version: 1, ...workspace }
        : { version: 1, collections, folders, requests }
    return JSON.stringify(data, null, 2)
  }, [mode, scope, workspace])

  const flash = (text: string) => {
    setError('')
    setMessage(text)
    window.setTimeout(() => setMessage(''), 2000)
  }

  const close = () => {
    setImportText('')
    setMessage('')
    setError('')
    onClose()
  }

  const copy = async () => {
    if (await copyText(exportJson)) flash('Copied')
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportJson], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = scope === 'workspace' ? 'api-studio-workspace.json' : 'api-studio-collections.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = () => {
    try {
      const parsed = JSON.parse(importText) as Partial<PersistedState> & { type?: string }

      if (parsed.type === 'api-studio-workspace' || Array.isArray(parsed.environments)) {
        if (!Array.isArray(parsed.collections) || !Array.isArray(parsed.requests)) {
          throw new Error('This workspace file has no collections or requests.')
        }
        if (!confirm('This replaces all collections, environments and history. Continue?')) return
        onImportWorkspace(parsed)
        close()
        return
      }

      const bundle = parseCollectionBundle(importText)
      const merged = mergeCollectionBundle(workspace, bundle)
      onImportCollections(merged)
      close()
    } catch (e) {
      setMessage('')
      setError(e instanceof SyntaxError ? `Invalid JSON: ${e.message}` : (e as Error).message)
    }
  }

  const readFile = async (file: File | undefined) => {
    if (!file) return
    setImportText(await file.text())
    setError('')
  }

  return (
    <Modal
      open={mode !== null}
      onClose={close}
      title={mode === 'import' ? 'Import' : 'Export'}
      subtitle={
        mode === 'import'
          ? 'Collections are added next to the existing ones. A workspace file replaces everything.'
          : undefined
      }
      wide
      footer={
        mode === 'export' ? (
          <>
            {message && <span className="mr-auto text-[13px] text-success">{message}</span>}
            <Button variant="secondary" onClick={copy}>
              Copy
            </Button>
            <Button variant="primary" onClick={download}>
              <Download className="h-3.5 w-3.5" />
              Download
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={() => fileInput.current?.click()} className="mr-auto">
              <FileUp className="h-3.5 w-3.5" />
              Open file
            </Button>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleImport} disabled={!importText.trim()}>
              <Upload className="h-3.5 w-3.5" />
              Import
            </Button>
          </>
        )
      }
    >
      {mode === 'export' ? (
        <>
          <Segmented
            size="sm"
            className="mb-3"
            value={scope}
            onChange={setScope}
            options={[
              { id: 'collections', label: 'Collections' },
              { id: 'workspace', label: 'Everything' },
            ]}
          />
          <pre className="code-area max-h-[360px] overflow-auto rounded-md border border-border bg-surface-1 p-3 text-text-muted">
            <code>{exportJson}</code>
          </pre>
          {scope === 'workspace' && (
            <p className="mt-2 text-xs text-text-dim">
              Includes environment variables and history, so tokens end up in the file.
            </p>
          )}
        </>
      ) : (
        <>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              void readFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              void readFile(e.dataTransfer.files[0])
            }}
            placeholder="Paste JSON or drop a file here"
            spellCheck={false}
            className="code-area min-h-[280px] w-full resize-none rounded-md border border-border bg-surface-2 p-3 text-text placeholder:text-text-dim hover:border-border-strong focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none"
          />
          {error && <p className="mt-2 text-[13px] text-danger">{error}</p>}
        </>
      )}
    </Modal>
  )
}
