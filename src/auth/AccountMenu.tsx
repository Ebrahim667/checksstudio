import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { ROUTES } from '../config/routes'

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?'

/** Avatar + dropdown in the studio's top bar. Uses the studio's own .menu styles. */
export default function AccountMenu() {
  const { user, status, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  if (status === 'loading') return null
  if (!user) {
    // Guests: designing is open to all; an account adds saving.
    const back = { from: { pathname: location.pathname, search: location.search, hash: location.hash } }
    return (
      <>
        <Link className="btn ghost" to={ROUTES.login} state={back}>
          Sign in
        </Link>
        <Link className="btn guest-cta" to={ROUTES.register} state={back}>
          Sign up
        </Link>
      </>
    )
  }

  return (
    <div className="menu-wrap" ref={ref}>
      <button className="avatar-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Account" title={user.email}>
        {initials(user.name)}
      </button>
      {open && (
        <div className="menu account-menu">
          <div className="account-who">
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
          <button onClick={() => navigate(ROUTES.home)}>
            Home page
            <small>Back to the Checks Studio site</small>
          </button>
          <button
            onClick={async () => {
              setOpen(false)
              await signOut()
              navigate(ROUTES.home, { replace: true })
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
