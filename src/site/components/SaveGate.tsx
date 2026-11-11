import { Link, useLocation } from 'react-router-dom'
import Modal from '../../components/Modal'
import { ROUTES } from '../../config/routes'
import type { FromState } from '../../auth/guards'
import { AI_DAILY_LIMIT } from '../../ai/contract'

const PENDING_KEY = 'checksstudio.pendingSave'

/** Remembers that a guest wanted to save, so the save completes once they have an account. */
function markPendingSave() {
  try {
    sessionStorage.setItem(PENDING_KEY, '1')
  } catch {
    /* storage blocked — they'll just press Save again */
  }
}

/** True once, if a save was waiting for sign-up. */
export function takePendingSave(): boolean {
  try {
    const pending = sessionStorage.getItem(PENDING_KEY) === '1'
    sessionStorage.removeItem(PENDING_KEY)
    return pending
  } catch {
    return false
  }
}

/** Where to come back to after signing up: the studio, with the design still open. */
function useReturnState(): FromState {
  const { pathname, search, hash } = useLocation()
  return { from: { pathname, search, hash } }
}

/** Shown when a guest presses Save. */
export default function SaveGate({ onClose }: { onClose: () => void }) {
  const back = useReturnState()
  return (
    <Modal label="Create an account to save" head={<h2>Keep this design</h2>} onClose={onClose}>
      <div className="save-gate">
        <div className="save-gate-mark" aria-hidden="true">
          <span className="brand-mark">
            <i />
            <i />
          </span>
        </div>
        <p>
          Create a free account to save your designs and open them again on any device. Your design stays exactly as
          it is — it’ll be saved the moment you’re signed in.
        </p>
        <div className="save-gate-actions">
          <Link className="btn" to={ROUTES.register} state={back} onClick={markPendingSave}>
            Create free account
          </Link>
          <Link className="btn ghost" to={ROUTES.login} state={back} onClick={markPendingSave}>
            I have an account
          </Link>
        </div>
        <button className="save-gate-later" onClick={onClose}>
          Not now — keep designing
        </button>
        <small>Without an account you can still export PNGs, the thread count, and share links.</small>
      </div>
    </Modal>
  )
}

/** What guests see in the AI assistant: it's for members only. */
export function AiLocked() {
  const back = useReturnState()
  return (
    <div className="ai-locked">
      <span className="ai-locked-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      </span>
      <strong>Sign up to use the AI assistant</strong>
      <span>
        Describe a cloth in plain words and the assistant writes the colours, formula and weave. Free accounts get{' '}
        {AI_DAILY_LIMIT} AI messages a day.
      </span>
      <div className="ai-locked-actions">
        <Link className="btn" to={ROUTES.register} state={back}>
          Create free account
        </Link>
        <Link className="btn ghost" to={ROUTES.login} state={back}>
          Sign in
        </Link>
      </div>
    </div>
  )
}

/** "My designs" for guests: what an account gets them. */
export function GuestGalleryEmpty() {
  const back = useReturnState()
  return (
    <div className="empty-state">
      <strong>Save designs with a free account</strong>
      <span>Sign up to keep your designs here and open them on any device.</span>
      <Link className="btn" to={ROUTES.register} state={back}>
        Create free account
      </Link>
      <Link className="btn ghost" to={ROUTES.login} state={back}>
        Sign in
      </Link>
    </div>
  )
}
