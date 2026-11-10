import { useRef } from 'react'
import { presetDesign, weaveName } from '../lib/cloth'
import { useCycle, useInView, useReveal } from '../lib/hooks'
import WovenCanvas from '../components/WovenCanvas'
import FormulaTokens from '../components/FormulaTokens'

const SETT = presetDesign('Glen Check')
const WEAVE_TOUR = ['plain', 'twill22z', 'herringbone', 'barleycorn', 'satin5'].map((weave) =>
  presetDesign('Windowpane', { weave }),
)

export default function HowItWorks() {
  const head = useReveal<HTMLDivElement>()
  const grid = useReveal<HTMLDivElement>()
  const weaveRef = useRef<HTMLDivElement>(null)
  const [w, pickWeave] = useCycle(WEAVE_TOUR.length, 2600, useInView(weaveRef))
  const wd = WEAVE_TOUR[w]

  return (
    <section className="section" id="how">
      <div className="site-container">
        <div className="section-head reveal" ref={head}>
          <p className="kicker">How it works</p>
          <h2 className="display-2">
            From a line of text <em>to a bolt of cloth.</em>
          </h2>
          <p className="section-lede">
            Checks are maths: a count of threads in each colour, mirrored or repeated. Checks Studio lets you write that
            maths directly — and shows you the woven result as you type.
          </p>
        </div>

        <div className="steps reveal-stagger" ref={grid}>
          <article className="step">
            <span className="step-num">01</span>
            <h3>Write the sett</h3>
            <p>
              Count and colour, centre to edge. <code>4A</code> is four threads of colour A. Mirror it for a tartan,
              repeat it for a running check.
            </p>
            <div className="step-visual formula-mock">
              <div className="formula-mock-row">
                <span className="formula-mock-axis">Warp</span>
                <span className="formula-mock-input mono">
                  {SETT.warpFormula}
                  <i className="caret" />
                </span>
              </div>
              <FormulaTokens design={SETT} limit={10} />
              <div className="seg-mock">
                <span className="on">Mirror</span>
                <span>Repeat</span>
              </div>
            </div>
          </article>

          <article className="step">
            <span className="step-num">02</span>
            <h3>Choose yarn &amp; weave</h3>
            <p>
              Twelve colour slots, twenty ground weaves — plain to herringbone to 8‑end satin. Same sett, a different
              weave, a different cloth.
            </p>
            <div className="step-visual weave-mock" ref={weaveRef}>
              <WovenCanvas design={wd} size={260} cell={4} duration={900} className="weave-mock-cloth" />
              <ul className="weave-list">
                {WEAVE_TOUR.map((t, n) => (
                  <li key={t.weave}>
                    <button className={n === w ? 'on' : ''} onClick={() => pickWeave(n)}>
                      {weaveName(t.weave)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </article>

          <article className="step">
            <span className="step-num">03</span>
            <h3>Export for the mill</h3>
            <p>
              A seamless repeat that tiles with no seam, a large swatch, and the written thread count your weaver
              actually needs.
            </p>
            <div className="step-visual files-mock">
              {[
                ['PNG', 'glen-check-repeat.png', 'Seamless tile'],
                ['PNG', 'glen-check-swatch.png', '1600 × 1600'],
                ['TXT', 'glen-check-count.txt', 'Thread count'],
                ['JSON', 'glen-check.checks.json', 'Design file'],
              ].map(([type, file, hint]) => (
                <div className="file-row" key={file}>
                  <span className={'file-type t-' + type.toLowerCase()}>{type}</span>
                  <span className="file-name mono">{file}</span>
                  <span className="file-hint">{hint}</span>
                </div>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
