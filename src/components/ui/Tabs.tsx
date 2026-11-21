import { cn } from '../../lib/utils'

type Tab<T extends string> = {
  id: T
  label: string
  badge?: number | string
}

type Props<T extends string> = {
  tabs: Tab<T>[]
  active: T
  onChange: (id: T) => void
  className?: string
}

export function Tabs<T extends string>({ tabs, active, onChange, className }: Props<T>) {
  return (
    <div className={cn('flex items-center gap-1 border-b border-border', className)}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            'relative px-2.5 py-2 text-[13px] transition-colors duration-100',
            active === tab.id ? 'tab-active font-medium' : 'text-text-muted hover:text-text',
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            {tab.label}
            {tab.badge !== undefined && (
              <span
                className={cn(
                  'rounded px-1 text-[10.5px] leading-4 font-medium tabular-nums',
                  active === tab.id ? 'bg-accent/12 text-accent' : 'bg-surface-3 text-text-dim',
                )}
              >
                {tab.badge}
              </span>
            )}
          </span>
        </button>
      ))}
    </div>
  )
}
