import {
  ChevronRight,
  Copy,
  Folder,
  FolderOpen,
  FolderPlus,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { ApiRequest, Collection, Folder as FolderType, HistoryEntry, SidebarTab } from '../../types'
import { cn, formatRelativeTime, METHOD_COLORS, statusClass } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Segmented } from '../ui/Segmented'

type Props = {
  collections: Collection[]
  folders: FolderType[]
  requests: ApiRequest[]
  history: HistoryEntry[]
  activeRequestId: string | null
  onSelectRequest: (id: string) => void
  onSelectHistory: (entry: HistoryEntry) => void
  onDeleteHistory: (id: string) => void
  onClearHistory: () => void
  onToggleCollection: (id: string) => void
  onToggleFolder: (id: string) => void
  onNewRequest: (collectionId?: string, folderId?: string) => void
  onNewCollection: () => string
  onNewFolder: (collectionId: string) => string
  onDuplicateRequest: (id: string) => void
  onDeleteRequest: (id: string) => void
  onDeleteCollection: (id: string) => void
  onDeleteFolder: (id: string) => void
  onRenameCollection: (id: string, name: string) => void
  onRenameFolder: (id: string, name: string) => void
}

const rowAction =
  'rounded p-0.5 text-text-dim opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100'

export function Sidebar({
  collections,
  folders,
  requests,
  history,
  activeRequestId,
  onSelectRequest,
  onSelectHistory,
  onDeleteHistory,
  onClearHistory,
  onToggleCollection,
  onToggleFolder,
  onNewRequest,
  onNewCollection,
  onNewFolder,
  onDuplicateRequest,
  onDeleteRequest,
  onDeleteCollection,
  onDeleteFolder,
  onRenameCollection,
  onRenameFolder,
}: Props) {
  const [tab, setTab] = useState<SidebarTab>('collections')
  const [search, setSearch] = useState('')
  const [renameId, setRenameId] = useState<string | null>(null)
  const query = search.trim().toLowerCase()

  const filteredRequests = useMemo(() => {
    if (!query) return requests
    return requests.filter(
      (r) =>
        r.name.toLowerCase().includes(query) ||
        r.url.toLowerCase().includes(query) ||
        r.method.toLowerCase().includes(query),
    )
  }, [requests, query])

  const filteredHistory = useMemo(() => {
    if (!query) return history
    return history.filter(
      (h) =>
        h.request.name.toLowerCase().includes(query) ||
        h.request.url.toLowerCase().includes(query),
    )
  }, [history, query])

  const restoreHistory = (entry: HistoryEntry) => {
    const current = requests.find((r) => r.id === entry.request.id)
    if (
      current &&
      JSON.stringify(current) !== JSON.stringify(entry.request) &&
      !confirm(`"${current.name}" has changed since this was sent. Replace it with the old version?`)
    ) {
      return
    }
    onSelectHistory(entry)
  }

  return (
    <aside className="flex h-full w-full shrink-0 flex-col bg-surface-1">
      <div className="space-y-2 p-2.5 pb-2">
        <Segmented
          stretch
          value={tab}
          onChange={setTab}
          options={[
            { id: 'collections', label: 'Collections' },
            { id: 'history', label: 'History' },
          ]}
        />
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-text-dim" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setSearch('')}
            placeholder="Filter"
            aria-label="Filter"
            className="h-7 pl-7.5 text-xs"
          />
        </div>
      </div>

      <div className="flex h-8 items-center justify-between pr-2 pl-3.5">
        <span className="text-[11px] font-medium text-text-dim">
          {tab === 'collections' ? 'Workspace' : `${history.length} sent`}
        </span>
        {tab === 'collections' ? (
          <div className="flex gap-0.5">
            <Button variant="ghost" size="icon" onClick={() => onNewRequest()} title="New request">
              <Plus className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setRenameId(onNewCollection())}
              title="New collection"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </Button>
          </div>
        ) : (
          history.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-1.5 text-[11px]"
              onClick={() => confirm('Clear history?') && onClearHistory()}
            >
              Clear
            </Button>
          )
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-1.5 pb-3">
        {tab === 'collections' ? (
          <div>
            {collections.map((col) => {
              const colFolders = folders.filter((f) => f.collectionId === col.id)
              const colRequests = filteredRequests.filter((r) => r.collectionId === col.id)
              const rootRequests = colRequests.filter(
                (r) => !colFolders.some((f) => f.id === r.folderId),
              )
              if (query && colRequests.length === 0) return null
              const expanded = !col.collapsed || !!query

              return (
                <div key={col.id} className="mb-1">
                  <div className="group flex w-full items-center gap-1.5 rounded-md px-2 py-1 hover:bg-surface-3">
                    <button
                      type="button"
                      onClick={() => onToggleCollection(col.id)}
                      aria-label={expanded ? `Collapse ${col.name}` : `Expand ${col.name}`}
                      aria-expanded={expanded}
                      className="shrink-0 text-text-dim"
                    >
                      <ChevronRight
                        className={cn(
                          'h-3.5 w-3.5 transition-transform duration-150',
                          expanded && 'rotate-90',
                        )}
                      />
                    </button>
                    {expanded ? (
                      <FolderOpen className="h-3.5 w-3.5 shrink-0 text-text-muted" />
                    ) : (
                      <Folder className="h-3.5 w-3.5 shrink-0 text-text-muted" />
                    )}
                    <EditableName
                      value={col.name}
                      startEditing={renameId === col.id}
                      onDone={() => setRenameId(null)}
                      className="flex-1 text-[13px] font-semibold text-text"
                      onSave={(name) => onRenameCollection(col.id, name)}
                    />
                    <button
                      type="button"
                      title="New request"
                      onClick={() => onNewRequest(col.id)}
                      className={cn(rowAction, 'hover:text-text')}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="New folder"
                      onClick={() => setRenameId(onNewFolder(col.id))}
                      className={cn(rowAction, 'hover:text-text')}
                    >
                      <FolderPlus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Delete collection"
                      onClick={() => {
                        const count = requests.filter((r) => r.collectionId === col.id).length
                        const what = count
                          ? `"${col.name}" and its ${count} ${count === 1 ? 'request' : 'requests'}`
                          : `"${col.name}"`
                        if (confirm(`Delete ${what}?`)) onDeleteCollection(col.id)
                      }}
                      className={cn(rowAction, 'hover:text-danger')}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>

                  {expanded && (
                      <div>
                        {colFolders.map((folder) => {
                          const folderReqs = colRequests.filter((r) => r.folderId === folder.id)
                          if (query && folderReqs.length === 0) return null
                          const folderOpen = !folder.collapsed || !!query

                          return (
                            <div key={folder.id}>
                              <div className="group flex items-center gap-1 rounded-md py-1 pr-2 pl-6 hover:bg-surface-3">
                                <button
                                  type="button"
                                  onClick={() => onToggleFolder(folder.id)}
                                  aria-label={
                                    folderOpen ? `Collapse ${folder.name}` : `Expand ${folder.name}`
                                  }
                                  aria-expanded={folderOpen}
                                  className="shrink-0 text-text-dim"
                                >
                                  <ChevronRight
                                    className={cn(
                                      'h-3 w-3 transition-transform duration-150',
                                      folderOpen && 'rotate-90',
                                    )}
                                  />
                                </button>
                                <Folder className="h-3 w-3 shrink-0 text-text-muted" />
                                <EditableName
                                  value={folder.name}
                                  startEditing={renameId === folder.id}
                                  onDone={() => setRenameId(null)}
                                  className="flex-1 text-[13px] text-text-muted"
                                  onSave={(name) => onRenameFolder(folder.id, name)}
                                />
                                <button
                                  type="button"
                                  title="New request"
                                  onClick={() => onNewRequest(col.id, folder.id)}
                                  className={cn(rowAction, 'hover:text-text')}
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  title="Delete folder"
                                  onClick={() => {
                                    const n = requests.filter((r) => r.folderId === folder.id).length
                                    if (
                                      !n ||
                                      confirm(
                                        `Delete folder "${folder.name}"? Its ${n} ${n === 1 ? 'request moves' : 'requests move'} to "${col.name}".`,
                                      )
                                    ) {
                                      onDeleteFolder(folder.id)
                                    }
                                  }}
                                  className={cn(rowAction, 'hover:text-danger')}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>

                              {folderOpen && (
                                  <div>
                                    {folderReqs.length === 0 && (
                                      <p className="py-1 pl-11 text-xs text-text-dim">Empty</p>
                                    )}
                                    {folderReqs.map((req) => (
                                      <RequestItem
                                        key={req.id}
                                        request={req}
                                        active={activeRequestId === req.id}
                                        onSelect={onSelectRequest}
                                        onDuplicate={onDuplicateRequest}
                                        onDelete={onDeleteRequest}
                                        depth={2}
                                      />
                                    ))}
                                  </div>
                                )}
                            </div>
                          )
                        })}

                        {rootRequests.map((req) => (
                          <RequestItem
                            key={req.id}
                            request={req}
                            active={activeRequestId === req.id}
                            onSelect={onSelectRequest}
                            onDuplicate={onDuplicateRequest}
                            onDelete={onDeleteRequest}
                            depth={1}
                          />
                        ))}

                        {colFolders.length === 0 && rootRequests.length === 0 && (
                          <p className="py-1 pl-8 text-xs text-text-dim">Empty</p>
                        )}
                      </div>
                    )}
                </div>
              )
            })}
            {collections.length === 0 && (
              <p className="px-2 py-6 text-center text-xs text-text-dim">No collections</p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {filteredHistory.length === 0 && (
              <p className="px-2 py-6 text-center text-xs text-text-dim">
                {query ? 'No matches' : 'Nothing sent yet'}
              </p>
            )}
            {filteredHistory.map((entry) => (
              <div
                key={entry.id}
                className="group flex w-full items-start gap-2 rounded-md px-2 py-1.5 hover:bg-surface-3"
              >
                <button
                  type="button"
                  onClick={() => restoreHistory(entry)}
                  title={entry.request.url}
                  className="flex min-w-0 flex-1 items-start gap-2 text-left"
                >
                  <span
                    className={cn(
                      'mt-0.5 w-12 shrink-0 font-mono text-[11px] font-semibold',
                      METHOD_COLORS[entry.request.method],
                    )}
                  >
                    {entry.request.method}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] text-text">{entry.request.name}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-text-dim">
                      <span
                        className={cn(
                          'rounded px-1 py-px font-mono font-medium',
                          statusClass(entry.status),
                        )}
                      >
                        {entry.status || 'ERR'}
                      </span>
                      <span>{formatRelativeTime(entry.timestamp)}</span>
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label="Remove from history"
                  onClick={() => onDeleteHistory(entry.id)}
                  className={cn(rowAction, 'mt-0.5 shrink-0 hover:text-danger')}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}

function EditableName({
  value,
  onSave,
  className,
  startEditing = false,
  onDone,
}: {
  value: string
  onSave: (name: string) => void
  className?: string
  startEditing?: boolean
  onDone?: () => void
}) {
  const [editing, setEditing] = useState(startEditing)
  const [draft, setDraft] = useState(value)
  const cancelled = useRef(false)

  const finish = () => {
    if (!cancelled.current) {
      const next = draft.trim()
      if (next && next !== value) onSave(next)
    }
    cancelled.current = false
    setEditing(false)
    onDone?.()
  }

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.currentTarget.blur()
    if (e.key === 'Escape') {
      cancelled.current = true
      e.currentTarget.blur()
    }
  }

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={finish}
        onKeyDown={onKey}
        aria-label="Name"
        className="min-w-0 flex-1 rounded border border-accent bg-surface-2 px-1 py-0.5 text-[13px] text-text ring-2 ring-accent/20 outline-none"
      />
    )
  }

  return (
    <span
      title="Double-click to rename"
      onDoubleClick={() => {
        setDraft(value)
        setEditing(true)
      }}
      className={cn('min-w-0 truncate', className)}
    >
      {value}
    </span>
  )
}

function RequestItem({
  request,
  active,
  onSelect,
  onDuplicate,
  onDelete,
  depth,
}: {
  request: ApiRequest
  active: boolean
  onSelect: (id: string) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  depth: number
}) {
  return (
    <div
      className={cn(
        'group relative flex w-full items-center gap-1 rounded-md py-1 pr-1.5 text-left',
        active
          ? 'bg-surface-3 text-text before:absolute before:inset-y-1 before:left-0 before:w-0.5 before:bg-accent'
          : 'text-text hover:bg-surface-3',
        depth === 1 ? 'pl-7' : 'pl-11',
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(request.id)}
        title={request.url || undefined}
        className="flex min-w-0 flex-1 items-center gap-2 py-0.5"
      >
        <span
          className={cn(
            'w-11 shrink-0 text-left font-mono text-[11px] font-semibold',
            METHOD_COLORS[request.method],
          )}
        >
          {request.method === 'DELETE' ? 'DEL' : request.method === 'OPTIONS' ? 'OPT' : request.method}
        </span>
        <span className="truncate text-[13px]">{request.name || 'Untitled'}</span>
      </button>
      <button
        type="button"
        title="Duplicate"
        onClick={() => onDuplicate(request.id)}
        className={cn(rowAction, 'hover:text-text')}
      >
        <Copy className="h-3 w-3" />
      </button>
      <button
        type="button"
        title="Delete"
        onClick={() => {
          if (confirm(`Delete "${request.name || 'Untitled'}"?`)) onDelete(request.id)
        }}
        className={cn(rowAction, 'hover:text-danger')}
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  )
}
