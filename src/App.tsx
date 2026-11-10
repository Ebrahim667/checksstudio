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

const HISTORY_LIMIT = 80

/** index.html picks the theme (saved choice, else the system's) before the first paint. */
const initialTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

interface AppProps {
  /** Rendered at the end of the top bar — the account menu when signed in. */
  accountSlot?: ReactNode
}

export default function App({ accountSlot }: AppProps = {}) {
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
    setGallery(loadGallery())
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
    },
    [update, say],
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

  const save = useCallback(() => {
    setGallery(saveToGallery(design, thumbnail(design)))
    say('Saved to your designs')
  }, [design, say])

  const share = useCallback(async () => {
    const url = shareUrl(design)
    try {
      await navigator.clipboard.writeText(url)
      say('Share link copied — anyone who opens it gets this design')
    } catch {
      window.prompt('Copy your share link:', url)
    }
  }, [design, say])

  const exportTile = useCallback(() => {
    downloadCanvas(renderTile(design), slug(design.name) + '-repeat.png')
    say('Seamless repeat exported')
  }, [design, say])

  const exportSwatch = useCallback(() => {
    downloadCanvas(
      renderSwatch(design, 1600, Math.max(4, design.threadSize)),
      slug(design.name) + '-swatch.png',
    )
    say('Swatch exported')
  }, [design, say])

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
        if (d) load({ ...d, id: makeId(), updatedAt: Date.now() }, 'Design imported')
        else say('That file is not a Checks Studio design')
      }
      reader.readAsText(file)
    },
    [load, say],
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
        onExportJson={() => downloadJson(design)}
        onExportCount={() => downloadThreadCount(design)}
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
            <AiDock ref={aiRef} design={design} onApply={applyAi} />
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
          gallery={gallery}
          presets={DESIGN_PRESETS}
          currentId={design.id}
          onClose={() => setShowGallery(false)}
          onOpen={(d) => {
            load({ ...d })
            setShowGallery(false)
          }}
          onOpenPreset={(p) => {
            load(designFromPreset(p))
            setShowGallery(false)
          }}
          onDelete={(id) => setGallery(removeFromGallery(id))}
          onDuplicate={(d) => setGallery(duplicateInGallery(d, d.thumb))}
        />
      )}

      {showHelp && <HelpSheet onClose={() => setShowHelp(false)} />}

      <div className="toast-rail" aria-live="polite">
        {toast && <div className="toast">{toast}</div>}
      </div>
    </div>
  )
}
     