import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '../../config/routes'
import { useAuth } from '../../auth/AuthContext'
import { presetDesign, weaveName } from '../lib/cloth'
import { useCycle, useInView } from '../lib/hooks'
import WovenCanvas from '../components/WovenCanvas'
import FormulaTokens from '../components/FormulaTokens'

const SHOWCASE = ['Black Watch', 'Glen Check', 'Madras Summer', 'Houndstooth', 'Donegal Tweed', 'Dress Red'].map(
  (name) => presetDesign(name),
)

export default function Hero() {
  const { status } = useAuth()
  const cardRef = useRef<HTMLDivElement>(null)
  const visible = useInView(cardRef)
  const [i, pick] = useCycle(SHOWCASE.length, 5200, visible)
  const d = SHOWCASE[i]
  const signedIn = status === 'signed-in'

  return (
    <section className="hero">
      <div className="hero-grid-bg" aria-hidden="true" />
      <div className="site-container hero-inner">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-dot" /> Textile design studio · in your browser
          </p>
          <h1 className="display">
            Design checks the way <em>a&nbsp;loom</em> thinks.
          </h1>
          <p className="lede">
            Write a sett like <code>4A&nbsp;24B&nbsp;24A&nbsp;24C</code>, choose your yarns and a weave, and watch the cloth
            appear thread by thread. Then hand the mill a seamless repeat and an exact thread count.
          </p>
          <div className="hero-ctas">
            <Link className="s-btn primary lg" to={signedIn ? ROUTES.studio : ROUTES.register}>
              {signedIn ? 'Open the studio' : 'Start designing — free'}
              <span className="arrow" aria-hidden="true">→</span>
            </Link>
            <a className="s-btn ghost lg" href="#how">
              See how it works
            </a>
          </div>
          <dl className="hero-stats">
            <div>
              <dt>20</dt>
              <dd>ground weaves</dd>
            </div>
            <div>
              <dt>12</dt>
              <dd>colour slots</dd>
            </div>
            <div>
              <dt>1</dt>
              <dd>formula to rule them</dd>
            </div>
          </dl>
        </div>

        <div className="hero-visual" ref={cardRef}>
          <div className="loom-card">
            <div className="loom-head">
              <span className="loom-live" aria-hidden="true" />
              <strong key={d.name} className="swap-in">
                {d.name}
              </strong>
              <span className="loom-weave">{weaveName(d.weave)}</span>
              <span className="loom-count">
                {String(i + 1).padStart(2, '0')} / {String(SHOWCASE.length).padStart(2, '0')}
              </span>
            </div>
            <WovenCanvas design={d} size={640} cell={4} className="loom-cloth" duration={1600} />
            <div className="loom-foot">
              <span className="loom-label">Warp</span>
              <FormulaTokens key={d.name} design={d} limit={7} />
            </div>
          </div>

          <div className="loom-pickers" role="tablist" aria-label="Example cloths">
            {SHOWCASE.map((s, n) => (
              <button
                key={s.name}
                role="tab"
                aria-selected={n === i}
                className={n === i ? 'on' : ''}
                onClick={() => pick(n)}
                title={s.name}
              >
                {s.palette.slice(0, 4).map((sw) => (
                  <i key={sw.key} style={{ background: sw.hex }} />
                ))}
              </button>
            ))}
          </div>

          <div className="float-chip chip-a" aria-hidden="true">
            <span className="tick">✓</span> Seamless repeat
          </div>
          <div className="float-chip chip-b" aria-hidden="true">
            <span className="mono">{d.epi} epi</span> · mirror sett
          </div>
        </div>
      </div>
    </section>
  )
}
