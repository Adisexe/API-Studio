import { X } from 'lucide-react'
import type { ApiRequest } from '../../types'
import { cn, METHOD_COLORS } from '../../lib/utils'

type Props = {
  openIds: string[]
  activeId: string | null
  requests: ApiRequest[]
  onSelect: (id: string) => void
  onClose: (id: string) => void
}

export function RequestTabsBar({
  openIds,
  activeId,
  requests,
  onSelect,
  onClose,
}: Props) {
  if (openIds.length === 0) return null

  return (
    <div className="flex h-9 shrink-0 items-stretch overflow-x-auto border-b border-border bg-surface-1">
      {openIds.map((id) => {
        const req = requests.find((r) => r.id === id)
        if (!req) return null
        const active = id === activeId
        return (
          <div
            key={id}
            onAuxClick={(e) => e.button === 1 && onClose(id)}
            className={cn(
              'group relative flex max-w-[220px] min-w-[130px] items-center gap-1 border-r border-border pr-1 pl-3 text-left',
              active
                ? 'bg-surface-0 text-text after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-surface-0'
                : 'text-text-muted hover:bg-surface-3/60 hover:text-text',
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(id)}
              className="flex min-w-0 flex-1 items-center gap-2 py-1.5"
            >
              <span
                className={cn(
                  'shrink-0 font-mono text-[10px] font-semibold',
                  METHOD_COLORS[req.method],
                )}
              >
                {req.method}
              </span>
              <span className="truncate text-xs">{req.name || 'Untitled'}</span>
            </button>
            <button
              type="button"
              aria-label={`Close ${req.name}`}
              onClick={(e) => {
                e.stopPropagation()
                onClose(id)
              }}
              className={cn(
                'rounded p-0.5 text-text-dim hover:bg-surface-4 hover:text-text',
                active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
              )}
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
