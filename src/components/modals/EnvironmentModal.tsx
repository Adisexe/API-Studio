import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Environment, EnvironmentVariable } from '../../types'
import { cn, uid } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'

type Props = {
  open: boolean
  onClose: () => void
  environments: Environment[]
  activeEnvId: string
  onEnvChange: (id: string) => void
  onEnvironmentsChange: (envs: Environment[]) => void
}

export function EnvironmentModal({
  open,
  onClose,
  environments,
  activeEnvId,
  onEnvChange,
  onEnvironmentsChange,
}: Props) {
  const [selectedId, setSelectedId] = useState(activeEnvId)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setSelectedId(activeEnvId)
  }

  const selected = environments.find((e) => e.id === selectedId) ?? environments[0]

  const updateSelected = (patch: Partial<Environment>) => {
    if (!selected) return
    onEnvironmentsChange(environments.map((e) => (e.id === selected.id ? { ...e, ...patch } : e)))
  }

  const updateVar = (varId: string, patch: Partial<EnvironmentVariable>) => {
    if (!selected) return
    updateSelected({
      variables: selected.variables.map((v) => (v.id === varId ? { ...v, ...patch } : v)),
    })
  }

  const addEnvironment = () => {
    const env: Environment = {
      id: uid('env'),
      name: `Environment ${environments.length + 1}`,
      variables: [{ id: uid('var'), key: '', value: '', enabled: true }],
    }
    onEnvironmentsChange([...environments, env])
    if (environments.length === 0) onEnvChange(env.id)
    setSelectedId(env.id)
  }

  const deleteSelected = () => {
    if (!selected || !confirm(`Delete environment "${selected.name}"?`)) return
    const rest = environments.filter((e) => e.id !== selected.id)
    onEnvironmentsChange(rest)
    if (selected.id === activeEnvId) onEnvChange(rest[0]?.id ?? '')
    setSelectedId(rest[0]?.id ?? '')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Environments"
      subtitle="Use variables as {{name}} in the URL, params, headers, body and auth."
      wide
      footer={
        <>
          {selected && selected.id !== activeEnvId && (
            <Button variant="secondary" onClick={() => onEnvChange(selected.id)}>
              Make active
            </Button>
          )}
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        </>
      }
    >
      <div className="flex gap-4">
        <div className="w-44 shrink-0 space-y-1">
          {environments.map((env) => (
            <button
              type="button"
              key={env.id}
              onClick={() => setSelectedId(env.id)}
              className={cn(
                'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors',
                selected?.id === env.id
                  ? 'bg-surface-3 text-text'
                  : 'text-text-muted hover:bg-surface-3 hover:text-text',
              )}
            >
              <span className="truncate">{env.name || 'Unnamed'}</span>
              {env.id === activeEnvId && (
                <span className="h-1.5 w-1.5 shrink-0 bg-success" title="Active" />
              )}
            </button>
          ))}
          <Button variant="ghost" size="sm" onClick={addEnvironment} className="w-full justify-start px-2.5">
            <Plus className="h-3.5 w-3.5" />
            New
          </Button>
        </div>

        {selected ? (
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex gap-2">
              <Input
                value={selected.name}
                onChange={(e) => updateSelected({ name: e.target.value })}
                aria-label="Environment name"
                className="font-medium"
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={deleteSelected}
                title="Delete environment"
                className="h-8 w-8 shrink-0 text-text-dim hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="space-y-1.5">
              <div className="grid grid-cols-[28px_1fr_1fr_32px] gap-1.5 text-[11px] font-medium text-text-dim">
                <span />
                <span className="pl-2.5">Variable</span>
                <span className="pl-2.5">Value</span>
                <span />
              </div>
              {selected.variables.map((v) => (
                <div
                  key={v.id}
                  className={cn(
                    'grid grid-cols-[28px_1fr_1fr_32px] items-center gap-1.5',
                    !v.enabled && 'opacity-45',
                  )}
                >
                  <label className="flex h-8 items-center justify-center">
                    <input
                      type="checkbox"
                      checked={v.enabled}
                      onChange={() => updateVar(v.id, { enabled: !v.enabled })}
                      aria-label="Enabled"
                      className="h-3.5 w-3.5 accent-accent"
                    />
                  </label>
                  <Input
                    mono
                    value={v.key}
                    placeholder="name"
                    onChange={(e) => updateVar(v.id, { key: e.target.value })}
                  />
                  <Input
                    mono
                    value={v.value}
                    placeholder="value"
                    onChange={(e) => updateVar(v.id, { value: e.target.value })}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      updateSelected({
                        variables: selected.variables.filter((x) => x.id !== v.id),
                      })
                    }
                    aria-label="Remove variable"
                    className="justify-self-center text-text-dim hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  updateSelected({
                    variables: [
                      ...selected.variables,
                      { id: uid('var'), key: '', value: '', enabled: true },
                    ],
                  })
                }
                className="ml-7 px-2"
              >
                <Plus className="h-3.5 w-3.5" />
                Add variable
              </Button>
            </div>
          </div>
        ) : (
          <p className="flex-1 py-8 text-center text-[13px] text-text-dim">No environments</p>
        )}
      </div>
    </Modal>
  )
}
