// Packages the built site and the AI endpoints for Vercel (Build Output API v3).
// Run after `vite build`:  pnpm build:vercel
//
//   .vercel/output/static/                  ← dist/ (the website)
//   .vercel/output/functions/api/*.func/    ← one bundled file per AI endpoint
//   .vercel/output/config.json              ← routing: files, then /api, then the app
import { build } from 'esbuild'
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, '.vercel/output')
const dist = join(root, 'dist')

if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/ is missing — run `pnpm build` first.')
  process.exit(1)
}

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
cpSync(dist, join(out, 'static'), { recursive: true })

// `npx convex deploy --cmd …` sets VITE_CONVEX_URL during the build; bake it in so
// the AI functions know where accounts live without a separate CONVEX_URL setting.
const convexUrl = process.env.CONVEX_URL || process.env.VITE_CONVEX_URL || ''

const functions = {
  health: { entry: 'server/vercel/health.ts', maxDuration: 10 },
  // The agent can take a while (it checks and repairs its own answer).
  design: { entry: 'server/vercel/design.ts', maxDuration: 300 },
}

for (const [name, fn] of Object.entries(functions)) {
  const dir = join(out, 'functions/api', `${name}.func`)
  mkdirSync(dir, { recursive: true })
  await build({
    entryPoints: [join(root, fn.entry)],
    outfile: join(dir, 'index.mjs'),
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    logLevel: 'warning',
    define: convexUrl ? { 'process.env.VITE_CONVEX_URL': JSON.stringify(convexUrl) } : {},
    // Some dependencies are CommonJS and call require(); give the ESM bundle one.
    banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  })
  writeFileSync(
    join(dir, '.vc-config.json'),
    JSON.stringify(
      {
        runtime: 'nodejs22.x',
        handler: 'index.mjs',
        launcherType: 'Nodejs',
        shouldAddHelpers: false,
        supportsResponseStreaming: true,
        maxDuration: fn.maxDuration,
      },
      null,
      2,
    ),
  )
}

writeFileSync(
  join(out, 'config.json'),
  JSON.stringify(
    {
      version: 3,
      routes: [
        // Hashed build files never change: cache them for a year.
        { src: '^/assets/(.*)$', headers: { 'cache-control': 'public, max-age=31536000, immutable' }, continue: true },
        { handle: 'filesystem' },
        { src: '^/api/.*$', status: 404 },
        // Every other path (/app, /login, …) is a page of the single-page app.
        { src: '^/(.*)$', dest: '/index.html' },
      ],
    },
    null,
    2,
  ),
)

console.log(`Vercel output ready${convexUrl ? ` · AI functions use ${convexUrl}` : ' · WARNING: no Convex URL baked in'}`)
