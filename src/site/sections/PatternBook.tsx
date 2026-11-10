import { useMemo } from 'react'
import { DESIGN_PRESETS, designFromPreset } from '../../lib/presets'
import { renderSwatch } from '../../lib/exporters'
import { weaveName } from '../lib/cloth'

/** An endless strip of the studio's built-in cloths, rendered live. */
export default function PatternBook() {
  const swatches = useMemo(
    () =>
      DESIGN_PRESETS.map((p) => {
        const d = designFromPreset(p)
        let src = ''
        try {
          src = renderSwatch(d, 240, 3).toDataURL('image/png')
        } catch {
          /* canvas unavailable — the card still shows its name */
        }
        return { name: p.name, weave: weaveName(p.weave), src }
      }),
    [],
  )
  const loop = [...swatches, ...swatches]

  return (
    <section className="book" aria-label="Pattern book">
      <div className="site-container book-head">
        <p className="kicker">From the pattern book</p>
        <p className="book-note">Every swatch below is drawn live by the same engine you design with.</p>
      </div>
      <div className="book-track">
        <div className="book-rail">
          {loop.map((s, i) => (
            <figure className="book-card" key={i} aria-hidden={i >= swatches.length}>
              {s.src ? <img src={s.src} alt="" width={240} height={240} /> : <div className="book-blank" />}
              <figcaption>
                <strong>{s.name}</strong>
                <span>{s.weave}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
