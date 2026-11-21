import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleProxy } from './forward.mjs'

const distPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const port = Number(process.env.PORT) || 4173
const allowPrivate = process.env.PROXY_ALLOW_PRIVATE === '1'

const app = express()
app.disable('x-powered-by')

app.use('/__proxy', (req, res) => handleProxy(req, res, { allowPrivate }))

app.use(express.static(distPath))

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    next()
    return
  }
  res.sendFile(path.join(distPath, 'index.html'))
})

app.listen(port, () => {
  console.log(`http://localhost:${port}`)
})
