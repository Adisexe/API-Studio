import { type ReactNode } from 'react'
import { cn } from '../../lib/utils'

type Option<T extends string> = {
  id: T
  label: ReactNode
}

type Props<T extends string> = {
  options: Option<T>[]
  value: T
  onChange: (id: T) => void
  size?: 'sm' | 'md'
  stretch?: boolean
  className?: string
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  stretch,
  className,
}: Props<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex rounded-md bg-surface-3 p-0.5',
        stretch && 'flex w-full',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.id === value
        return (
          <button
            key={opt.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-[5px] font-medium whitespace-nowrap',
              'transition-colors duration-100',
              size === 'sm' ? 'h-6 px-2 text-[11px]' : 'h-7 px-2.5 text-xs',
              stretch && 'flex-1',
              active
                ? 'bg-surface-0 text-text ring-1 ring-border'
                : 'text-text-muted hover:text-text',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
