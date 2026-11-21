import type { BodyType, CodeGenTarget } from '../types'
import type { RequestSpec } from './http/buildRequest'
import { formatJson } from './json'

function sh(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`
}

function js(value: string): string {
  return `'${value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')}'`
}

function indent(text: string, by: string): string {
  return text.replace(/\n/g, `\n${by}`)
}

function objectLiteral(entries: [string, string][], pad: string): string {
  if (!entries.length) return '{}'
  const lines = entries.map(([k, v]) => `${pad}  ${js(k)}: ${js(v)},`)
  return `{\n${lines.join('\n')}\n${pad}}`
}

function jsonBody(spec: RequestSpec, bodyType: BodyType): string | null {
  if (bodyType !== 'json' || spec.body.kind !== 'text') return null
  return formatJson(spec.body.text)
}

function curl(spec: RequestSpec): string {
  const parts = [`curl ${sh(spec.url)}`]
  if (spec.method === 'HEAD') parts.push('--head')
  else if (spec.method !== 'GET') parts.push(`-X ${spec.method}`)

  for (const [k, v] of Object.entries(spec.headers)) parts.push(`-H ${sh(`${k}: ${v}`)}`)

  const { body } = spec
  if (body.kind === 'text' && body.text) parts.push(`--data-raw ${sh(body.text)}`)
  if (body.kind === 'urlencoded') {
    for (const [k, v] of body.pairs) parts.push(`--data-urlencode ${sh(`${k}=${v}`)}`)
  }
  if (body.kind === 'multipart') {
    for (const [k, v] of body.pairs) parts.push(`--form-string ${sh(`${k}=${v}`)}`)
  }

  return parts.join(' \\\n  ')
}

function fetchSnippet(spec: RequestSpec, bodyType: BodyType): string {
  const pre: string[] = []
  const opts: string[] = [`  method: ${js(spec.method)},`]
  const headers = Object.entries(spec.headers)
  if (headers.length) opts.push(`  headers: ${objectLiteral(headers, '  ')},`)

  const { body } = spec
  const json = jsonBody(spec, bodyType)
  if (json) {
    opts.push(`  body: JSON.stringify(${indent(json, '  ')}),`)
  } else if (body.kind === 'text' && body.text) {
    opts.push(`  body: ${js(body.text)},`)
  } else if (body.kind === 'urlencoded') {
    opts.push(`  body: new URLSearchParams(${indent(JSON.stringify(body.pairs, null, 2), '  ')}),`)
  } else if (body.kind === 'multipart') {
    pre.push('const form = new FormData();')
    for (const [k, v] of body.pairs) pre.push(`form.append(${js(k)}, ${js(v)});`)
    pre.push('')
    opts.push('  body: form,')
  }

  return [
    ...pre,
    `const response = await fetch(${js(spec.url)}, {`,
    ...opts,
    '});',
    '',
    'console.log(response.status, await response.text());',
  ].join('\n')
}

function axiosSnippet(spec: RequestSpec, bodyType: BodyType): string {
  const pre: string[] = ["import axios from 'axios';", '']
  const opts: string[] = [`  method: ${js(spec.method.toLowerCase())},`, `  url: ${js(spec.url)},`]
  const headers = Object.entries(spec.headers)
  if (headers.length) opts.push(`  headers: ${objectLiteral(headers, '  ')},`)

  const { body } = spec
  const json = jsonBody(spec, bodyType)
  if (json) {
    opts.push(`  data: ${indent(json, '  ')},`)
  } else if (body.kind === 'text' && body.text) {
    opts.push(`  data: ${js(body.text)},`)
  } else if (body.kind === 'urlencoded') {
    opts.push(`  data: new URLSearchParams(${indent(JSON.stringify(body.pairs, null, 2), '  ')}),`)
  } else if (body.kind === 'multipart') {
    pre.push('const form = new FormData();')
    for (const [k, v] of body.pairs) pre.push(`form.append(${js(k)}, ${js(v)});`)
    pre.push('')
    opts.push('  data: form,')
  }

  return [
    ...pre,
    'const response = await axios({',
    ...opts,
    '});',
    '',
    'console.log(response.status, response.data);',
  ].join('\n')
}

export function generateCode(spec: RequestSpec, bodyType: BodyType, target: CodeGenTarget): string {
  if (target === 'curl') return curl(spec)
  if (target === 'axios') return axiosSnippet(spec, bodyType)
  return fetchSnippet(spec, bodyType)
}
