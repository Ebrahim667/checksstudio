import { Link } from 'react-router-dom'
import { ROUTES } from '../../config/routes'
import { LANDING_NAV, SITE } from '../../config/site'
import Brand from './Brand'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-container site-footer-grid">
        <div className="site-footer-brand">
          <Brand />
          <p>{SITE.tagline}. Written as a formula, woven thread by thread, exported for the mill.</p>
        </div>
        <div>
          <h4>Product</h4>
          {LANDING_NAV.map((n) => (
            <a key={n.id} href={'#' + n.id}>
              {n.label}
            </a>
          ))}
        </div>
        <div>
          <h4>Account</h4>
          <Link to={ROUTES.register}>Create account</Link>
          <Link to={ROUTES.login}>Sign in</Link>
          <Link to={ROUTES.studio}>Open studio</Link>
        </div>
        <div>
          <h4>Contact</h4>
          <a href={'mailto:' + SITE.supportEmail}>{SITE.supportEmail}</a>
          <Link to={ROUTES.privacy}>Privacy &amp; terms</Link>
        </div>
      </div>
      <div className="site-container site-footer-base">
        <span>
          © {SITE.year} {SITE.name}
        </span>
        <span className="site-footer-weave" aria-hidden="true" />
      </div>
    </footer>
  )
}
