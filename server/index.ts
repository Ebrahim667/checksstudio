import express from 'express'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AI_KEY_NAME } from '../src/ai/contract'
import { MODEL } from './agent/graph'
import { CONVEX_URL, configured, handleDesign, handleHealth } from './handlers'

/**
 * The AI server for local development and Node hosts (Render, Railway…).
 * It exists so the API key never reaches the browser. In development Vite
 * proxies /api here; in production it also serves dist/.
 * On Vercel the same handlers run as functions instead (see server/vercel/).
 */

const PORT = Number(process.env.PORT ?? 8787)

const app = express()
app.use(express.json({ limit: '256kb' }))

app.get('/api/health', (req, res) => handleHealth(req, res))
app.post('/api/design', (req, res) => handleDesign(req, res, req.body))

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
