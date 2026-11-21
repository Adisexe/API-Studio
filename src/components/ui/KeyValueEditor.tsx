import { Plus, Trash2 } from 'lucide-react'
import type { KeyValuePair } from '../../types'
import { cn, uid } from '../../lib/utils'
import { Button } from './Button'
import { Input } from './Input'

type Props = {
  pairs: KeyValuePair[]
  onChange: (pairs: KeyValuePair[]) => void
  keyPlaceholder?: string
  valuePlaceholder?: string
}

export function KeyValueEditor({
  pairs,
  onChange,
  keyPlaceholder = 'Key',
  valuePlaceholder = 'Value',
}: Props) {
  const update = (id: string, patch: Partial<KeyValuePair>) => {
    onChange(pairs.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  }

  const remove = (id: string) => {
    onChange(pairs.filter((p) => p.id !== id))
  }

  const add = () => {
    onChange([...pairs, { id: uid('kv'), key: '', value: '', enabled: true }])
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-[28px_1fr_1fr_32px] gap-1.5 text-[11px] font-medium text-text-dim">
        <span />
        <span className="pl-2.5">Key</span>
        <span className="pl-2.5">Value</span>
        <span />
      </div>
      {pairs.map((pair) => (
        <div
          key={pair.id}
          className={cn(
            'grid grid-cols-[28px_1fr_1fr_32px] items-center gap-1.5',
            !pair.enabled && 'opacity-45',
          )}
        >
          <label className="flex h-8 items-center justify-center">
            <input
              type="checkbox"
              checked={pair.enabled}
              onChange={(e) => update(pair.id, { enabled: e.target.checked })}
              className="h-3.5 w-3.5 accent-accent"
            />
          </label>
          <Input
            mono
            value={pair.key}
            placeholder={keyPlaceholder}
            onChange={(e) => update(pair.id, { key: e.target.value })}
          />
          <Input
            mono
            value={pair.value}
            placeholder={valuePlaceholder}
            onChange={(e) => update(pair.id, { value: e.target.value })}
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => remove(pair.id)}
            aria-label="Remove"
            className="justify-self-center text-text-dim hover:text-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
      <Button variant="ghost" size="sm" onClick={add} className="mt-0.5 ml-7 w-fit px-2">
        <Plus className="h-3.5 w-3.5" />
        Add row
      </Button>
    </div>
  )
}
