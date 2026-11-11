import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '../../config/routes'
import { SITE } from '../../config/site'
import { useSiteTheme, useTitle } from '../lib/hooks'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'

const UPDATED = '11 November 2026'

/** Privacy policy and terms of use, in plain words. Keep it in step with what the app actually does. */
export default function Privacy() {
  const [theme, toggleTheme] = useSiteTheme()
  const scroller = useRef<HTMLDivElement>(null)
  useTitle(`Privacy & terms · ${SITE.name}`)

  return (
    <div className="site" ref={scroller}>
      <SiteHeader theme={theme} onToggleTheme={toggleTheme} scroller={scroller} />
      <main className="site-container legal">
        <p className="kicker">Last updated {UPDATED}</p>
        <h1 className="display-2">
          Privacy <em>&amp; terms</em>
        </h1>
        <p className="lede">The short version: we keep what we need to run your account and improve the app, we never sell it, and you can ask us to delete it at any time.</p>

        <section id="privacy">
          <h2>What we collect</h2>
          <ul>
            <li>
              <b>Your account:</b> your name, email address, and a securely hashed version of your password (we can never see the password itself).
            </li>
            <li>
              <b>Your designs:</b> the designs you save, so you can open them again on any device.
            </li>
            <li>
              <b>AI assistant:</b> what you ask the assistant and the design on screen are sent to Google Gemini to generate an answer. We count how many messages you use each day to apply the free limit.
            </li>
            <li>
              <b>How the app is used:</b> we use PostHog and Vercel Analytics to understand how people use {SITE.name} — pages visited, features used (such as saving, exporting or using the assistant), and the designs involved. PostHog may record sessions (what happens on screen) so we can find what’s confusing or broken. Password and email fields are always hidden from recordings.
            </li>
          </ul>

          <h2>What we don’t do</h2>
          <ul>
            <li>We don’t sell your data or share it for advertising.</li>
            <li>We don’t show ads.</li>
          </ul>

          <h2>Who processes your data</h2>
          <ul>
            <li>
              <b>Convex</b> — stores accounts and saved designs.
            </li>
            <li>
              <b>Google (Gemini)</b> — generates the AI assistant’s answers.
            </li>
            <li>
              <b>PostHog</b> (United States) and <b>Vercel</b> — analytics and hosting.
            </li>
          </ul>

          <h2>Your choices</h2>
          <p>
            You can use the studio without an account. To see, export or delete the data we hold about you, or to delete
            your account, email <a href={'mailto:' + SITE.supportEmail}>{SITE.supportEmail}</a> and we’ll take care of it.
          </p>
        </section>

        <section id="terms">
          <h2>Terms of use</h2>
          <ul>
            <li>The designs you create are yours.</li>
            <li>Free accounts include a limited number of AI messages per day; limits may change as the service grows.</li>
            <li>Please don’t misuse the service — for example by trying to get around the limits or overload it.</li>
            <li>The app is provided as is. We work to keep it running and your designs safe, but can’t guarantee it will always be available.</li>
          </ul>
          <p>
            Questions? <a href={'mailto:' + SITE.supportEmail}>{SITE.supportEmail}</a> · <Link to={ROUTES.home}>Back to home</Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
