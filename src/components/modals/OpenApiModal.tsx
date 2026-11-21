import { FileJson, Import } from 'lucide-react'
import { useState } from 'react'
import type { ApiRequest, Collection, Folder } from '../../types'
import { openApiToCollection, parseOpenApiSpec } from '../../lib/openapi'
import { METHOD_COLORS } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'

type Props = {
  open: boolean
  onClose: () => void
  onImport: (data: {
    collection: Collection
    folders: Folder[]
    requests: ApiRequest[]
    baseUrl?: string
  }) => void
}

export function OpenApiModal({ open, onClose, onImport }: Props) {
  const [spec, setSpec] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<{ method: string; path: string; summary: string }[]>([])
  const [title, setTitle] = useState('')

  const parse = () => {
    try {
      const result = parseOpenApiSpec(spec)
      setError('')
      setPreview(result.endpoints)
      setTitle(result.title)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid OpenAPI / Swagger JSON')
      setPreview([])
      setTitle('')
    }
  }

  const importEndpoints = () => {
    try {
      const result = openApiToCollection(spec)
      onImport({
        collection: result.collection,
        folders: result.folders,
        requests: result.requests,
        baseUrl: result.baseUrl,
      })
      setSpec('')
      setPreview([])
      setTitle('')
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Import OpenAPI"
      subtitle="OpenAPI 3 or Swagger 2, JSON only. Each path becomes a request."
      wide
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          {preview.length > 0 ? (
            <Button variant="primary" onClick={importEndpoints}>
              <Import className="h-3.5 w-3.5" />
              Import {preview.length}
            </Button>
          ) : (
            <Button variant="primary" onClick={parse} disabled={!spec.trim()}>
              <FileJson className="h-3.5 w-3.5" />
              Preview
            </Button>
          )}
        </>
      }
    >
      <textarea
        value={spec}
        onChange={(e) => {
          setSpec(e.target.value)
          setPreview([])
          setError('')
        }}
        placeholder='{ "openapi": "3.0.0", "paths": { ... } }'
        spellCheck={false}
        className="code-area min-h-[200px] w-full resize-none rounded-md border border-border bg-surface-2 p-3 text-text placeholder:text-text-dim hover:border-border-strong focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none"
      />

      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      {preview.length > 0 && (
        <div className="mt-4 space-y-1">
          <p className="mb-2 text-xs text-text-muted">
            <span className="font-medium text-text">{title}</span>, {preview.length}{' '}
            {preview.length === 1 ? 'path' : 'paths'}
          </p>
          <div className="max-h-48 overflow-y-auto rounded-md border border-border">
            {preview.map((ep, i) => (
              <div
                key={`${ep.method}-${ep.path}-${i}`}
                className="flex items-center gap-3 border-b border-border px-3 py-1.5 last:border-0"
              >
                <span
                  className={`w-14 font-mono text-[11px] font-semibold ${METHOD_COLORS[ep.method] ?? 'text-text-muted'}`}
                >
                  {ep.method}
                </span>
                <span className="font-mono text-[12px] text-text">{ep.path}</span>
                <span className="ml-auto truncate text-xs text-text-dim">{ep.summary}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  )
}
