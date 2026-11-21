import { useEffect, useRef } from 'react'
import type { BodyType, KeyValuePair, RequestBody } from '../../types'
import { formatJson } from '../../lib/json'
import { cn, uid } from '../../lib/utils'
import { KeyValueEditor } from '../ui/KeyValueEditor'
import { Segmented } from '../ui/Segmented'

const BODY_TYPES: { id: BodyType; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'json', label: 'JSON' },
  { id: 'raw', label: 'Raw' },
  { id: 'form-data', label: 'Form data' },
  { id: 'x-www-form-urlencoded', label: 'URL encoded' },
]

type Props = {
  body: RequestBody
  method: string
  onChange: (body: RequestBody) => void
}

function emptyFormRow(): KeyValuePair {
  return { id: uid('fd'), key: '', value: '', enabled: true }
}

export function BodyEditor({ body, method, onChange }: Props) {
  const isForm = body.type === 'form-data' || body.type === 'x-www-form-urlencoded'
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    if (!isForm) return
    if (body.formData && body.formData.length > 0) return
    onChangeRef.current({ ...body, formData: [emptyFormRow()] })
  }, [isForm, body])

  const isJsonValid = (() => {
    if (body.type !== 'json' || !body.content.trim()) return null
    try {
      JSON.parse(body.content)
      return true
    } catch {
      return false
    }
  })()

  const setType = (type: BodyType) => {
    if (type === 'form-data' || type === 'x-www-form-urlencoded') {
      onChange({
        ...body,
        type,
        formData: body.formData?.length ? body.formData : [emptyFormRow()],
      })
      return
    }
    onChange({ ...body, type })
  }

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={body.type} onChange={setType} options={BODY_TYPES} />

        {body.type === 'json' && isJsonValid === true && (
          <button
            type="button"
            onClick={() => onChange({ ...body, content: formatJson(body.content) ?? body.content })}
            className="ml-auto rounded px-1.5 py-0.5 text-xs text-text-muted hover:bg-surface-3 hover:text-text"
          >
            Format
          </button>
        )}
        {body.type === 'json' && isJsonValid === false && (
          <span className="ml-auto text-xs text-danger">Invalid JSON</span>
        )}
      </div>

      {body.type !== 'none' && (method === 'GET' || method === 'HEAD') && (
        <p className="text-xs text-warning">
          Browsers can't send a body with {method}, so it will be left out.
        </p>
      )}

      {isForm && body.formData && body.formData.length > 0 && (
        <KeyValueEditor
          pairs={body.formData}
          onChange={(formData) => onChange({ ...body, formData })}
          keyPlaceholder="Field name"
          valuePlaceholder="Value"
        />
      )}

      {(body.type === 'json' || body.type === 'raw') && (
        <textarea
          value={body.content}
          onChange={(e) => onChange({ ...body, content: e.target.value })}
          spellCheck={false}
          placeholder={body.type === 'json' ? '{}' : undefined}
          className={cn(
            'code-area min-h-[180px] w-full flex-1 resize-none rounded-md border border-border bg-surface-2 p-3 text-text',
            'placeholder:text-text-dim hover:border-border-strong',
            'focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none',
            body.type === 'json' && isJsonValid === false && 'border-danger/60',
          )}
        />
      )}
    </div>
  )
}
