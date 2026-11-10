import type { AuthBackendName } from '../auth/types'

/**
 * Build-time settings, read once. Vite exposes only variables prefixed VITE_.
 *
 *   VITE_CONVEX_URL    your deployment URL (https://<name>.convex.cloud) — turns on the Convex backend
 *   VITE_AUTH_BACKEND  'convex' | 'local' — force one (default: convex when the URL is set)
 */

const convexUrl = (import.meta.env.VITE_CONVEX_URL as string | undefined)?.trim() || ''
const forced = import.meta.env.VITE_AUTH_BACKEND as string | undefined

export const authBackend: AuthBackendName =
  forced === 'local' ? 'local' : forced === 'convex' || convexUrl ? 'convex' : 'local'

if (authBackend === 'convex' && !convexUrl) {
  throw new Error('VITE_AUTH_BACKEND=convex needs VITE_CONVEX_URL. Run `npx convex dev` and copy the URL into .env.local.')
}
