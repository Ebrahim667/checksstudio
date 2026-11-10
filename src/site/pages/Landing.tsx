import { useRef } from 'react'
import { SITE } from '../../config/site'
import { useSiteTheme, useTitle } from '../lib/hooks'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import Hero from '../sections/Hero'
import PatternBook from '../sections/PatternBook'
import HowItWorks from '../sections/HowItWorks'
import AiShowcase from '../sections/AiShowcase'
import Features from '../sections/Features'
import FinalCta from '../sections/FinalCta'

/** The public front door. Each section is its own component — reorder or add freely. */
export default function Landing() {
  const [theme, toggleTheme] = useSiteTheme()
  const scroller = useRef<HTMLDivElement>(null)
  useTitle(`${SITE.name} — ${SITE.tagline}`)

  return (
    <div className="site" ref={scroller}>
      <SiteHeader theme={theme} onToggleTheme={toggleTheme} scroller={scroller} />
      <main>
        <Hero />
        <PatternBook />
        <HowItWorks />
        <AiShowcase />
        <Features />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  )
}
