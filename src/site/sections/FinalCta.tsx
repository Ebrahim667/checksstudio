import { Link } from 'react-router-dom'
import { ROUTES } from '../../config/routes'
import { useAuth } from '../../auth/AuthContext'
import { presetDesign } from '../lib/cloth'
import { useReveal } from '../lib/hooks'
import WovenCanvas from '../components/WovenCanvas'

const CLOTH = presetDesign('Buffalo')

export default function FinalCta() {
  const { status } = useAuth()
  const ref = useReveal<HTMLDivElement>()
  const signedIn = status === 'signed-in'
  return (
    <section className="final-cta">
      <WovenCanvas design={CLOTH} size={900} cell={6} weave={false} className="final-cloth" />
      <div className="final-veil" aria-hidden="true" />
      <div className="site-container">
        <div className="final-card reveal" ref={ref}>
          <h2 className="display-2">
            Your next check is <em>one formula</em> away.
          </h2>
          <p>Free to start. Your designs, your account, on any device.</p>
          <Link className="s-btn primary lg" to={signedIn ? ROUTES.studio : ROUTES.register}>
            {signedIn ? 'Back to the studio' : 'Create your free account'}
            <span className="arrow" aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
