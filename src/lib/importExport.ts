import type { ApiRequest, Collection, Folder } from '../types'
import { uid } from './utils'

export type CollectionBundle = {
  version?: string
  collections: Collection[]
  folders: Folder[]
  requests: ApiRequest[]
}

function remappedId(map: Map<string, string>, oldId: string, prefix: string): string {
  const existing = map.get(oldId)
  if (existing) return existing
  const next = uid(prefix)
  map.set(oldId, next)
  return next
}

export function parseCollectionBundle(raw: string): CollectionBundle {
  const data = JSON.parse(raw) as Partial<CollectionBundle> & { collection?: Collection }

  let collections = Array.isArray(data.collections) ? data.collections : []
  if (collections.length === 0 && data.collection) {
    collections = [data.collection]
  }

  const folders = Array.isArray(data.folders) ? data.folders : []
  const requests = Array.isArray(data.requests) ? data.requests : []

  if (collections.length === 0 && requests.length === 0) {
    throw new Error('JSON must contain collections and/or requests')
  }

  return {
    version: data.version,
    collections,
    folders,
    requests,
  }
}

export function mergeCollectionBundle(
  existing: { collections: Collection[]; folders: Folder[]; requests: ApiRequest[] },
  bundle: CollectionBundle,
): { collections: Collection[]; folders: Folder[]; requests: ApiRequest[] } {
  const colMap = new Map<string, string>()
  const folderMap = new Map<string, string>()
  const reqMap = new Map<string, string>()

  const collections = bundle.collections.map((c) => {
    const id = remappedId(colMap, c.id, 'col')
    return { ...c, id, collapsed: false }
  })

  if (collections.length === 0 && bundle.requests.length > 0) {
    const id = uid('col')
    collections.push({
      id,
      name: 'Imported',
      collapsed: false,
    })
    colMap.set('__default__', id)
  }

  const defaultColId = collections[0]?.id

  const folders = bundle.folders.map((f) => {
    const id = remappedId(folderMap, f.id, 'fold')
    const collectionId =
      colMap.get(f.collectionId) ?? defaultColId ?? uid('col')
    return {
      ...f,
      id,
      collectionId,
      collapsed: false,
    }
  })

  const requests = bundle.requests.map((r) => {
    const id = remappedId(reqMap, r.id, 'req')
    const collectionId = colMap.get(r.collectionId) ?? defaultColId ?? collections[0].id
    const folderId = r.folderId ? folderMap.get(r.folderId) : undefined
    return {
      ...r,
      id,
      collectionId,
      folderId,
      headers: r.headers ?? [],
      params: r.params ?? [],
      body: {
        type: r.body?.type ?? 'none',
        content: r.body?.content ?? '',
        formData: r.body?.formData ?? [],
      },
      auth: r.auth ?? { type: 'none' },
    }
  })

  return {
    collections: [...existing.collections, ...collections],
    folders: [...existing.folders, ...folders],
    requests: [...existing.requests, ...requests],
  }
}
