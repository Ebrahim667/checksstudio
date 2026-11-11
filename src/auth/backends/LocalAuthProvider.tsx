import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { AuthContext } from '../AuthContext'
import { AuthError, type AuthContextValue, type AuthUser, type SignInInput, type SignUpInput } from '../types'
import { emailError, nameError, normaliseEmail, passwordError } from '../validation'

/**
 * DEVELOPMENT BACKEND — accounts live in this browser's localStorage.
 *
 * It lets you build and click through the whole sign-up / sign-in flow before
 * a real backend exists. It is NOT secure (anyone with the device can read the
 * store) and accounts don't follow you to another browser. Set VITE_CONVEX_URL
 * to switch to the Convex backend — no page or component needs to change.
 */

const USERS_KEY = 'checksstudio.auth.dev.users'
const SESSION_KEY = 'checksstudio.auth.dev.session'

interface StoredUser extends AuthUser {
  salt: string
  hash: string
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage blocked — the session just won't persist */
  }
}

const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

/** PBKDF2 even in dev, so no plain-text passwords ever sit in storage. */
async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 100_000, hash: 'SHA-256' },
    key,
    256,
  )
  return toHex(bits)
}

const publicUser = ({ salt: _s, hash: _h, ...user }: StoredUser): AuthUser => user

/** A short pause so loading states can be seen and designed for, as with a real network. */
const latency = () => new Promise((r) => setTimeout(r, 450))

function restoreSession(): AuthUser | null {
  const id = read<string | null>(SESSION_KEY, null)
  const found = id ? read<StoredUser[]>(USERS_KEY, []).find((u) => u.id === id) : undefined
  return found ? publicUser(found) : null
}

export default function LocalAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(restoreSession)

  const signUp = useCallback(async ({ name, email, password }: SignUpInput) => {
    if (emailError(email)) throw new AuthError('invalid-email')
    if (passwordError(password)) throw new AuthError('weak-password')
    const nameProblem = nameError(name)
    if (nameProblem) throw new AuthError('unknown', nameProblem)
    await latency()
    const users = read<StoredUser[]>(USERS_KEY, [])
    const mail = normaliseEmail(email)
    if (users.some((u) => u.email === mail)) throw new AuthError('email-taken')
    const salt = crypto.randomUUID()
    const stored: StoredUser = {
      id: crypto.randomUUID(),
      email: mail,
      name: name.trim(),
      createdAt: Date.now(),
      salt,
      hash: await hashPassword(password, salt),
    }
    write(USERS_KEY, [...users, stored])
    write(SESSION_KEY, stored.id)
    setUser(publicUser(stored))
  }, [])

  const signIn = useCallback(async ({ email, password }: SignInInput) => {
    await latency()
    const found = read<StoredUser[]>(USERS_KEY, []).find((u) => u.email === normaliseEmail(email))
    if (!found || (await hashPassword(password, found.salt)) !== found.hash) {
      throw new AuthError('invalid-credentials')
    }
    write(SESSION_KEY, found.id)
    setUser(publicUser(found))
  }, [])

  const signOut = useCallback(async () => {
    write(SESSION_KEY, null)
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ status: user ? 'signed-in' : 'signed-out', user, backend: 'local', signIn, signUp, signOut, getToken: () => null }),
    [user, signIn, signUp, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
