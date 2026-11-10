import { Link } from 'react-router-dom'
import { ROUTES } from '../../config/routes'
import { SITE } from '../../config/site'

/** The same mark as the studio's top bar, as a link home. */
export default function Brand({ to = ROUTES.home }: { to?: string }) {
  return (
    <Link to={to} className="brand site-brand" aria-label={`${SITE.name} home`}>
      <span className="brand-mark" aria-hidden="true">
        <i />
        <i />
      </span>
      <span className="brand-text">
        <strong>{SITE.shortName}</strong>
        <small>studio</small>
      </span>
    </Link>
  )
}
