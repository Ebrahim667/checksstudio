import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
  const { user, signOut } = useAuth()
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

  if (!user) return null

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
