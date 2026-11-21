import type { ApiRequest, AuthConfig, KeyValuePair, RequestBody } from '../../types'
import { resolveKeyValuePairs, resolveVariables } from './variables'

type BodySpec =
  | { kind: 'none' }
  | { kind: 'text'; text: string }
  | { kind: 'urlencoded'; pairs: [string, string][] }
  | { kind: 'multipart'; pairs: [string, string][] }

export type RequestSpec = {
  url: string
  method: string
  headers: Record<string, string>
  body: BodySpec
}

type BuiltRequest = {
  url: string
  method: string
  headers: Record<string, string>
  body: BodyInit | undefined
}

function activePairs(pairs: KeyValuePair[], variables: Record<string, string>): [string, string][] {
  return resolveKeyValuePairs(
    pairs.filter((p) => p.enabled && p.key.trim()),
    variables,
  ).map((p) => [p.key, p.value])
}

function base64(text: string): string {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function findHeader(headers: Record<string, string>, name: string): string | undefined {
  const lower = name.toLowerCase()
  return Object.keys(headers).find((k) => k.toLowerCase() === lower)
}

function deleteHeader(headers: Record<string, string>, name: string): void {
  const key = findHeader(headers, name)
  if (key) delete headers[key]
}

function applyAuth(
  auth: AuthConfig,
  headers: Record<string, string>,
  query: [string, string][],
  variables: Record<string, string>,
): void {
  if (auth.type === 'bearer') {
    const token = resolveVariables(auth.bearerToken ?? '', variables)
    if (token) headers['Authorization'] = `Bearer ${token}`
  } else if (auth.type === 'basic') {
    const user = resolveVariables(auth.basicUsername ?? '', variables)
    const pass = resolveVariables(auth.basicPassword ?? '', variables)
    headers['Authorization'] = `Basic ${base64(`${user}:${pass}`)}`
  } else if (auth.type === 'apiKey') {
    const name = resolveVariables(auth.apiKeyName ?? '', variables)
    const value = resolveVariables(auth.apiKeyValue ?? '', variables)
    if (!name) return
    if (auth.apiKeyIn === 'query') query.push([name, value])
    else headers[name] = value
  }
}

function describeBody(
  body: RequestBody,
  headers: Record<string, string>,
  variables: Record<string, string>,
): BodySpec {
  switch (body.type) {
    case 'json':
      if (!findHeader(headers, 'content-type')) headers['Content-Type'] = 'application/json'
      return { kind: 'text', text: resolveVariables(body.content, variables) }
    case 'raw':
      return { kind: 'text', text: resolveVariables(body.content, variables) }
    case 'x-www-form-urlencoded':
      if (!findHeader(headers, 'content-type')) {
        headers['Content-Type'] = 'application/x-www-form-urlencoded'
      }
      return { kind: 'urlencoded', pairs: activePairs(body.formData ?? [], variables) }
    case 'form-data':
      // The multipart boundary has to come from whoever encodes the body.
      deleteHeader(headers, 'content-type')
      return { kind: 'multipart', pairs: activePairs(body.formData ?? [], variables) }
    default:
      return { kind: 'none' }
  }
}

function appendQuery(url: string, pairs: [string, string][]): string {
  if (!pairs.length) return url
  const hashAt = url.indexOf('#')
  const base = hashAt === -1 ? url : url.slice(0, hashAt)
  const hash = hashAt === -1 ? '' : url.slice(hashAt)
  const query = new URLSearchParams(pairs)
    .toString()
    .replace(/%7B%7B(.+?)%7D%7D/gi, (_, name: string) => `{{${decodeURIComponent(name)}}}`)
  const sep = base.includes('?') ? (base.endsWith('?') || base.endsWith('&') ? '' : '&') : '?'
  return `${base}${sep}${query}${hash}`
}

export function describeRequest(
  request: ApiRequest,
  variables: Record<string, string>,
): RequestSpec {
  let url = resolveVariables(request.url.trim(), variables)
  if (url && !/^https?:\/\//i.test(url) && !url.startsWith('{{')) url = `http://${url}`

  const query = activePairs(request.params, variables)
  const headers: Record<string, string> = Object.fromEntries(
    activePairs(request.headers, variables),
  )
  applyAuth(request.auth, headers, query, variables)

  const canHaveBody = request.method !== 'GET' && request.method !== 'HEAD'
  const body = canHaveBody
    ? describeBody(request.body, headers, variables)
    : ({ kind: 'none' } as const)

  return { url: appendQuery(url, query), method: request.method, headers, body }
}

export function buildRequest(request: ApiRequest, variables: Record<string, string>): BuiltRequest {
  const spec = describeRequest(request, variables)
  if (!spec.url) throw new Error('URL is empty')

  const unresolved = spec.url.match(/\{\{\s*([^{}\s]+)\s*\}\}/)
  if (unresolved) throw new Error(`Variable {{${unresolved[1]}}} is not defined in the active environment`)

  let url: URL
  try {
    url = new URL(spec.url)
  } catch {
    throw new Error(`Invalid URL: ${spec.url}`)
  }

  let body: BodyInit | undefined
  if (spec.body.kind === 'text') {
    body = spec.body.text
  } else if (spec.body.kind === 'urlencoded') {
    body = new URLSearchParams(spec.body.pairs).toString()
  } else if (spec.body.kind === 'multipart') {
    const form = new FormData()
    for (const [k, v] of spec.body.pairs) form.append(k, v)
    body = form
  }

  return { url: url.toString(), method: spec.method, headers: spec.headers, body }
}
