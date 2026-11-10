import { Link } from 'react-router-dom'
import { ROUTES } from '../../config/routes'
import { presetDesign } from '../lib/cloth'
import { useTitle } from '../lib/hooks'
import WovenCanvas from '../components/WovenCanvas'

const CLOTH = presetDesign('Houndstooth')

export default function NotFound() {
  useTitle('Page not found')
  return (
    <div className="site notfound">
      <WovenCanvas design={CLOTH} size={260} cell={5} className="notfound-cloth" />
      <h1 className="display-2">A dropped stitch.</h1>
      <p>This page isn’t on the loom.</p>
      <Link className="s-btn primary lg" to={ROUTES.home}>
        Back to home
      </Link>
    </div>
  )
}
