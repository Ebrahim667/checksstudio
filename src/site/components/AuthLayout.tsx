import { useMemo, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '../../config/routes'
import { useAuth } from '../../auth/AuthContext'
import { presetDesign, weaveName } from '../lib/cloth'
import { useCycle, useInView, useSiteTheme, useTitle } from '../lib/hooks'
import Brand from './Brand'
import ThemeToggle from './ThemeToggle'
import WovenCanvas from './WovenCanvas'
import FormulaTokens from './FormulaTokens'

const CLOTHS = ['Glen Check', 'Black Watch', 'Tattersall', 'Herringbone Estate', 'Madras Summer', 'Neon Sett']

interface Props {
  title: string
  subtitle: ReactNode
  /** Tab title. */
  pageTitle: string
  children: ReactNode
  footer: ReactNode
}

/** Split screen: woven cloth on one side, the form on the other. Shared by every auth page. */
export default function AuthLayout({ title, subtitle, pageTitle, children, footer }: Props) {
  useTitle(pageTitle)
  const [theme, toggleTheme] = useSiteTheme()
  const { backend } = useAuth()
  const art = useRef<HTMLDivElement>(null)
  // Start on a random cloth so the page feels alive on every visit.
  const designs = useMemo(() => {
    const start = Math.floor(Math.random() * CLOTHS.length)
    return [...CLOTHS.slice(start), ...CLOTHS.slice(0, start)].map((n) => presetDesign(n))
  }, [])
  const [i] = useCycle(designs.length, 7000, useInView(art))
  const d = designs[i]

  return (
    <div className="auth">
      <aside className="auth-art" ref={art}>
        <WovenCanvas design={d} size={1000} cell={6} duration={2000} className="auth-cloth" label="" />
        <div className="auth-art-veil" aria-hidden="true" />
        <div className="auth-art-top">
          <Brand />
        </div>
        <figure className="auth-art-caption">
          <blockquote>“Every check is just arithmetic in colour.”</blockquote>
          <figcaption>
            <span className="auth-swatch-name">
              {d.name} · {weaveName(d.weave)}
            </span>
            <FormulaTokens key={d.name} design={d} limit={6} />
          </figcaption>
        </figure>
      </aside>

      <main className="auth-main">
        <div className="auth-topline">
          <Link to={ROUTES.home} className="auth-back">
            ← Back to home
          </Link>
          <span className="auth-brand-sm">
            <Brand />
          </span>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>

        <div className="auth-panel">
          <header className="auth-head">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </header>
          {children}
          <div className="auth-switch">{footer}</div>
          {backend === 'local' && (
            <p className="dev-note" role="note">
              <b>Dev mode</b> — accounts are stored only in this browser. Set <code>VITE_CONVEX_URL</code> to use Convex.
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
