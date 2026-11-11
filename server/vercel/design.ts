import type { IncomingMessage, ServerResponse } from 'node:http'
import { handleDesign } from '../handlers'
import { readJson } from './body'

/** Vercel function: POST /api/design (streams server-sent events). */
export default async function design(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405
    res.setHeader('Allow', 'POST')
    res.end()
    return
  }
  await handleDesign(req, res, await readJson(req))
}
