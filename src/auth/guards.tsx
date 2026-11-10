import type { ReactNode } from 'react'
import { Navigate, useLocation, type Location } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { ROUTES } from '../config/routes'
import FullPageLoader from '../site/components/FullPageLoader'

export interface FromState {
  from?: Pick<Location, 'pathname' | 'search' | 'hash'>
}

/** Where to go after signing in: back to where the user was headed (share links keep their #d=…). */
export function destinationAfterAuth(state: unknown): string {
  const from = (state as FromState | null)?.from
  if (!from || from.pathname === ROUTES.login || from.pathname === ROUTES.register) return ROUTES.studio
  return from.pathname + from.search + from.hash
}

/** Only signed-in users get through; everyone else is sent to sign in and brought back after. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageLoader />
  if (status === 'signed-out') {
    const state: FromState = { from: { pathname: location.pathname, search: location.search, hash: location.hash } }
    return <Navigate to={ROUTES.login} replace state={state} />
  }
  return <>{children}</>
}

/** Sign-in / register pages: a user who is already signed in goes straight on. */
export function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageLoader />
  if (status === 'signed-in') return <Navigate to={destinationAfterAuth(location.state)} replace />
  return <>{children}</>
}
