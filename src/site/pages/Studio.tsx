import { useEffect, useState } from 'react'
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

/**
 * The design studio, open to everyone. Guests can design, export and share;
 * saving to "My designs" needs a free account.
 */
export default function Studio() {
  useTitle(`Studio · ${SITE.name}`)
  const { status } = useAuth()
  const library = useDesignLibrary()
  const ai = useAiAccess()
  const [gate, setGate] = useState(false)
  const [note, setNote] = useState('')

  // A guest pressed Save, then signed up: finish that save for them.
  useEffect(() => {
    if (status !== 'signed-in' || !library.canSave || !takePendingSave()) return
    const design = recallCurrent()
    if (!design) return
    library.save(design, thumbnail(design)).then(
      () => setNote(`“${design.name}” is saved to your account.`),
      () => setNote('Signed in — press Save to keep your design.'),
    )
  }, [status, library])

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
        onRequireAccount={() => setGate(true)}
        galleryEmpty={status === 'signed-in' ? undefined : <GuestGalleryEmpty />}
        aiAccess={{ ...ai, lockedView: <AiLocked /> }}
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
