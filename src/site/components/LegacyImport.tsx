import { useState } from 'react'
import { authBackend } from '../../config/env'
import { loadGallery, removeFromGallery } from '../../lib/storage'
import type { DesignLibrary } from '../../library/types'

/**
 * Designs saved in this browser before accounts existed. Offered once to the
 * signed-in user — never moved automatically, since a shared computer could
 * hold someone else's work.
 */
export default function LegacyImport({ library, onDone }: { library: DesignLibrary; onDone: (msg: string) => void }) {
  const [found, setFound] = useState(() => (authBackend === 'convex' ? loadGallery() : []))
  const [busy, setBusy] = useState(false)
  if (!found.length) return null

  const importAll = async () => {
    setBusy(true)
    let moved = 0
    for (const d of [...found].reverse()) {
      try {
        await library.save(d, d.thumb)
        removeFromGallery(d.id)
        moved++
      } catch {
        /* keep it in the browser and carry on */
      }
    }
    setFound(loadGallery())
    setBusy(false)
    onDone(moved === found.length ? `Moved ${moved} design${moved === 1 ? '' : 's'} to your account.` : `Moved ${moved} of ${found.length}. Try again for the rest.`)
  }

  return (
    <div className="legacy-import" role="status">
      <span>
        <b>{found.length}</b> design{found.length === 1 ? ' is' : 's are'} saved in this browser from before accounts.
      </span>
      <button className="btn" onClick={importAll} disabled={busy}>
        {busy ? 'Moving…' : 'Move to my account'}
      </button>
      <button className="btn ghost" onClick={() => setFound([])} disabled={busy}>
        Not now
      </button>
    </div>
  )
}
