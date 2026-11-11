import { useCallback, useMemo, useRef, type ReactNode } from 'react'
import { ConvexReactClient, useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { ConvexAuthProvider as ConvexAuthRoot, useAuthActions, useAuthToken, useConvexAuth } from '@convex-dev/auth/react'
import { AuthContext } from '../AuthContext'
import { AuthError, type AuthContextValue, type AuthUser, type SignInInput, type SignUpInput } from '../types'
import { normaliseEmail } from '../validation'

/**
 * PRODUCTION BACKEND — Convex + Convex Auth (email & password).
 * The server half lives in /convex (schema.ts, auth.ts, users.ts, designs.ts, http.ts).
 */

/** Exported so future features (saving designs to the cloud, etc.) can share one client. */
export const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string)

interface ViewerDoc {
  _id: string
  _creationTime: number
  email?: string
  name?: string
}

/** Convex Auth throws terse server messages; translate the ones a person can act on. */
function mapError(err: unknown, flow: 'signIn' | 'signUp'): AuthError {
  const text = err instanceof Error ? err.message : String(err)
  if (/already exists/i.test(text)) return new AuthError('email-taken')
  if (/Invalid password/i.test(text)) return new AuthError('weak-password')
  if (/Invalid email/i.test(text)) return new AuthError('invalid-email')
  if (/Invalid credentials|InvalidSecret|InvalidAccountId/i.test(text)) return new AuthError('invalid-credentials')
  if (/network|fetch|Failed to fetch|connection/i.test(text)) return new AuthError('network')
  if (/TooManyFailedAttempts/i.test(text)) return new AuthError('unknown', 'Too many attempts. Wait a few minutes and try again.')
  return new AuthError(flow === 'signIn' ? 'invalid-credentials' : 'unknown')
}

function Bridge({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const actions = useAuthActions()
  const token = useAuthToken()
  // Read through a ref so the function stays stable but always returns the freshest token.
  const tokenRef = useRef(token)
  tokenRef.current = token
  const getToken = useCallback(() => tokenRef.current, [])
  const viewer = useQuery(api.users.viewer, isAuthenticated ? {} : 'skip') as ViewerDoc | null | undefined

  const signIn = useCallback(
    async ({ email, password }: SignInInput) => {
      try {
        await actions.signIn('password', { email: normaliseEmail(email), password, flow: 'signIn' })
      } catch (err) {
        throw mapError(err, 'signIn')
      }
    },
    [actions],
  )

  const signUp = useCallback(
    async ({ name, email, password }: SignUpInput) => {
      try {
        await actions.signIn('password', { name: name.trim(), email: normaliseEmail(email), password, flow: 'signUp' })
      } catch (err) {
        throw mapError(err, 'signUp')
      }
    },
    [actions],
  )

  const signOut = useCallback(() => actions.signOut(), [actions])

  const user: AuthUser | null = useMemo(
    () =>
      viewer
        ? { id: viewer._id, email: viewer.email ?? '', name: viewer.name ?? viewer.email ?? 'Designer', createdAt: viewer._creationTime }
        : null,
    [viewer],
  )

  // Signed in but the profile query hasn't answered yet: still loading, so guards don't flash.
  const status = isLoading || (isAuthenticated && viewer === undefined) ? 'loading' : isAuthenticated ? 'signed-in' : 'signed-out'

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, backend: 'convex', signIn, signUp, signOut, getToken }),
    [status, user, signIn, signUp, signOut, getToken],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default function ConvexAuthProvider({ children }: { children: ReactNode }) {
  return (
    <ConvexAuthRoot client={convex}>
      <Bridge>{children}</Bridge>
    </ConvexAuthRoot>
  )
}
