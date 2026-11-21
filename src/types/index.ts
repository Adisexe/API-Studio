export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS'

export type AuthType = 'none' | 'bearer' | 'basic' | 'apiKey'

export type BodyType = 'none' | 'json' | 'raw' | 'form-data' | 'x-www-form-urlencoded'

export type KeyValuePair = {
  id: string
  key: string
  value: string
  enabled: boolean
}

export type AuthConfig = {
  type: AuthType
  bearerToken?: string
  basicUsername?: string
  basicPassword?: string
  apiKeyName?: string
  apiKeyValue?: string
  apiKeyIn?: 'header' | 'query'
}

export type RequestBody = {
  type: BodyType
  content: string
  formData?: KeyValuePair[]
}

export type ApiRequest = {
  id: string
  name: string
  method: HttpMethod
  url: string
  headers: KeyValuePair[]
  params: KeyValuePair[]
  body: RequestBody
  auth: AuthConfig
  folderId?: string
  collectionId: string
}

export type Folder = {
  id: string
  name: string
  collectionId: string
  collapsed?: boolean
}

export type Collection = {
  id: string
  name: string
  collapsed?: boolean
}

export type HistoryEntry = {
  id: string
  request: ApiRequest
  status: number
  statusText: string
  duration: number
  size: number
  timestamp: number
}

export type EnvironmentVariable = {
  id: string
  key: string
  value: string
  enabled: boolean
}

export type Environment = {
  id: string
  name: string
  variables: EnvironmentVariable[]
}

export type ResponseData = {
  status: number
  statusText: string
  headers: Record<string, string>
  body: string
  duration: number
  size: number
  error?: boolean
  contentType?: string
}

export type SidebarTab = 'collections' | 'history'
export type RequestTab = 'params' | 'headers' | 'body' | 'auth'
export type ResponseTab = 'body' | 'headers'
export type CodeGenTarget = 'fetch' | 'axios' | 'curl'
export type ModalType =
  | 'codegen'
  | 'environment'
  | 'import'
  | 'export'
  | 'openapi'
  | 'json-validator'
  | 'settings'
  | null
