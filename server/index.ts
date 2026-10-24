import express, { type Request, type Response } from 'express'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AiEvent, AiHealth, AiRequest } from '../src/ai/contract'
import { AI_PROMPT_LIMIT } from '../src/ai/contract'
import { MODEL, runDesignAgent } from './agent/graph'

/**
 * The AI server. It exists so the API key never reaches the browser.
 * In development Vite proxies /api here; in production it also serves dist/.
 */

const PORT = Number(process.env.PORT ?? 8787)
const configured = !!process.env.ANTHROPIC_API_KEY

const app = express()
app.use(express.json({ limit: '256kb' }))

app.get('/api/health', (_req, res) => {
  const body: AiHealth = { ok: true, configured, model: MODEL }
  res.json(body)
})

function readRequest(body: unknown): AiRequest | string {
  const b = body as Partial<AiRequest> | undefined
  if (!b || typeof b.prompt !== 'string' || !b.prompt.trim()) return 'Write a prompt first.'
  if (b.prompt.length > AI_PROMPT_LIMIT) return `Keep the prompt under ${AI_PROMPT_LIMIT} characters.`
  if (!b.design || !Array.isArray(b.design.palette) || typeof b.design.warpFormula !== 'string') {
    return 'The current design is missing from the request.'
  }
  const scope = b.scope === 'colors' || b.scope === 'pattern' ? b.scope : 'all'
  const history = Array.isArray(b.history)
    ? b.history.filter(
        (t) => (t?.role === 'user' || t?.role === 'assistant') && typeof t.text === 'string',
      )
    : []
  return { prompt: b.prompt.trim(), design: b.design, scope, history }
}

/** Turns an API failure into something a designer can act on. */
function friendly(err: unknown): string {
  const status = (err as { status?: number })?.status
  if (status === 401 || status === 403) return 'The AI provider rejected the API key. Check ANTHROPIC_API_KEY.'
  if (status === 429) return 'The AI provider is rate-limiting requests. Wait a moment and try again.'
  if (status === 529 || (status !== undefined && status >= 500)) return 'The AI provider is busy. Try again shortly.'
  return 'The assistant hit a problem: ' + (err instanceof Error ? err.message : String(err))
}

app.post('/api/design', async (req: Request, res: Response) => {
  if (!configured) {
    res.status(503).json({ message: 'The AI server has no ANTHROPIC_API_KEY. Add it to .env and restart.' })
    return
  }
  const parsed = readRequest(req.body)
  if (typeof parsed === 'string') {
    res.status(400).json({ message: parsed })
    return
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })
  const send = (event: AiEvent) => res.write(`data: ${JSON.stringify(event)}\n\n`)

  // Stop paying for tokens as soon as the user cancels or closes the tab.
  const abort = new AbortController()
  res.on('close', () => {
    if (!res.writableEnded) abort.abort()
  })

  try {
    for await (const event of runDesignAgent(parsed, abort.signal)) send(event)
  } catch (err) {
    if (!abort.signal.aborted) {
      console.error('[ai] design failed:', err)
      send({ type: 'error', message: friendly(err) })
    }
  } finally {
    res.end()
  }
})

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../dist')
if (existsSync(dist)) app.use(express.static(dist))

app.listen(PORT, () => {
  console.log(`[ai] Cheaks AI server on http://localhost:${PORT} · model ${MODEL}`)
  if (!configured) console.warn('[ai] ANTHROPIC_API_KEY is not set — the assistant is disabled.')
})
