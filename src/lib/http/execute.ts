import type { ApiRequest, Environment, ResponseData } from '../../types'
import { buildRequest } from './buildRequest'
import { getEnabledVariables } from './variables'

type ExecuteOptions = {
  signal?: AbortSignal
  useProxy?: boolean
}

function headersToRecord(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {}
  headers.forEach((value, key) => {
    out[key] = value
  })
  return out
}

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length
}

export async function executeRequest(
  request: ApiRequest,
  environment: Environment | undefined,
  options: ExecuteOptions = {},
): Promise<ResponseData> {
  const variables = getEnabledVariables(environment)
  const started = performance.now()

  let built
  try {
    built = buildRequest(request, variables)
  } catch (err) {
    return {
      status: 0,
      statusText: 'Error',
      headers: {},
      body: err instanceof Error ? err.message : 'Failed to build request',
      duration: Math.round(performance.now() - started),
      size: 0,
      error: true,
    }
  }

  try {
    const fetchUrl = options.useProxy
      ? `/__proxy?url=${encodeURIComponent(built.url)}`
      : built.url

    const res = await fetch(fetchUrl, {
      method: built.method,
      headers: built.headers,
      body: built.body,
      signal: options.signal,
    })

    const duration = Math.round(performance.now() - started)
    const contentType = res.headers.get('content-type')
    const rawText = await res.text()
    const headers = headersToRecord(res.headers)

    if (options.useProxy && headers['x-proxy-error']) {
      return {
        status: 0,
        statusText: 'Proxy Error',
        headers: {},
        body: rawText,
        duration,
        size: 0,
        error: true,
      }
    }

    if (options.useProxy && headers['x-proxy-set-cookie']) {
      headers['set-cookie'] = headers['x-proxy-set-cookie']
      delete headers['x-proxy-set-cookie']
    }

    return {
      status: res.status,
      statusText: res.statusText || statusTextFallback(res.status),
      headers,
      body: rawText,
      duration,
      size: byteLength(rawText),
      contentType: contentType ?? undefined,
      error: false,
    }
  } catch (err) {
    const duration = Math.round(performance.now() - started)
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        status: 0,
        statusText: 'Cancelled',
        headers: {},
        body: 'Request was cancelled',
        duration,
        size: 0,
        error: true,
      }
    }

    const detail = err instanceof Error ? err.message : 'Unknown network error'
    return {
      status: 0,
      statusText: 'Network Error',
      headers: {},
      body: explainNetworkFailure(detail, built.url, Boolean(options.useProxy)),
      duration,
      size: 0,
      error: true,
    }
  }
}

function explainNetworkFailure(detail: string, url: string, usedProxy: boolean): string {
  const host = URL.parse(url)?.host ?? url

  if (usedProxy) return `${detail}\n\nHost: ${host}`

  // Browsers report CORS rejections, DNS failures and refused connections
  // with the same opaque TypeError, so the cause can't be told apart here.
  return [
    `${detail} (${host})`,
    '',
    'The browser blocked the request or the host is unreachable.',
    'If the API does not send CORS headers, turn on the CORS proxy.',
  ].join('\n')
}

const STATUS_TEXT: Record<number, string> = {
  100: 'Continue',
  101: 'Switching Protocols',
  200: 'OK',
  201: 'Created',
  202: 'Accepted',
  204: 'No Content',
  206: 'Partial Content',
  301: 'Moved Permanently',
  302: 'Found',
  303: 'See Other',
  304: 'Not Modified',
  307: 'Temporary Redirect',
  308: 'Permanent Redirect',
  400: 'Bad Request',
  401: 'Unauthorized',
  402: 'Payment Required',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  406: 'Not Acceptable',
  408: 'Request Timeout',
  409: 'Conflict',
  410: 'Gone',
  413: 'Content Too Large',
  415: 'Unsupported Media Type',
  418: "I'm a teapot",
  422: 'Unprocessable Content',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  501: 'Not Implemented',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
}

function statusTextFallback(status: number): string {
  return STATUS_TEXT[status] ?? ''
}
