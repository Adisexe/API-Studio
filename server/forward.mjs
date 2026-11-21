import { lookup } from 'node:dns/promises'
import net from 'node:net'

const MAX_BODY = 10 * 1024 * 1024
const MAX_REDIRECTS = 5
const TIMEOUT_MS = 30_000

const DROP_REQUEST = new Set([
  'host',
  'connection',
  'content-length',
  'transfer-encoding',
  'keep-alive',
  'te',
  'trailer',
  'upgrade',
  'proxy-authorization',
  'accept-encoding',
  'origin',
  'referer',
  'cookie',
  'forwarded',
  'x-real-ip',
])
const DROP_REQUEST_PREFIX = ['sec-', 'x-forwarded-', 'x-vercel-', 'cf-']

const DROP_RESPONSE = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-encoding',
  'content-length',
  'set-cookie',
])

class ProxyError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function isPrivateAddress(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number)
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    )
  }
  const v = ip.toLowerCase()
  if (v === '::' || v === '::1') return true
  if (v.startsWith('::ffff:')) return isPrivateAddress(v.slice(7))
  return v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80')
}

async function assertPublicHost(url) {
  const host = url.hostname.replace(/^\[|\]$/g, '')
  let addresses
  if (net.isIP(host)) {
    addresses = [host]
  } else {
    try {
      addresses = (await lookup(host, { all: true })).map((a) => a.address)
    } catch {
      throw new ProxyError(502, `Could not resolve ${host}`)
    }
  }
  if (addresses.some(isPrivateAddress)) {
    throw new ProxyError(403, `${host} resolves to a private address`)
  }
}

function parseTarget(raw) {
  let url
  try {
    url = new URL(raw)
  } catch {
    throw new ProxyError(400, 'Invalid target URL')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ProxyError(400, 'Only http and https targets are supported')
  }
  return url
}

function requestHeaders(incoming) {
  const out = {}
  for (const [key, value] of Object.entries(incoming)) {
    const k = key.toLowerCase()
    if (value == null || DROP_REQUEST.has(k)) continue
    if (DROP_REQUEST_PREFIX.some((p) => k.startsWith(p))) continue
    out[k] = Array.isArray(value) ? value.join(', ') : value
  }
  return out
}

function responseHeaders(upstream) {
  const out = {}
  upstream.headers.forEach((value, key) => {
    if (!DROP_RESPONSE.has(key)) out[key] = value
  })
  const cookies = upstream.headers.getSetCookie?.() ?? []
  // Cookies may contain commas; join with a rare separator the client splits on.
  if (cookies.length) out['x-proxy-set-cookie'] = cookies.join('\n')
  return out
}

async function readBody(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return undefined
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY) throw new ProxyError(413, 'Request body too large')
    chunks.push(chunk)
  }
  return size ? Buffer.concat(chunks) : undefined
}

async function forward(req, { allowPrivate }) {
  const target = new URL(req.url ?? '', 'http://localhost').searchParams.get('url')
  if (!target) throw new ProxyError(400, 'Missing url query parameter')

  const origin = parseTarget(target)
  let url = origin
  let method = (req.method ?? 'GET').toUpperCase()
  let body = await readBody(req)
  const headers = requestHeaders(req.headers)

  for (let hop = 0; ; hop++) {
    if (!allowPrivate) await assertPublicHost(url)

    let upstream
    try {
      upstream = await fetch(url, {
        method,
        headers,
        body,
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
    } catch (err) {
      if (err?.name === 'TimeoutError') throw new ProxyError(504, 'Upstream timed out')
      const code = err?.cause?.code
      throw new ProxyError(502, code ? `${code} ${url.host}` : String(err?.message ?? err))
    }

    const location = upstream.headers.get('location')
    if (upstream.status >= 300 && upstream.status < 400 && location && hop < MAX_REDIRECTS) {
      url = parseTarget(new URL(location, url).href)
      if (url.origin !== origin.origin) delete headers.authorization
      if (upstream.status === 303 || (upstream.status <= 302 && method === 'POST')) {
        method = 'GET'
        body = undefined
        delete headers['content-type']
      }
      continue
    }

    return {
      status: upstream.status,
      headers: responseHeaders(upstream),
      body: Buffer.from(await upstream.arrayBuffer()),
    }
  }
}

export async function handleProxy(req, res, { allowPrivate = false } = {}) {
  let result
  try {
    result = await forward(req, { allowPrivate })
  } catch (err) {
    const status = err instanceof ProxyError ? err.status : 500
    result = {
      status,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'x-proxy-error': '1' },
      body: Buffer.from(err instanceof Error ? err.message : String(err)),
    }
  }
  res.writeHead(result.status, { ...result.headers, 'content-length': result.body.length })
  res.end(result.body)
}
