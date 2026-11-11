import { useEffect, useMemo, useState } from 'react'
import App from '../../App'
import AccountMenu from '../../auth/AccountMenu'
import { useAuth } from '../../auth/AuthContext'
import { SITE } from '../../config/site'
import { useDesignLibrary } from '../../library/useDesignLibrary'
import { useTitle } from '../lib/hooks'
import SaveGate, { AiLocked, GuestGalleryEmpty, takePendingSave } from '../components/SaveGate'
import { useAiAccess } from '../../ai/access/useAiAccess'
import { recallCurrent } from '../../lib/storage'
import { thumbnail } from '../../lib/exporters'
import LegacyImport from '../components/LegacyImport'
import { designProps, track } from '../../analytics'
import type { StudioActivity } from '../../activity'
import type { DesignLibrary } from '../../library/types'

/** Studio activity → analytics events. */
function trackActivity(a: StudioActivity) {
  switch (a.type) {
    case 'export':
      return track('design_exported', { ...designProps(a.design), format: a.format })
    case 'share':
      return track('share_link_copied', designProps(a.design))
    case 'open':
      return track('design_opened', { ...designProps(a.design), source: a.source })
    case 'ai_sent':
      return track('ai_message_sent', { prompt: a.prompt.slice(0, 500), scope: a.scope, conversation_turn: a.turn })
    case 'ai_applied':
      return track('ai_design_applied', designProps(a.design))
    case 'ai_limit':
      return track('ai_limit_reached')
    case 'ai_locked':
      return track('ai_locked_guest')
    case 'ai_error':
      return track('ai_error', { message: a.message.slice(0, 200) })
  }
}

/** The same library, reporting successful saves, deletes and copies. */
function withTracking(lib: DesignLibrary): DesignLibrary {
  return {
    ...lib,
    save: async (d, thumb) => {
      await lib.save(d, thumb)
      track('design_saved', designProps(d))
    },
    remove: async (id) => {
      await lib.remove(id)
      track('design_deleted')
    },
    duplicate: async (d, thumb) => {
      await lib.duplicate(d, thumb)
      track('design_duplicated', designProps(d))
    },
  }
}

/**
 * The design studio, open to everyone. Guests can design, export and share;
 * saving to "My designs" needs a free account.
 */
export default function Studio() {
  useTitle(`Studio · ${SITE.name}`)
  const { status } = useAuth()
  const baseLibrary = useDesignLibrary()
  const library = useMemo(() => withTracking(baseLibrary), [baseLibrary])
  const ai = useAiAccess()
  const [gate, setGate] = useState(false)
  const [note, setNote] = useState('')

  // A guest pressed Save, then signed up: finish that save for them.
  useEffect(() => {
    if (status !== 'signed-in' || !library.canSave || !takePendingSave()) return
    const design = recallCurrent()
    if (!design) return
    baseLibrary.save(design, thumbnail(design)).then(
      () => {
        setNote(`“${design.name}” is saved to your account.`)
        track('design_saved', { ...designProps(design), automatic: true })
      },
      () => setNote('Signed in — press Save to keep your design.'),
    )
  }, [status, library, baseLibrary])

  useEffect(() => {
    if (!note) return
    const t = window.setTimeout(() => setNote(''), 4000)
    return () => window.clearTimeout(t)
  }, [note])

  return (
    <>
      <App
        accountSlot={<AccountMenu />}
        library={library}
        onRequireAccount={() => {
          setGate(true)
          track('save_blocked_guest')
        }}
        galleryEmpty={status === 'signed-in' ? undefined : <GuestGalleryEmpty />}
        aiAccess={{ ...ai, lockedView: <AiLocked /> }}
        onActivity={trackActivity}
      />
      {gate && <SaveGate onClose={() => setGate(false)} />}
      {status === 'signed-in' && library.canSave && <LegacyImport library={library} onDone={setNote} />}
      {note && (
        <div className="toast-rail studio-note" aria-live="polite">
          <div className="toast">{note}</div>
        </div>
      )}
    </>
  )
}
