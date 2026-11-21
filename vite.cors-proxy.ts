import type { Plugin } from 'vite'
import { handleProxy } from './server/forward.mjs'

export function corsProxyPlugin(): Plugin {
  return {
    name: 'cors-proxy',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/__proxy')) {
          next()
          return
        }
        void handleProxy(req, res, { allowPrivate: true })
      })
    },
  }
}
