import { createContext, useContext } from 'react'
import type { AuthContextValue } from './types'

export const AuthContext = createContext<AuthContextValue | null>(null)

/** The signed-in user and the auth actions, whatever backend is behind them. */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
