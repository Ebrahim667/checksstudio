import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Design, DesignPatch, Theme } from './types'
import { compile } from './lib/compile'
import { defaultDesign, designFromPreset, DESIGN_PRESETS, makeId } from './lib/presets'
import { asDesign } from './lib/rules'
import {
  recallCurrent,
  rememberCurrent,
  loadGallery,
  saveToGallery,
  removeFromGallery,
  duplicateInGallery,
  isFirstVisit,
  markVisited,
  rememberTheme,
  type SavedDesign,
} from './lib/storage'
import { shareUrl, takeDesignFromUrl } from './lib/share'
import {
  downloadCanvas,
  downloadJson,
  downloadThreadCount,
  renderSwatch,
  renderTile,
  slug,
  thumbnail,
} from './lib/exporters'
import TopBar from './components/TopBar'
import ColorPanel from './components/ColorPanel'
import GroundPanel from './components/GroundPanel'
import LoomCanvas from './components/LoomCanvas'
import Gallery from './components/Gallery'
import HelpSheet from './components/HelpSheet'
import AiDock, { type AiDockHandle } from './components/AiDock'
import type { AiDesign } from './ai/contract'
import type { DesignLibrary } from './library/types'
import type { AiAccess } from './ai/access/types'
import type { ReportActivity } from './activity'

const HISTORY_LIMIT = 80

/** index.html picks the theme (saved choice, else the system's) before the first paint. */
const initialTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

interface AppProps {
  /** Rendered at the end of the top bar — the account menu when signed in. */
  accountSlot?: ReactNode
  /** Where saved designs live. Without one, the studio saves to this browser as it always did. */
  library?: DesignLibrary
  /** Called when a guest tries to save: the host shows the "create an account" prompt. */
  onRequireAccount?: () => void
  /** Replaces the gallery's empty "My designs" message (e.g. a sign-up prompt for guests). */
  galleryEmpty?: ReactNode
  /** Sign-in and daily allowance for the AI assistant. */
  aiAccess?: AiAccess
  /** Told about exports, shares, opened designs and AI use (the site sends these to analytics). */
  onActivity?: ReportActivity
}

export default function App({ accountSlot, library, onRequireAccount, galleryEmpty, aiAccess, onActivity }: AppProps = {}) {
  // Through a ref, so reporting never changes the identity of the callbacks below.
  const activityRef = useRef(onActivity)
  activityRef.current = onActivity
  const report = useCallback<ReportActivity>((a) => activityRef.current?.(a), [])

  // A design arriving on a share link wins over whatever was left on this device.
  const [sharedDesign] = useState(takeDesignFromUrl)
  const [design, setDesignRaw] = useState<Design>(
    () => sharedDesign ?? recallCurrent() ?? defaultDesign(),
  )
  const past = useRef<Design[]>([])
  const future = useRef<Design[]>([])
  const lastTag = useRef<{ tag: string; at: number } | null>(null)

  // not used for now but maybe this bumpHistory will be used later in the future
  const [, bumpHistory] = useState(0)

  const [gallery, setGallery] = useState<SavedDesign[]>([])
  const [showGallery, setShowGallery] = useState(false)
  const [showHelp, setShowHelp] = useState(() => !sharedDesign && isFirstVisit())
  const [mobilePanel, setMobilePanel] = useState<'colors' | 'ground' | null>(null)
  const [toast, setToast] = useState('')
  const [guides, setGuides] = useState(true)
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const aiRef = useRef<AiDockHandle>(null)

  useEffect(() => {
    if (!library) setGallery(loadGallery())
    markVisited()
  }, [])

  const say = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast((t) => (t === msg ? '' : t)), 2400)
  }, [])

  /**
   * Every edit goes through here. `tag` coalesces bursts from one control
   * (dragging a slider, typing in a formula) into a single undo step.
   */
  const update = useCallback(
    (patch: DesignPatch, tag?: string) => {
      setDesignRaw((current) => {
        const changes = typeof patch === 'function' ? patch(current) : patch
        const next = { ...current, ...changes, updatedAt: Date.now() }
        const now = Date.now()
        const coalesce = !!tag && lastTag.current?.tag === tag && now - lastTag.current.at < 700
        if (!coalesce) {
          past.current = [...past.current, current].slice(-HISTORY_LIMIT)
          future.current = []
        }
        lastTag.current = tag ? { tag, at: now } : null
        return next
      })
      bumpHistory((t) => t + 1)
    },
    [],
  )

  const undo = useCallback(() => {
    setDesignRaw((current) => {
      const prev = past.current.pop()
      if (!prev) return current
      future.current = [current, ...future.current].slice(0, HISTORY_LIMIT)
      lastTag.current = null
      return prev
    })
    bumpHistory((t) => t + 1)
  }, [])

  const redo = useCallback(() => {
    setDesignRaw((current) => {
      const next = future.current.shift()
      if (!next) return current
      past.current = [...past.current, current].slice(-HISTORY_LIMIT)
      lastTag.current = null
      return next
    })
    bumpHistory((t) => t + 1)
  }, [])

  /** Replaces the whole design (preset, gallery item, import) as one step. */
  const load = useCallback(
    (d: Design, message?: string) => {
      setDesignRaw((current) => {
        past.current = [...past.current, current].slice(-HISTORY_LIMIT)
        future.current = []
        lastTag.current = null
        return d
      })
      bumpHistory((t) => t + 1)
      if (message) say(message)
    },
    [say],
  )

  /** An AI design lands as one undo step, keeping this design's identity. */
  const applyAi = useCallback(
    (d: AiDesign, message: string) => {
      update(d)
      say(message)
      report({ type: 'ai_applied', design: d })
    },
    [update, say, report],
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    // The browser's own chrome (mobile address bar) follows the theme too.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#111214' : '#f1f1ee')
    rememberTheme(theme)
  }, [theme])

  useEffect(() => {
    const t = window.setTimeout(() => rememberCurrent(design), 400)
    return () => window.clearTimeout(t)
  }, [design])

  const compiled = useMemo(() => compile(design), [design])

  /** Runs a library action, reporting a failure (offline, limit reached) instead of losing it silently. */
  const viaLibrary = useCallback(
    (run: (lib: DesignLibrary) => Promise<void>, done?: string) => {
      if (!library) return
      run(library).then(
        () => done && say(done),
        (err: unknown) => {
          // Server-side messages ("up to 200 designs") arrive as ConvexError data.
          const data = (err as { data?: unknown } | null)?.data
          say(typeof data === 'string' ? data : 'Could not save — check your connection and try again')
        },
      )
    },
    [library, say],
  )

  const save = useCallback(() => {
    if (!library) {
      setGallery(saveToGallery(design, thumbnail(design)))
      say('Saved to your designs')
    } else if (!library.canSave) {
      onRequireAccount?.()
    } else {
      viaLibrary((lib) => lib.save(design, thumbnail(design)), 'Saved to your designs')
    }
  }, [design, say, library, onRequireAccount, viaLibrary])

  const savedDesigns = library ? (library.items ?? []) : gallery

  const share = useCallback(async () => {
    const url = shareUrl(design)
    try {
      await navigator.clipboard.writeText(url)
      say('Share link copied — anyone who opens it gets this design')
    } catch {
      window.prompt('Copy your share link:', url)
    }
    report({ type: 'share', design })
  }, [design, say, report])

  const exportTile = useCallback(() => {
    downloadCanvas(renderTile(design), slug(design.name) + '-repeat.png')
    say('Seamless repeat exported')
    report({ type: 'export', format: 'repeat_png', design })
  }, [design, say, report])

  const exportSwatch = useCallback(() => {
    downloadCanvas(
      renderSwatch(design, 1600, Math.max(4, design.threadSize)),
      slug(design.name) + '-swatch.png',
    )
    say('Swatch exported')
    report({ type: 'export', format: 'swatch_png', design })
  }, [design, say, report])

  const importJson = useCallback(
    (file: File) => {
      const reader = new FileReader()
      reader.onload = () => {
        let d: Design | null = null
        try {
          d = asDesign(JSON.parse(String(reader.result)))
        } catch {
          /* not JSON */
        }
        if (d) {
          load({ ...d, id: makeId(), updatedAt: Date.now() }, 'Design imported')
          report({ type: 'open', source: 'import', design: d })
        }
        else say('That file is not a Checks Studio design')
      }
      reader.readAsText(file)
    },
    [load, say, report],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      const typing = tag === 'INPUT' || tag === 'TEXTAREA'
      const meta = e.ctrlKey || e.metaKey
      if (meta && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (meta && e.key.toLowerCase() === 's') {
        e.preventDefault()
        save()
      } else if (!typing && e.key === '/') {
        e.preventDefault()
        aiRef.current?.focus()
      } else if (!typing && e.key === '?') {
        setShowHelp((v) => !v)
      } else if (e.key === 'Escape') {
        setShowGallery(false)
        setShowHelp(false)
        setMobilePanel(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo, save])

  return (
    <div className="app">
      <TopBar
        design={design}
        compiled={compiled}
        onChange={update}
        onUndo={undo}
        onRedo={redo}
        canUndo={past.current.length > 0}
        canRedo={future.current.length > 0}
        onSave={save}
        onShare={share}
        onExportTile={exportTile}
        onExportSwatch={exportSwatch}
        onExportJson={() => {
          downloadJson(design)
          report({ type: 'export', format: 'json', design })
        }}
        onExportCount={() => {
          downloadThreadCount(design)
          report({ type: 'export', format: 'thread_count', design })
        }}
        onImport={importJson}
        onOpenGallery={() => setShowGallery(true)}
        onOpenHelp={() => setShowHelp(true)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        accountSlot={accountSlot}
      />

      <div className="workspace">
        <ColorPanel
          open={mobilePanel === 'colors'}
          design={design}
          compiled={compiled}
          onChange={update}
          onClose={() => setMobilePanel(null)}
        />

        <main className="stage">
          <div className="stage-body">
            <LoomCanvas design={design} compiled={compiled} guides={guides} theme={theme} onChange={update} />
            <AiDock ref={aiRef} design={design} onApply={applyAi} access={aiAccess} onActivity={report} />
          </div>
          <div className="stage-foot">
            <button className="chip only-mobile" onClick={() => setMobilePanel('colors')}>
              Colours
            </button>
            <label className="chip toggle">
              <input
                type="checkbox"
                checked={guides}
                onChange={(e) => setGuides(e.target.checked)}
              />
              Guides
            </label>
            <span className="stage-meta">
              {compiled.warp.length} ends × {compiled.weft.length} picks
              <i className="dot" />
              <span className="unit">
                {(compiled.warp.length / Math.max(1, design.epi)).toFixed(1)}″ repeat
              </span>
            </span>
            <button className="chip only-mobile" onClick={() => setMobilePanel('ground')}>
              Ground
            </button>
          </div>
        </main>

        <GroundPanel
          open={mobilePanel === 'ground'}
          design={design}
          compiled={compiled}
          onChange={update}
          onClose={() => setMobilePanel(null)}
        />
      </div>

      {showGallery && (
        <Gallery
          gallery={savedDesigns}
          emptyState={galleryEmpty}
          presets={DESIGN_PRESETS}
          currentId={design.id}
          onClose={() => setShowGallery(false)}
          onOpen={(d) => {
            load({ ...d })
            report({ type: 'open', source: 'gallery', design: d })
            setShowGallery(false)
          }}
          onOpenPreset={(p) => {
            const d = designFromPreset(p)
            load(d)
            report({ type: 'open', source: 'preset', design: d })
            setShowGallery(false)
          }}
          onDelete={(id) => (library ? viaLibrary((lib) => lib.remove(id)) : setGallery(removeFromGallery(id)))}
          onDuplicate={(d) =>
            library ? viaLibrary((lib) => lib.duplicate(d, d.thumb), 'Duplicated') : setGallery(duplicateInGallery(d, d.thumb))
          }
        />
      )}

      {showHelp && <HelpSheet onClose={() => setShowHelp(false)} />}

      <div className="toast-rail" aria-live="polite">
        {toast && <div className="toast">{toast}</div>}
      </div>
    </div>
  )
}
     