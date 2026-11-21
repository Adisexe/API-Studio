import type { ApiRequest, Collection, Environment, Folder, KeyValuePair } from '../types'

const json: KeyValuePair = {
  id: 'h-ct',
  key: 'Content-Type',
  value: 'application/json',
  enabled: true,
}

function req(
  r: Pick<ApiRequest, 'id' | 'name' | 'method' | 'url' | 'collectionId'> & Partial<ApiRequest>,
): ApiRequest {
  return {
    headers: [],
    params: [],
    body: { type: 'none', content: '', formData: [] },
    auth: { type: 'none' },
    ...r,
  }
}

export const collections: Collection[] = [
  { id: 'jsonplaceholder', name: 'JSONPlaceholder', collapsed: false },
  { id: 'httpbin', name: 'httpbin', collapsed: false },
]

export const folders: Folder[] = [
  { id: 'jp-users', name: 'users', collectionId: 'jsonplaceholder', collapsed: false },
  { id: 'jp-posts', name: 'posts', collectionId: 'jsonplaceholder', collapsed: false },
  { id: 'hb-auth', name: 'auth', collectionId: 'httpbin', collapsed: true },
]

export const requests: ApiRequest[] = [
  req({
    id: 'jp-users-list',
    name: 'List users',
    method: 'GET',
    url: '{{jsonplaceholder}}/users',
    collectionId: 'jsonplaceholder',
    folderId: 'jp-users',
  }),
  req({
    id: 'jp-users-get',
    name: 'User 1',
    method: 'GET',
    url: '{{jsonplaceholder}}/users/1',
    collectionId: 'jsonplaceholder',
    folderId: 'jp-users',
  }),
  req({
    id: 'jp-posts-by-user',
    name: 'Posts by user',
    method: 'GET',
    url: '{{jsonplaceholder}}/posts',
    collectionId: 'jsonplaceholder',
    folderId: 'jp-posts',
    params: [{ id: 'p-user', key: 'userId', value: '1', enabled: true }],
  }),
  req({
    id: 'jp-posts-create',
    name: 'New post',
    method: 'POST',
    url: '{{jsonplaceholder}}/posts',
    collectionId: 'jsonplaceholder',
    folderId: 'jp-posts',
    headers: [json],
    body: {
      type: 'json',
      content: '{\n  "userId": 1,\n  "title": "test",\n  "body": "test"\n}',
      formData: [],
    },
  }),
  req({
    id: 'jp-posts-patch',
    name: 'Rename post 1',
    method: 'PATCH',
    url: '{{jsonplaceholder}}/posts/1',
    collectionId: 'jsonplaceholder',
    folderId: 'jp-posts',
    headers: [json],
    body: { type: 'json', content: '{\n  "title": "renamed"\n}', formData: [] },
  }),
  req({
    id: 'jp-posts-delete',
    name: 'Delete post 1',
    method: 'DELETE',
    url: '{{jsonplaceholder}}/posts/1',
    collectionId: 'jsonplaceholder',
    folderId: 'jp-posts',
  }),
  req({
    id: 'hb-anything',
    name: 'Echo',
    method: 'POST',
    url: '{{httpbin}}/anything',
    collectionId: 'httpbin',
    params: [{ id: 'p-q', key: 'q', value: '1', enabled: true }],
    headers: [json],
    body: { type: 'json', content: '{\n  "id": 9007199254740993\n}', formData: [] },
  }),
  req({
    id: 'hb-status',
    name: 'Status 418',
    method: 'GET',
    url: '{{httpbin}}/status/418',
    collectionId: 'httpbin',
  }),
  req({
    id: 'hb-delay',
    name: 'Delay 3s',
    method: 'GET',
    url: '{{httpbin}}/delay/3',
    collectionId: 'httpbin',
  }),
  req({
    id: 'hb-basic',
    name: 'Basic',
    method: 'GET',
    url: '{{httpbin}}/basic-auth/user/pass',
    collectionId: 'httpbin',
    folderId: 'hb-auth',
    auth: { type: 'basic', basicUsername: 'user', basicPassword: 'pass' },
  }),
  req({
    id: 'hb-bearer',
    name: 'Bearer',
    method: 'GET',
    url: '{{httpbin}}/bearer',
    collectionId: 'httpbin',
    folderId: 'hb-auth',
    auth: { type: 'bearer', bearerToken: '{{token}}' },
  }),
]

export const environments: Environment[] = [
  {
    id: 'public',
    name: 'Public',
    variables: [
      {
        id: 'v-jp',
        key: 'jsonplaceholder',
        value: 'https://jsonplaceholder.typicode.com',
        enabled: true,
      },
      { id: 'v-hb', key: 'httpbin', value: 'https://httpbin.org', enabled: true },
      { id: 'v-token', key: 'token', value: 'demo-token', enabled: true },
    ],
  },
]
