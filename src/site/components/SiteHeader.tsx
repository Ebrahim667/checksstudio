import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { ROUTES } from '../../config/routes'
import { LANDING_NAV, SITE } from '../../config/site'
import type { Theme } from '../../types'
import Brand from './Brand'
import ThemeToggle from './ThemeToggle'

interface Props {
  theme: Theme
  onToggleTheme: () => void
  /** The scrolling element, so the bar can firm up once the page moves. */
  scroller: React.RefObject<HTMLElement>
}

export default function SiteHeader({ theme, onToggleTheme, scroller }: Props) {
  const { status, user } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const on = () => setScrolled(el.scrollTop > 8)
    on()
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [scroller])

  const signedIn = status === 'signed-in'

  return (
    <header className={'site-header' + (scrolled ? ' is-scrolled' : '') + (open ? ' is-open' : '')}>
      <div className="site-container site-header-row">
        <Brand />
        <nav className="site-nav" aria-label="Sections">
          {LANDING_NAV.map((n) => (
            <a key={n.id} href={'#' + n.id} onClick={() => setOpen(false)}>
              {n.label}
            </a>
          ))}
          <a href={'mailto:' + SITE.supportEmail}>Contact</a>
        </nav>
        <div className="site-header-actions">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          {signedIn ? (
            <Link className="s-btn primary" to={ROUTES.studio}>
              Open studio{user?.name ? ` · ${user.name.split(' ')[0]}` : ''}
            </Link>
          ) : (
            <>
              <Link className="s-btn ghost hide-sm" to={ROUTES.login}>
                Sign in
              </Link>
              <Link className="s-btn primary" to={ROUTES.studio}>
                Start designing
              </Link>
            </>
          )}
          <button className="s-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <span />
            <span />
          </button>
        </div>
      </div>
      <div className="site-drawer">
        {LANDING_NAV.map((n) => (
          <a key={n.id} href={'#' + n.id} onClick={() => setOpen(false)}>
            {n.label}
          </a>
        ))}
        <a href={'mailto:' + SITE.supportEmail}>Contact</a>
        {!signedIn && <Link to={ROUTES.login}>Sign in</Link>}
        {!signedIn && <Link to={ROUTES.register}>Create free account</Link>}
      </div>
    </header>
  )
}
