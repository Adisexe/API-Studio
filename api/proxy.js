import { handleProxy } from '../server/forward.mjs'

export default function handler(req, res) {
  return handleProxy(req, res)
}
