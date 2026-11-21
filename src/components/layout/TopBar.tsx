import { type ReactNode } from 'react'
import {
  Braces,
  ChevronDown,
  Code2,
  Download,
  FileJson,
  Moon,
  Settings2,
  Sun,
  Upload,
} from 'lucide-react'
import type { Environment, ModalType } from '../../types'
import { useTheme } from '../../lib/theme'

type Props = {
  environments: Environment[]
  activeEnvId: string
  onOpenModal: (modal: ModalType) => void
}

export function TopBar({ environments, activeEnvId, onOpenModal }: Props) {
  const activeEnv = environments.find((e) => e.id === activeEnvId)
  const { theme, toggle } = useTheme()

  return (
    <header className="flex h-11 shrink-0 items-center gap-1 border-b border-border bg-surface-1 px-2.5">
      <div className="mr-2 flex items-center gap-2 pl-0.5">
        <svg width="18" height="18" viewBox="0 0 32 32" className="text-text" aria-hidden>
          <rect width="32" height="32" rx="8" fill="currentColor" />
          <path
            d="M8 12h13m-4-4 4 4-4 4M24 20H11m4-4-4 4 4 4"
            fill="none"
            stroke="var(--color-surface-1)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-[13px] font-semibold text-text">API Studio</span>
      </div>

      <nav className="flex items-center">
        <BarButton onClick={() => onOpenModal('import')}>
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Import</span>
        </BarButton>
        <BarButton onClick={() => onOpenModal('export')}>
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Export</span>
        </BarButton>
        <BarButton onClick={() => onOpenModal('openapi')}>
          <FileJson className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">OpenAPI</span>
        </BarButton>
      </nav>

      <div className="ml-auto flex items-center gap-0.5">
        <BarButton onClick={() => onOpenModal('json-validator')}>
          <Braces className="h-3.5 w-3.5" />
          <span className="hidden md:inline">JSON</span>
        </BarButton>
        <BarButton onClick={() => onOpenModal('codegen')}>
          <Code2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Code</span>
        </BarButton>

        <div className="mx-1.5 h-4 w-px bg-border" />

        <button
          onClick={() => onOpenModal('environment')}
          className="flex h-7 items-center gap-2 rounded-md border border-border bg-surface-2 pr-1.5 pl-2.5 text-xs text-text hover:border-border-strong"
        >
          <span className="h-1.5 w-1.5 bg-success" />
          <span className="max-w-[140px] truncate">{activeEnv?.name ?? 'No environment'}</span>
          <ChevronDown className="h-3.5 w-3.5 text-text-dim" />
        </button>

        <BarIconButton
          label={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          onClick={toggle}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </BarIconButton>
        <BarIconButton label="Settings" onClick={() => onOpenModal('settings')}>
          <Settings2 className="h-4 w-4" />
        </BarIconButton>
      </div>
    </header>
  )
}

function BarButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-text-muted transition-colors duration-100 hover:bg-surface-3 hover:text-text"
    >
      {children}
    </button>
  )
}

function BarIconButton({
  children,
  label,
  onClick,
}: {
  children: ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-md text-text-muted transition-colors duration-100 hover:bg-surface-3 hover:text-text"
    >
      {children}
    </button>
  )
}
