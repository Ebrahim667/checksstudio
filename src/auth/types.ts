/**
 * The app's view of authentication. Every backend (Convex, the local dev
 * backend, or anything added later) is adapted to this one shape, so pages and
 * components never import a vendor SDK directly.
 */

export interface AuthUser {
  id: string
  email: string
  name: string
  /** ms since epoch, when known. */
  createdAt?: number
}

export type AuthStatus = 'loading' | 'signed-in' | 'signed-out'

export interface SignInInput {
  email: string
  password: string
}

export interface SignUpInput extends SignInInput {
  name: string
}

export interface AuthContextValue {
  status: AuthStatus
  user: AuthUser | null
  /** Which backend is live — handy for a "dev mode" hint in the UI. */
  backend: AuthBackendName
  signIn: (input: SignInInput) => Promise<void>
  signUp: (input: SignUpInput) => Promise<void>
  signOut: () => Promise<void>
  /** The signed-in user's token, for our own server (the AI assistant). null for guests / dev backend. */
  getToken: () => string | null
}

export type AuthBackendName = 'convex' | 'local'

/** Error codes the UI knows how to explain. Backends map their own errors onto these. */
export type AuthErrorCode =
  | 'invalid-credentials'
  | 'email-taken'
  | 'weak-password'
  | 'invalid-email'
  | 'network'
  | 'unknown'

export class AuthError extends Error {
  constructor(
    public code: AuthErrorCode,
    message?: string,
  ) {
    super(message ?? AUTH_ERROR_TEXT[code])
    this.name = 'AuthError'
  }
}

export const AUTH_ERROR_TEXT: Record<AuthErrorCode, string> = {
  'invalid-credentials': 'That email and password don’t match an account.',
  'email-taken': 'An account with that email already exists. Try signing in.',
  'weak-password': 'Use at least 8 characters for your password.',
  'invalid-email': 'That doesn’t look like an email address.',
  network: 'Couldn’t reach the server. Check your connection and try again.',
  unknown: 'Something went wrong. Please try again.',
}

/** Turns anything thrown by a backend into an AuthError. */
export function toAuthError(err: unknown): AuthError {
  return err instanceof AuthError ? err : new AuthError('unknown', err instanceof Error ? err.message : undefined)
}
