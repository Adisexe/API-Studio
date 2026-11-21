import { create } from 'zustand'
import { executeRequest } from './lib/http/execute'
import {
  clearStoredState,
  getDefaultState,
  loadState,
  normalizeRequest,
  normalizeState,
  saveState,
  type PersistedState,
} from './lib/storage'
import { uid } from './lib/utils'
import type {
  ApiRequest,
  Collection,
  Environment,
  Folder,
  HistoryEntry,
  ModalType,
  RequestTab,
  ResponseData,
  ResponseTab,
} from './types'

type UiState = {
  modal: ModalType
  requestTab: RequestTab
  responseTab: ResponseTab
  responses: Record<string, ResponseData | null>
  sendingId: string | null
  splitRatio: number
  toast: string
}

type StudioState = PersistedState &
  UiState & {
    setModal: (modal: ModalType) => void
    showToast: (msg: string) => void
    setRequestTab: (tab: RequestTab) => void
    setResponseTab: (tab: ResponseTab) => void
    setSplitRatio: (ratio: number) => void
    setSidebarWidth: (width: number) => void
    setUseCorsProxy: (value: boolean) => void
    setHistoryLimit: (limit: number) => void
    setActiveEnvId: (id: string) => void
    setEnvironments: (envs: Environment[]) => void

    openTab: (id: string) => void
    closeTab: (id: string) => void
    updateActiveRequest: (patch: Partial<ApiRequest>) => void

    createRequest: (collectionId?: string, folderId?: string) => void
    duplicateRequest: (id: string) => void
    deleteRequest: (id: string) => void
    createCollection: () => string
    renameCollection: (id: string, name: string) => void
    deleteCollection: (id: string) => void
    createFolder: (collectionId: string) => string
    renameFolder: (id: string, name: string) => void
    deleteFolder: (id: string) => void
    toggleCollection: (id: string) => void
    toggleFolder: (id: string) => void

    selectHistory: (entry: HistoryEntry) => void
    deleteHistory: (id: string) => void
    clearHistory: () => void

    importCollections: (data: {
      collections: Collection[]
      folders: Folder[]
      requests: ApiRequest[]
    }) => void
    importOpenApi: (data: {
      collection: Collection
      folders: Folder[]
      requests: ApiRequest[]
      baseUrl?: string
    }) => void
    replaceWorkspace: (data: Partial<PersistedState>) => void
    resetWorkspace: () => void

    sendRequest: () => Promise<void>
    cancelRequest: () => void
  }

let abortController: AbortController | null = null
let toastTimer: number | null = null

function createEmptyRequest(collectionId: string, folderId?: string): ApiRequest {
  return {
    id: uid('req'),
    name: 'Untitled',
    method: 'GET',
    url: '',
    collectionId,
    folderId,
    headers: [{ id: uid('h'), key: '', value: '', enabled: true }],
    params: [{ id: uid('p'), key: '', value: '', enabled: true }],
    body: { type: 'none', content: '', formData: [] },
    auth: { type: 'none' },
  }
}

const saved = loadState()

export const useStudioStore = create<StudioState>((set, get) => ({
  ...saved,
  modal: null,
  requestTab: 'params',
  responseTab: 'body',
  responses: {},
  sendingId: null,
  splitRatio: 0.48,
  toast: '',

  setModal: (modal) => set({ modal }),
  setRequestTab: (requestTab) => set({ requestTab }),
  setResponseTab: (responseTab) => set({ responseTab }),
  setSplitRatio: (splitRatio) => set({ splitRatio }),
  setSidebarWidth: (sidebarWidth) => set({ sidebarWidth }),
  setUseCorsProxy: (useCorsProxy) => set({ useCorsProxy }),
  setHistoryLimit: (historyLimit) =>
    set((s) => ({
      historyLimit,
      history: s.history.slice(0, historyLimit),
    })),
  setActiveEnvId: (activeEnvId) => set({ activeEnvId }),
  setEnvironments: (environments) => set({ environments }),

  showToast: (msg) => {
    if (toastTimer) window.clearTimeout(toastTimer)
    set({ toast: msg })
    toastTimer = window.setTimeout(() => set({ toast: '' }), 2500)
  },

  openTab: (id) =>
    set((s) => ({
      openTabIds: s.openTabIds.includes(id) ? s.openTabIds : [...s.openTabIds, id],
      activeRequestId: id,
    })),

  closeTab: (id) => {
    const s = get()
    const next = s.openTabIds.filter((t) => t !== id)
    const idx = s.openTabIds.indexOf(id)
    const fallback = next[idx] ?? next[idx - 1] ?? next[0] ?? null

    const responses = { ...s.responses }
    delete responses[id]

    if (s.sendingId === id) {
      abortController?.abort()
      set({
        openTabIds: next,
        activeRequestId: s.activeRequestId === id ? fallback : s.activeRequestId,
        responses,
        sendingId: null,
      })
      return
    }

    set({
      openTabIds: next,
      activeRequestId: s.activeRequestId === id ? fallback : s.activeRequestId,
      responses,
    })
  },

  updateActiveRequest: (patch) => {
    const s = get()
    const active =
      s.requests.find((r) => r.id === s.activeRequestId) ??
      s.requests.find((r) => r.id === s.openTabIds[0])
    if (!active) return
    set({
      requests: s.requests.map((r) => (r.id === active.id ? { ...r, ...patch } : r)),
    })
  },

  createRequest: (collectionId, folderId) => {
    const s = get()
    const active =
      s.requests.find((r) => r.id === s.activeRequestId) ??
      s.requests.find((r) => r.id === s.openTabIds[0])
    const colId = collectionId ?? active?.collectionId ?? s.collections[0]?.id ?? uid('col')
    const targetFolderId = collectionId ? folderId : (folderId ?? active?.folderId)

    let collections = s.collections.map((c) =>
      c.id === colId && c.collapsed ? { ...c, collapsed: false } : c,
    )
    if (!collections.some((c) => c.id === colId)) {
      collections = [...collections, { id: colId, name: 'New Collection', collapsed: false }]
    }
    const folders = s.folders.map((f) =>
      f.id === targetFolderId && f.collapsed ? { ...f, collapsed: false } : f,
    )

    const req = createEmptyRequest(colId, targetFolderId)
    set({
      collections,
      folders,
      requests: [...s.requests, req],
      openTabIds: [...s.openTabIds, req.id],
      activeRequestId: req.id,
      responses: { ...s.responses, [req.id]: null },
    })
  },

  duplicateRequest: (id) => {
    const source = get().requests.find((r) => r.id === id)
    if (!source) return

    const copy: ApiRequest = {
      ...structuredClone(source),
      id: uid('req'),
      name: `${source.name} (copy)`,
    }

    set((s) => {
      const next = [...s.requests]
      const idx = next.findIndex((r) => r.id === id)
      next.splice(idx + 1, 0, copy)
      return {
        requests: next,
        openTabIds: s.openTabIds.includes(copy.id) ? s.openTabIds : [...s.openTabIds, copy.id],
        activeRequestId: copy.id,
      }
    })
  },

  deleteRequest: (id) => {
    set((s) => ({ requests: s.requests.filter((r) => r.id !== id) }))
    get().closeTab(id)
  },

  createCollection: () => {
    const id = uid('col')
    set((s) => ({
      collections: [...s.collections, { id, name: 'New collection', collapsed: false }],
    }))
    return id
  },

  renameCollection: (id, name) =>
    set((s) => ({
      collections: s.collections.map((c) => (c.id === id ? { ...c, name } : c)),
    })),

  deleteCollection: (id) => {
    const s = get()
    const removed = new Set(s.requests.filter((r) => r.collectionId === id).map((r) => r.id))
    const openTabIds = s.openTabIds.filter((t) => !removed.has(t))
    const responses = { ...s.responses }
    removed.forEach((rid) => delete responses[rid])

    const aborting = s.sendingId !== null && removed.has(s.sendingId)
    if (aborting) abortController?.abort()

    set({
      collections: s.collections.filter((c) => c.id !== id),
      folders: s.folders.filter((f) => f.collectionId !== id),
      requests: s.requests.filter((r) => r.collectionId !== id),
      openTabIds,
      activeRequestId:
        s.activeRequestId && removed.has(s.activeRequestId)
          ? (openTabIds[0] ?? null)
          : s.activeRequestId,
      responses,
      sendingId: aborting ? null : s.sendingId,
    })
  },

  createFolder: (collectionId) => {
    const id = uid('fold')
    set((s) => ({
      collections: s.collections.map((c) =>
        c.id === collectionId && c.collapsed ? { ...c, collapsed: false } : c,
      ),
      folders: [...s.folders, { id, name: 'New folder', collectionId, collapsed: false }],
    }))
    return id
  },

  renameFolder: (id, name) =>
    set((s) => ({
      folders: s.folders.map((f) => (f.id === id ? { ...f, name } : f)),
    })),

  deleteFolder: (id) =>
    set((s) => ({
      folders: s.folders.filter((f) => f.id !== id),
      requests: s.requests.map((r) => (r.folderId === id ? { ...r, folderId: undefined } : r)),
    })),

  toggleCollection: (id) =>
    set((s) => ({
      collections: s.collections.map((c) =>
        c.id === id ? { ...c, collapsed: !c.collapsed } : c,
      ),
    })),

  toggleFolder: (id) =>
    set((s) => ({
      folders: s.folders.map((f) => (f.id === id ? { ...f, collapsed: !f.collapsed } : f)),
    })),

  selectHistory: (entry) => {
    const snapshot = normalizeRequest(structuredClone(entry.request))
    set((s) => {
      const exists = s.requests.some((r) => r.id === snapshot.id)
      let collections = s.collections
      if (!exists) {
        if (!collections.some((c) => c.id === snapshot.collectionId)) {
          const restored = collections.find((c) => c.name === 'Restored')
          const colId = restored?.id ?? uid('col')
          if (!restored) collections = [...collections, { id: colId, name: 'Restored' }]
          snapshot.collectionId = colId
        }
        if (snapshot.folderId && !s.folders.some((f) => f.id === snapshot.folderId)) {
          snapshot.folderId = undefined
        }
      }
      return {
        collections,
        requests: exists
          ? s.requests.map((r) => (r.id === snapshot.id ? snapshot : r))
          : [...s.requests, snapshot],
        openTabIds: s.openTabIds.includes(snapshot.id)
          ? s.openTabIds
          : [...s.openTabIds, snapshot.id],
        activeRequestId: snapshot.id,
      }
    })
  },

  deleteHistory: (id) => set((s) => ({ history: s.history.filter((h) => h.id !== id) })),
  clearHistory: () => set({ history: [] }),

  importCollections: (data) => {
    const oldIds = new Set(get().requests.map((r) => r.id))
    set({
      collections: data.collections,
      folders: data.folders,
      requests: data.requests.map(normalizeRequest),
    })
    const added = data.requests.filter((r) => !oldIds.has(r.id))
    if (added[0]) get().openTab(added[0].id)
    get().showToast(`Imported ${added.length} ${added.length === 1 ? 'request' : 'requests'}`)
  },

  importOpenApi: ({ collection, folders, requests, baseUrl }) => {
    set((s) => {
      const absolute =
        baseUrl && /^https?:\/\//i.test(baseUrl) ? baseUrl.replace(/\/$/, '') : ''
      const usesPlaceholder = requests.some((r) => r.url.includes('{{baseUrl}}'))
      let environments = s.environments

      if (usesPlaceholder || absolute) {
        environments = s.environments.map((env) => {
          if (env.id !== s.activeEnvId) return env
          const existing = env.variables.find((v) => v.key === 'baseUrl')
          if (existing) {
            if (!absolute || existing.value.trim()) return env
            return {
              ...env,
              variables: env.variables.map((v) =>
                v.key === 'baseUrl' ? { ...v, value: absolute } : v,
              ),
            }
          }
          return {
            ...env,
            variables: [
              ...env.variables,
              {
                id: uid('var'),
                key: 'baseUrl',
                value: absolute || 'https://api.example.com',
                enabled: true,
              },
            ],
          }
        })
      }

      return {
        collections: [...s.collections, collection],
        folders: [...s.folders, ...folders],
        requests: [...s.requests, ...requests],
        environments,
      }
    })
    if (requests[0]) get().openTab(requests[0].id)
    get().showToast(`Imported ${requests.length} ${requests.length === 1 ? 'request' : 'requests'}`)
  },

  replaceWorkspace: (data) => {
    set({
      ...normalizeState(data),
      responses: {},
      sendingId: null,
      modal: null,
    })
  },

  resetWorkspace: () => {
    clearStoredState()
    const fresh = getDefaultState()
    set({
      ...fresh,
      modal: null,
      requestTab: 'params',
      responseTab: 'body',
      responses: {},
      sendingId: null,
      splitRatio: 0.48,
      toast: '',
    })
  },

  cancelRequest: () => {
    abortController?.abort()
  },

  sendRequest: async () => {
    const s = get()
    const request =
      s.requests.find((r) => r.id === s.activeRequestId) ??
      s.requests.find((r) => r.id === s.openTabIds[0])
    if (!request?.url.trim()) return

    abortController?.abort()
    const controller = new AbortController()
    abortController = controller

    const requestId = request.id
    const env = s.environments.find((e) => e.id === s.activeEnvId)

    set({
      sendingId: requestId,
      responses: { ...s.responses, [requestId]: null },
      responseTab: 'body',
    })

    const res = await executeRequest(request, env, {
      signal: controller.signal,
      useProxy: s.useCorsProxy,
    })

    set((curr) => {
      if (!curr.openTabIds.includes(requestId)) {
        return {
          sendingId: curr.sendingId === requestId ? null : curr.sendingId,
        }
      }
      return {
        responses: { ...curr.responses, [requestId]: res },
        sendingId: curr.sendingId === requestId ? null : curr.sendingId,
        history:
          res.statusText === 'Cancelled'
            ? curr.history
            : [
                {
                  id: uid('hist'),
                  request: structuredClone(request),
                  status: res.status,
                  statusText: res.statusText,
                  duration: res.duration,
                  size: res.size,
                  timestamp: Date.now(),
                },
                ...curr.history,
              ].slice(0, curr.historyLimit),
      }
    })
  },
}))

function persist() {
  const state = useStudioStore.getState()
  saveState({
    collections: state.collections,
    folders: state.folders,
    requests: state.requests,
    environments: state.environments,
    activeEnvId: state.activeEnvId,
    activeRequestId: state.activeRequestId,
    openTabIds: state.openTabIds,
    useCorsProxy: state.useCorsProxy,
    history: state.history,
    sidebarWidth: state.sidebarWidth,
    historyLimit: state.historyLimit,
  })
}

let saveTimer: number | null = null

useStudioStore.subscribe(() => {
  if (saveTimer) window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    saveTimer = null
    persist()
  }, 400)
})

window.addEventListener('pagehide', () => {
  if (saveTimer) {
    window.clearTimeout(saveTimer)
    saveTimer = null
    persist()
  }
})
