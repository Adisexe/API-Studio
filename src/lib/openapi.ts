import type { ApiRequest, Collection, Folder, HttpMethod } from '../types'
import { uid } from './utils'

type OpenApiEndpoint = {
  method: HttpMethod
  path: string
  summary: string
}

type OpenApiImportResult = {
  collection: Collection
  folders: Folder[]
  requests: ApiRequest[]
  endpoints: OpenApiEndpoint[]
  title: string
  baseUrl: string
}

const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options'])

export function parseOpenApiSpec(raw: string): {
  endpoints: OpenApiEndpoint[]
  title: string
  baseUrl: string
} {
  let doc: {
    info?: { title?: string }
    servers?: { url?: string; variables?: Record<string, { default?: string }> }[]
    host?: string
    basePath?: string
    schemes?: string[]
    paths?: Record<string, Record<string, { summary?: string; operationId?: string }>>
  }
  try {
    doc = JSON.parse(raw)
  } catch {
    throw new Error('Not valid JSON. YAML specs need to be converted to JSON first.')
  }

  const title = doc.info?.title ?? 'Imported API'
  const server = doc.servers?.[0]
  let baseUrl = (server?.url ?? '').replace(
    /\{(\w+)\}/g,
    (match, name: string) => server?.variables?.[name]?.default ?? match,
  )
  if (!baseUrl && doc.host) {
    const scheme = doc.schemes?.[0] ?? 'https'
    baseUrl = `${scheme}://${doc.host}${doc.basePath ?? ''}`
  }
  if (!/^https?:\/\//i.test(baseUrl)) {
    baseUrl = `{{baseUrl}}${baseUrl && !baseUrl.startsWith('/') ? '/' : ''}${baseUrl}`
  }

  const endpoints: OpenApiEndpoint[] = []
  const paths = doc.paths ?? {}

  for (const [path, methods] of Object.entries(paths)) {
    if (!methods || typeof methods !== 'object') continue
    for (const [method, op] of Object.entries(methods)) {
      if (!HTTP_METHODS.has(method.toLowerCase())) continue
      const m = method.toUpperCase() as HttpMethod
      endpoints.push({
        method: m,
        path,
        summary: op?.summary || op?.operationId || `${m} ${path}`,
      })
    }
  }

  if (endpoints.length === 0) {
    throw new Error('No endpoints found in this specification')
  }

  return { endpoints, title, baseUrl }
}

export function openApiToCollection(raw: string): OpenApiImportResult {
  const { endpoints, title, baseUrl } = parseOpenApiSpec(raw)
  const collectionId = uid('col')
  const collection: Collection = { id: collectionId, name: title, collapsed: false }

  const folderMap = new Map<string, Folder>()
  const folders: Folder[] = []
  const requests: ApiRequest[] = []

  for (const ep of endpoints) {
    const segment = ep.path.replace(/^\//, '').split('/')[0] || 'root'
    let folder = folderMap.get(segment)
    if (!folder) {
      folder = {
        id: uid('fold'),
        name: segment,
        collectionId,
        collapsed: false,
      }
      folderMap.set(segment, folder)
      folders.push(folder)
    }

    const needsBody = ['POST', 'PUT', 'PATCH'].includes(ep.method)
    requests.push({
      id: uid('req'),
      name: ep.summary,
      method: ep.method,
      url: `${baseUrl.replace(/\/$/, '')}${ep.path.startsWith('/') ? ep.path : `/${ep.path}`}`,
      collectionId,
      folderId: folder.id,
      headers: needsBody
        ? [{ id: uid('h'), key: 'Content-Type', value: 'application/json', enabled: true }]
        : [{ id: uid('h'), key: 'Accept', value: 'application/json', enabled: true }],
      params: [],
      body: {
        type: needsBody ? 'json' : 'none',
        content: needsBody ? '{}' : '',
        formData: [],
      },
      auth: { type: 'none' },
    })
  }

  return { collection, folders, requests, endpoints, title, baseUrl }
}
