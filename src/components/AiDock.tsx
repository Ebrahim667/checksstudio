import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Design } from '../types'
import type { AiDesign, AiHealth, AiScope, AiStep } from '../ai/contract'
import {
  AI_DAILY_LIMIT,
  AI_HISTORY_LIMIT,
  AI_KEY_NAME,
  AI_PROMPT_LIMIT,
  aiRemaining,
  aiResetAt,
  formatWait,
} from '../ai/contract'
import { fetchHealth, streamDesign } from '../ai/client'
import type { AiAccess } from '../ai/access/types'
import type { ReportActivity } from '../activity'

interface Turn {
  id: number
  role: 'user' | 'assistant'
  text: string
  design?: AiDesign
  notes?: string[]
  error?: boolean
}

interface Props {
  design: Design
  /** Applies an AI design as one undoable step. */
  onApply: (d: AiDesign, message: string) => void
  /** Sign-in and daily allowance. Without it, the dock behaves as before (no limits shown). */
  access?: AiAccess
  /** Told when a message is sent, the limit is hit, or the assistant fails (for analytics). */
  onActivity?: ReportActivity
}

export interface AiDockHandle {
  focus: () => void
}

const SCOPES: { id: AiScope; label: string; hint: string }[] = [
  { id: 'all', label: 'Everything', hint: 'Colours, formula and weave' },
  { id: 'colors', label: 'Colours', hint: 'Only the palette — your formula stays' },
  { id: 'pattern', label: 'Pattern', hint: 'Only formula and weave — your colours stay' },
]

const IDEAS = [
  'An Italian suiting check in grey flannel with a sky-blue windowpane',
  'Neapolitan jacket check in tobacco, olive and cream',
  'Prince of Wales in navy with a rust overcheck',
  'A summer madras in bright, uneven colours',
  'Make the colours warmer and more autumnal',
  'Add a thin red overcheck and make the scale smaller',
]

const STEP_TEXT: Record<AiStep, string> = {
  designing: 'Designing the cloth…',
  checking: 'Checking the formula on the loom…',
  repairing: 'Fixing a problem in the formula…',
}

let nextId = 1

const AiDock = forwardRef<AiDockHandle, Props>(function AiDock({ design, onApply, access, onActivity }, ref) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [scope, setScope] = useState<AiScope>('all')
  const [turns, setTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState<{ step: AiStep; issues?: string[] } | null>(null)
  const [health, setHealth] = useState<AiHealth | null | undefined>(undefined)
  const [appliedId, setAppliedId] = useState<number | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const logRef = useRef<HTMLDivElement>(null)

  useImperativeHandle(ref, () => ({
    focus: () => {
      setOpen(true)
      inputRef.current?.focus()
    },
  }))

  // Ask again every few seconds while the assistant is unavailable, so starting
  // the server or adding the API key wakes it up without a page reload.
  const ready = health?.configured === true
  useEffect(() => {
    if (ready) return
    let alive = true
    const check = () => fetchHealth().then((h) => alive && setHealth(h))
    check()
    const timer = window.setInterval(check, 5000)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [ready])

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' })
  }, [turns, step])

  useEffect(() => () => abortRef.current?.abort(), [])

  // Allowance: guests are locked out; members get AI_DAILY_LIMIT messages a day.
  const [now, setNow] = useState(() => Date.now())
  const locked = !!access && !access.signedIn
  const usage = access?.usage
  const remaining = access && usage !== undefined ? aiRemaining(usage, now) : null
  const exhausted = remaining === 0
  const resetAt = usage && exhausted ? aiResetAt(usage) : null
  // Tick while waiting for the reset, so the countdown (and the unlock) are live.
  useEffect(() => {
    if (!exhausted) return
    const t = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(t)
  }, [exhausted])
  useEffect(() => setNow(Date.now()), [usage])
  // A guest opened the assistant and met the sign-up card.
  useEffect(() => {
    if (open && locked) onActivity?.({ type: 'ai_locked' })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opening
  }, [open, locked])

  const push = (t: Omit<Turn, 'id'>) => {
    const id = nextId++
    setTurns((ts) => [...ts, { ...t, id }])
    return id
  }

  const send = async (text: string) => {
    const prompt = text.trim()
    if (!prompt || busy) return
    if (locked) return onActivity?.({ type: 'ai_locked' })
    if (exhausted) return onActivity?.({ type: 'ai_limit' })
    setOpen(true)
    setInput('')
    const history = turns
      .filter((t) => !t.error)
      .slice(-AI_HISTORY_LIMIT)
      .map(({ role, text }) => ({ role, text }))
    push({ role: 'user', text: prompt })
    onActivity?.({ type: 'ai_sent', prompt, scope, turn: Math.floor(history.length / 2) + 1 })

    const abort = new AbortController()
    abortRef.current = abort
    setBusy(true)
    setStep({ step: 'designing' })

    await streamDesign(
      { prompt, design, scope, history },
      (e) => {
        if (e.type === 'step') setStep({ step: e.step, issues: e.issues })
        else if (e.type === 'error') {
          push({ role: 'assistant', text: e.message, error: true })
          onActivity?.(e.code === 'quota' ? { type: 'ai_limit' } : { type: 'ai_error', message: e.message })
        }
        else {
          const id = push({ role: 'assistant', text: e.reply, design: e.design ?? undefined, notes: e.notes })
          if (e.design) {
            onApply(e.design, `“${e.design.name}” applied · Ctrl+Z to undo`)
            setAppliedId(id)
          }
        }
      },
      abort.signal,
      access?.getToken(),
    )

    if (abort.signal.aborted) push({ role: 'assistant', text: 'Stopped.', error: true })
    abortRef.current = null
    setBusy(false)
    setStep(null)
  }

  const stop = () => abortRef.current?.abort()

  const offline = health === null
  const unconfigured = health?.configured === false
  const unavailable = offline || unconfigured
  const disabled = unavailable || locked || exhausted

  return (
    <section className={'ai-dock' + (open ? ' open' : '')} aria-label="Design assistant">
      {open && (
        <div className="ai-sheet">
          <header className="ai-head">
            <span className="ai-title">
              <span className="ai-spark" aria-hidden="true">✦</span> Design assistant
            </span>
            <div className="seg ai-scope" role="radiogroup" aria-label="What the assistant may change">
              {SCOPES.map((s) => (
                <button
                  key={s.id}
                  role="radio"
                  aria-checked={scope === s.id}
                  className={scope === s.id ? 'on' : ''}
                  onClick={() => setScope(s.id)}
                  title={s.hint}
                >
                  {s.label}
                </button>
              ))}
            </div>
            {remaining !== null && !locked && (
              <span className={'ai-quota' + (remaining <= 2 ? ' low' : '')} title="Free AI messages left today">
                {remaining}/{AI_DAILY_LIMIT} today
              </span>
            )}
            {turns.length > 0 && !busy && (
              <button className="ai-head-btn" onClick={() => setTurns([])} title="Start a new conversation">
                Clear
              </button>
            )}
            <button className="ai-head-btn" onClick={() => setOpen(false)} aria-label="Collapse assistant">
              ▾
            </button>
          </header>

          <div className="ai-log" ref={logRef}>
            {locked && access?.lockedView}

            {!locked && exhausted && resetAt && (
              <div className="ai-limit" role="status">
                <strong>You’ve used today’s {AI_DAILY_LIMIT} free AI messages.</strong>
                <span>
                  They reset in <b>{formatWait(resetAt - now)}</b> (at{' '}
                  {new Date(resetAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}). You can keep
                  designing by hand in the meantime.
                </span>
              </div>
            )}

            {!locked && unavailable && (
              <p className="ai-warn">
                {offline ? (
                  <>The AI server isn't running. Start everything with <code>pnpm dev</code>.</>
                ) : (
                  <>The AI server has no API key. Put <code>{AI_KEY_NAME}</code> in <code>.env</code> and restart it.</>
                )}
              </p>
            )}

            {turns.length === 0 && !disabled && (
              <div className="ai-intro">
                <p>
                  Describe a cloth and the assistant writes the colours, the formula and the weave for you. Ask for
                  a tradition, a mood, or a change to what's on screen.
                </p>
                <div className="ai-ideas">
                  {IDEAS.map((idea) => (
                    <button key={idea} className="ai-idea" onClick={() => send(idea)}>
                      {idea}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {turns.map((t) => (
              <div key={t.id} className={`ai-turn ${t.role}` + (t.error ? ' error' : '')}>
                <p>{t.text}</p>
                {t.design && (
                  <div className="ai-result">
                    <span className="ai-swatches" aria-hidden="true">
                      {t.design.palette.map((s) => (
                        <i key={s.key} style={{ background: s.hex }} title={`${s.key} · ${s.name}`} />
                      ))}
                    </span>
                    <code className="ai-formula" title="Warp formula">
                      {t.design.warpFormula}
                    </code>
                    {appliedId === t.id ? (
                      <span className="ai-applied">On the loom</span>
                    ) : (
                      <button
                        className="ai-use"
                        disabled={busy}
                        onClick={() => {
                          onApply(t.design!, `“${t.design!.name}” restored`)
                          setAppliedId(t.id)
                        }}
                      >
                        Use this version
                      </button>
                    )}
                  </div>
                )}
                {t.notes && t.notes.length > 0 && <small className="ai-notes">{t.notes.join(' ')}</small>}
              </div>
            ))}

            {busy && step && (
              <div className="ai-turn assistant pending" aria-live="polite">
                <p>
                  <span className="ai-loom" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  {STEP_TEXT[step.step]}
                </p>
                {step.issues && <small className="ai-notes">{step.issues.slice(0, 2).join(' ')}</small>}
              </div>
            )}
          </div>
        </div>
      )}

      {(locked || exhausted) && !open && (
        <button type="button" className="ai-bar-cover" onClick={() => setOpen(true)} aria-label="Why is the assistant locked?" />
      )}
      <form
        className="ai-bar"
        onSubmit={(e) => {
          e.preventDefault()
          if (busy) stop()
          else send(input)
        }}
      >
        <span className="ai-spark" aria-hidden="true">
          ✦
        </span>
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          maxLength={AI_PROMPT_LIMIT}
          disabled={disabled}
          placeholder={
            locked
              ? 'Sign up free to use the AI assistant'
              : exhausted && resetAt
                ? `Daily limit reached — resets in ${formatWait(resetAt - now)}`
                : unavailable
                  ? 'Assistant unavailable'
                  : 'Describe a cloth — “an Italian check in navy and camel”'
          }
          aria-label="Describe the design you want"
          onFocus={() => setOpen(true)}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send(input)
            } else if (e.key === 'Escape') {
              e.stopPropagation()
              setOpen(false)
              inputRef.current?.blur()
            }
          }}
        />
        <button
          type="submit"
          className={'btn ai-send' + (busy ? ' stop' : '')}
          disabled={disabled || (!busy && !input.trim())}
        >
          {busy ? 'Stop' : 'Weave'}
        </button>
      </form>
    </section>
  )
})

export default AiDock
