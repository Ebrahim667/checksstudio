import App from '../../App'
import AccountMenu from '../../auth/AccountMenu'
import { SITE } from '../../config/site'
import { useTitle } from '../lib/hooks'

/** The design studio, unchanged, with the signed-in user's menu in its top bar. */
export default function Studio() {
  useTitle(`Studio · ${SITE.name}`)
  return <App accountSlot={<AccountMenu />} />
}
