import type { Environment } from '../../types'

const VAR_RE = /\{\{\s*([^{}\s]+)\s*\}\}/g

export function getEnabledVariables(env: Environment | undefined): Record<string, string> {
  if (!env) return {}
  const map: Record<string, string> = {}
  for (const v of env.variables) {
    if (v.enabled && v.key.trim()) {
      map[v.key.trim()] = v.value
    }
  }
  return map
}

export function resolveVariables(input: string, variables: Record<string, string>): string {
  if (!input) return input
  return input.replace(VAR_RE, (_, key: string) => {
    if (Object.prototype.hasOwnProperty.call(variables, key)) {
      return variables[key]
    }
    return `{{${key}}}`
  })
}

export function resolveKeyValuePairs<T extends { key: string; value: string }>(
  pairs: T[],
  variables: Record<string, string>,
): T[] {
  return pairs.map((p) => ({
    ...p,
    key: resolveVariables(p.key, variables),
    value: resolveVariables(p.value, variables),
  }))
}
