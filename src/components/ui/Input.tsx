import { type InputHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  mono?: boolean
}

export function Input({ className, mono, ...props }: Props) {
  return (
    <input
      className={cn(
        'h-8 w-full rounded-md border border-border bg-surface-2 px-2.5 text-[13px] text-text',
        'placeholder:text-text-dim',
        'hover:border-border-strong',
        'focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none',
        'transition-[border-color,box-shadow] duration-100',
        mono && 'font-mono text-[12.5px]',
        className,
      )}
      {...props}
    />
  )
}
