import type { ApiRequest, Collection, Environment, Folder, HistoryEntry } from '../types'
import {
  collections as sampleCollections,
  environments as sampleEnvironments,
  folders as sampleFolders,
  requests as sampleRequests,
} from '../data/sample'

const STORAGE_KEY = 'api-studio:v1'
export const DEFAULT_HISTORY_LIMIT = 100

export type PersistedState = {
  collections: Collection[]
  folders: Folder[]
  requests: ApiRequest[]
  environments: Environment[]
  activeEnvId: string
  activeRequestId: string | null
  openTabIds: string[]
  useCorsProxy: boolean
  history: HistoryEntry[]
  sidebarWidth: number
  historyLimit: number
}

export function getDefaultState(): PersistedState {
  const firstId = sampleRequests[0]?.id ?? null
  return {
    collections: structuredClone(sampleCollections),
    folders: structuredClone(sampleFolders),
    requests: structuredClone(sampleRequests),
    environments: structuredClone(sampleEnvironments),
    activeEnvId: sampleEnvironments[0]?.id ?? '',
    activeRequestId: firstId,
    openTabIds: firstId ? [firstId] : [],
    useCorsProxy: false,
    history: [],
    sidebarWidth: 280,
    historyLimit: DEFAULT_HISTORY_LIMIT,
  }
}

export function normalizeRequest(req: ApiRequest): ApiRequest {
  return {
    ...req,
    name: req.name ?? 'Untitled',
    method: req.method ?? 'GET',
    url: req.url ?? '',
    headers: req.headers ?? [],
    params: req.params ?? [],
    body: {
      type: req.body?.type ?? 'none',
      content: req.body?.content ?? '',
      formData: req.body?.formData ?? [],
    },
    auth: req.auth ?? { type: 'none' },
  }
}

// Drops tabs, folders and requests that point at things that no longer exist,
// so a hand-edited or partially imported workspace can't crash the UI.
export function normalizeState(input: Partial<PersistedState>): PersistedState {
  const defaults = getDefaultState()

  const collections = Array.isArray(input.collections) ? input.collections : defaults.collections
  const collectionIds = new Set(collections.map((c) => c.id))
  const folders = (Array.isArray(input.folders) ? input.folders : defaults.folders).filter((f) =>
    collectionIds.has(f.collectionId),
  )
  const folderIds = new Set(folders.map((f) => f.id))
  const requests = (Array.isArray(input.requests) ? input.requests : defaults.requests)
    .filter((r) => collectionIds.has(r.collectionId))
    .map((r) => normalizeRequest(r.folderId && !folderIds.has(r.folderId) ? { ...r, folderId: undefined } : r))

  const requestIds = new Set(requests.map((r) => r.id))
  const openTabIds = (Array.isArray(input.openTabIds) ? input.openTabIds : []).filter((id) =>
    requestIds.has(id),
  )
  const activeRequestId =
    input.activeRequestId && requestIds.has(input.activeRequestId)
      ? input.activeRequestId
      : (openTabIds[0] ?? null)
  if (activeRequestId && !openTabIds.includes(activeRequestId)) openTabIds.push(activeRequestId)

  const environments = Array.isArray(input.environments) ? input.environments : defaults.environments
  const activeEnvId = environments.some((e) => e.id === input.activeEnvId)
    ? (input.activeEnvId as string)
    : (environments[0]?.id ?? '')

  const historyLimit =
    typeof input.historyLimit === 'number' && input.historyLimit > 0
      ? input.historyLimit
      : DEFAULT_HISTORY_LIMIT

  return {
    collections,
    folders,
    requests,
    environments,
    activeEnvId,
    activeRequestId,
    openTabIds,
    useCorsProxy: Boolean(input.useCorsProxy),
    history: Array.isArray(input.history)
      ? input.history.filter((h) => h?.request).slice(0, historyLimit)
      : [],
    sidebarWidth:
      typeof input.sidebarWidth === 'number' ? input.sidebarWidth : defaults.sidebarWidth,
    historyLimit,
  }
}

export function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return getDefaultState()
    return normalizeState(JSON.parse(raw) as Partial<PersistedState>)
  } catch {
    return getDefaultState()
  }
}

export function saveState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Quota exceeded or storage disabled; the session keeps working in memory.
  }
}

export function clearStoredState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    return
  }
}
