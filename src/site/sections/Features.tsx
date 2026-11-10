import type { ReactNode } from 'react'
import { useReveal } from '../lib/hooks'

const ICON: Record<string, ReactNode> = {
  mirror: (
    <svg viewBox="0 0 24 24">
      <path d="M12 3v18M4 7h5v10H4zM15 7h5v10h-5z" />
    </svg>
  ),
  weave: (
    <svg viewBox="0 0 24 24">
      <path d="M3 6h18M3 12h18M3 18h18M6 3v18M12 3v18M18 3v18" />
    </svg>
  ),
  tile: (
    <svg viewBox="0 0 24 24">
      <path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z" />
    </svg>
  ),
  count: (
    <svg viewBox="0 0 24 24">
      <path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" />
    </svg>
  ),
  link: (
    <svg viewBox="0 0 24 24">
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </svg>
  ),
  undo: (
    <svg viewBox="0 0 24 24">
      <path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />
    </svg>
  ),
}

/** Add, remove or reorder features here — the grid adapts. */
const FEATURES = [
  { icon: 'mirror', title: 'Mirror or repeat setts', text: 'Symmetric tartans or running checks, with separate warp and weft when you want an uneven check.' },
  { icon: 'weave', title: 'Twenty ground weaves', text: 'Plain, basket, Oxford, every common twill, herringbone, goose-eye, barleycorn and three satins.' },
  { icon: 'tile', title: 'Truly seamless repeats', text: 'Colour sett and weave repeat are reconciled so the tile butts against itself with no visible join.' },
  { icon: 'count', title: 'Thread count for the mill', text: 'The written sett, ready to send. Ends per inch give you the real-world size of the repeat.' },
  { icon: 'link', title: 'Share by link', text: 'A whole design fits in a URL. Send it to a client or a colleague and they open exactly what you see.' },
  { icon: 'undo', title: 'Made to experiment', text: 'Unlimited undo, a personal gallery, light and dark studios, and keyboard shortcuts for everything.' },
]

export default function Features() {
  const head = useReveal<HTMLDivElement>()
  const grid = useReveal<HTMLDivElement>()
  return (
    <section className="section" id="features">
      <div className="site-container">
        <div className="section-head reveal" ref={head}>
          <p className="kicker">Features</p>
          <h2 className="display-2">
            Built by the rules <em>of real cloth.</em>
          </h2>
        </div>
        <div className="feature-grid reveal-stagger" ref={grid}>
          {FEATURES.map((f) => (
            <article className="feature" key={f.title}>
              <span className="feature-icon" aria-hidden="true">
                {ICON[f.icon]}
              </span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
