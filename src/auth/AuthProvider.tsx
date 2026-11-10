import { lazy, Suspense, type ReactNode } from 'react'
import { authBackend } from '../config/env'
import LocalAuthProvider from './backends/LocalAuthProvider'
import FullPageLoader from '../site/components/FullPageLoader'

// Loaded only when Convex is configured, so the dev build never pulls in its SDK.
const ConvexAuthProvider = lazy(() => import('./backends/ConvexAuthProvider'))

/**
 * Picks the auth backend from the environment (see src/config/env.ts).
 * To add another backend (Supabase, Clerk, your own API): write a provider
 * that fills AuthContext with the AuthContextValue shape and add it here.
 */
export default function AuthProvider({ children }: { children: ReactNode }) {
  if (authBackend === 'convex') {
    return (
      <Suspense fallback={<FullPageLoader />}>
        <ConvexAuthProvider>{children}</ConvexAuthProvider>
      </Suspense>
    )
  }
  return <LocalAuthProvider>{children}</LocalAuthProvider>
}
