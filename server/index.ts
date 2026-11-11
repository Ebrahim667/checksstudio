import express, { type Request, type Response } from 'express'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ConvexHttpClient } from 'convex/browser'
import type { AiEvent, AiHealth, AiRequest } from '../src/ai/contract'
import { AI_KEY_NAME, AI_PROMPT_LIMIT, quotaMessage } from '../src/ai/contract'
import { api } from '../convex/_generated/api'
import { asDesign } from '../src/lib/rules'
import { MODEL, runDesignAgent } from './agent/graph'

/**
 * The AI server. It exists so the API key never reaches the browser.
 * In development Vite proxies /api here; in production it also serves dist/.
 */

const PORT = Number(process.env.PORT ?? 8787)
const configured = !!process.env[AI_KEY_NAME]
/** Where accounts and AI allowances live. In dev this comes from .env.local (written by `npx convex dev`). */
const CONVEX_URL = process.env.CONVEX_URL || process.env.VITE_CONVEX_URL || ''

type Allowance = { ok: true } | { ok: false; status: number; body: { message: string; code?: 'auth' | 'quota'; resetAt?: number } }

/**
 * Only signed-in users may use the assistant, up to their daily allowance.
 * The browser sends its Convex sign-in token; Convex checks it and spends one
 * message — so neither the account check nor the limit can be skipped.
 */
async function spendAllowance(req: Request): Promise<Allowance> {
  const token = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1]
  const signIn = { ok: false as const, status: 401, body: { code: 'auth' as const, message: 'Sign up or sign in to use the AI assistant.' } }
  if (!token) return signIn
  if (!CONVEX_URL) {
    return { ok: false, status: 503, body: { message: 'The AI server is not connected to accounts. Set CONVEX_URL and restart it.' } }
  }
  const convex = new ConvexHttpClient(CONVEX_URL)
  convex.setAuth(token)
  try {
    const result = await convex.mutation(api.aiUsage.consume, {})
    if (result.ok) return { ok: true }
    if (result.reason === 'quota') {
      return { ok: false, status: 429, body: { code: 'quota', resetAt: result.resetAt, message: quotaMessage(result.resetAt) } }
    }
    return signIn
  } catch (err) {
    // An expired or forged token is rejected by Convex itself.
    if (/auth|token|jwt|unauthenticated/i.test(String(err))) return signIn
    console.error('[ai] allowance check failed:', err)
    return { ok: false, status: 503, body: { message: 'Could not check your AI allowance. Try again in a moment.' } }
  }
}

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
  const design = asDesign(b.design)
  if (!design) return 'The current design is missing from the request.'
  const scope = b.scope === 'colors' || b.scope === 'pattern' ? b.scope : 'all'
  const history = Array.isArray(b.history)
    ? b.history.filter(
        (t) => (t?.role === 'user' || t?.role === 'assistant') && typeof t.text === 'string',
      )
    : []
  return { prompt: b.prompt.trim(), design, scope, history }
}

/** Turns an API failure into something a designer can act on. */
function friendly(err: unknown): string {
  const status = (err as { status?: number })?.status
  const text = err instanceof Error ? err.message : String(err)
  // Gemini answers a bad key with 400 "API key not valid", not 401.
  if (status === 401 || status === 403 || /api key not valid/i.test(text)) {
    return `Gemini rejected the API key. Check ${AI_KEY_NAME} in .env.`
  }
  if (status === 429) return 'Gemini is rate-limiting requests (or the free quota is used up). Wait a moment and try again.'
  if (status !== undefined && status >= 500) return 'Gemini is busy. Try again shortly.'
  return 'The assistant hit a problem: ' + (err instanceof Error ? err.message : String(err))
}

app.post('/api/design', async (req: Request, res: Response) => {
  if (!configured) {
    res.status(503).json({ message: `The AI server has no ${AI_KEY_NAME}. Add it to .env and restart.` })
    return
  }
  const parsed = readRequest(req.body)
  if (typeof parsed === 'string') {
    res.status(400).json({ message: parsed })
    return
  }
  // Checked after the request is valid, so a typo never costs a message.
  const allowance = await spendAllowance(req)
  if (!allowance.ok) {
    res.status(allowance.status).json(allowance.body)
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
if (existsSync(dist)) {
  app.use(express.static(dist))
  // Client-side routes (/login, /register, /app, …) all load the single-page app.
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next()
    res.sendFile(resolve(dist, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`[ai] Checks Studio AI server on http://localhost:${PORT} · model ${MODEL}`)
  if (!configured) console.warn(`[ai] ${AI_KEY_NAME} is not set — the assistant is disabled.`)
  if (!CONVEX_URL) console.warn('[ai] CONVEX_URL is not set — nobody can use the assistant until it is.')
})
