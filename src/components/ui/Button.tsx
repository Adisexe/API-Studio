import { type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg' | 'icon'
  children: ReactNode
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  children,
  ...props
}: Props) {
  return (
    <button
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md font-medium select-none',
        'transition-colors duration-100',
        'disabled:pointer-events-none disabled:opacity-40',
        {
          'bg-accent text-accent-fg hover:bg-accent-dim': variant === 'primary',
          'border border-border bg-surface-2 text-text hover:border-border-strong hover:bg-surface-3':
            variant === 'secondary',
          'text-text-muted hover:bg-surface-3 hover:text-text': variant === 'ghost',
          'border border-border bg-surface-2 text-danger hover:border-danger/40 hover:bg-danger/10':
            variant === 'danger',
          'h-7 px-2.5 text-xs': size === 'sm',
          'h-8 px-3 text-[13px]': size === 'md',
          'h-9 px-4 text-[13px]': size === 'lg',
          'h-7 w-7 p-0': size === 'icon',
        },
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
