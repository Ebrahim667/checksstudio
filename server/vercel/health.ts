import type { IncomingMessage, ServerResponse } from 'node:http'
import { handleHealth } from '../handlers'

/** Vercel function: GET /api/health */
export default function health(req: IncomingMessage, res: ServerResponse) {
  handleHealth(req, res)
}
