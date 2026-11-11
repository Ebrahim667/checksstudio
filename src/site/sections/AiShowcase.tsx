import { useEffect, useRef, useState } from 'react'
import { presetDesign, weaveName } from '../lib/cloth'
import { prefersReducedMotion, useInView, useReveal } from '../lib/hooks'
import WovenCanvas from '../components/WovenCanvas'
import FormulaTokens from '../components/FormulaTokens'
import { AI_DAILY_LIMIT } from '../../ai/contract'

const SCRIPT = [
  { prompt: 'An English suiting check in grey flannel, with a single fine windowpane over it', design: presetDesign('Windowpane') },
  { prompt: 'A loud dress tartan for a winter wedding — madder red, bone and a thread of gold', design: presetDesign('Dress Red') },
  { prompt: 'Uneven summer madras in saffron and indigo. Nothing symmetrical.', design: presetDesign('Madras Summer') },
]

const STEPS = ['Choosing the palette', 'Writing the sett', 'Checking it will weave']
const TYPE_MS = 26
const STEP_MS = 520
const HOLD_MS = 3600

export default function AiShowcase() {
  const head = useReveal<HTMLDivElement>()
  const stage = useRef<HTMLDivElement>(null)
  const visible = useInView(stage)
  const [scene, setScene] = useState(0)
  const [t, setT] = useState(() => (prefersReducedMotion() ? 1e9 : 0))

  const { prompt, design } = SCRIPT[scene]
  const typedEnd = prompt.length * TYPE_MS
  const doneAt = typedEnd + 400 + STEPS.length * STEP_MS
  const sceneEnd = doneAt + HOLD_MS

  useEffect(() => {
    if (!visible || prefersReducedMotion()) return
    const start = performance.now() - t
    const id = window.setInterval(() => {
      const now = performance.now() - start
      if (now > sceneEnd) {
        setScene((s) => (s + 1) % SCRIPT.length)
        setT(0)
      } else setT(now)
    }, 40)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `t` is the resume point, not a trigger
  }, [visible, scene, sceneEnd])

  const typed = prompt.slice(0, Math.floor(t / TYPE_MS))
  const stepsDone = Math.max(0, Math.min(STEPS.length, Math.floor((t - typedEnd - 400) / STEP_MS) + 1))
  const done = t >= doneAt

  return (
    <section className="section ai-band" id="ai">
      <div className="site-container ai-grid">
        <div className="ai-copy reveal" ref={head}>
          <p className="kicker on-dark">AI design assistant</p>
          <h2 className="display-2">
            Describe it. <em>It weaves it.</em>
          </h2>
          <p className="section-lede">
            Tell the assistant what you’re after in plain words. It writes the palette, the sett and the weave — then
            runs the result through the studio’s own rules, and repairs it, before it ever reaches your screen.
          </p>
          <ul className="ai-points">
            <li>
              <b>Refine, don’t restart.</b> “Make it warmer.” “Thinner over-check.” Each answer is one undo step.
            </li>
            <li>
              <b>Scope it.</b> Let it touch everything, only the colours, or only the pattern.
            </li>
            <li>
              <b>Free with an account.</b> Every free account gets {AI_DAILY_LIMIT} AI messages a day.
            </li>
            <li>
              <b>Knows its cloth.</b> Tartans, glens, houndstooth, madras, tweeds — the house styles are built in.
            </li>
          </ul>
          <p className="kbd-hint">
            Press <kbd>/</kbd> anywhere in the studio to ask.
          </p>
        </div>

        <div className="ai-stage" ref={stage} aria-label="Example of the assistant at work">
          <div className="ai-window">
            <div className="ai-window-bar">
              <span />
              <span />
              <span />
              <em>Assistant</em>
            </div>
            <div className="ai-msg user">
              {typed}
              {!done && typed.length < prompt.length && <i className="caret" />}
            </div>
            <ol className="ai-steps">
              {STEPS.map((s, n) => (
                <li key={s} className={n < stepsDone ? 'done' : n === stepsDone && t > typedEnd ? 'active' : ''}>
                  <span className="ai-step-dot" />
                  {s}
                </li>
              ))}
            </ol>
            <div className={'ai-result' + (done ? ' show' : '')}>
              {done && <WovenCanvas design={design} size={360} cell={3} duration={1200} className="ai-cloth" />}
              <div className="ai-result-meta">
                <strong>{design.name}</strong>
                <span>{weaveName(design.weave)}</span>
                {done && <FormulaTokens design={design} limit={6} />}
              </div>
            </div>
          </div>
          <p className="ai-caption">Illustration. In the studio, every answer is generated live.</p>
        </div>
      </div>
    </section>
  )
}
