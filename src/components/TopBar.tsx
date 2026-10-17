import { useEffect, useRef, useState } from 'react'
import type { Design } from '../types'
import type { Compiled } from '../lib/compile'
import SettStrip from './SettStrip'

type Patch = Partial<Design> | ((d: Design) => Partial<Design>)

interface Props {
  design: Design
  compiled: Compiled
  onChange: (patch: Patch, tag?: string) => void
  onUndo: () => void
  onRedo: () => void
  canUndo: boolean
  canRedo: boolean
  onSave: () => void
  onShare: () => void
  onExportTile: () => void
  onExportSwatch: () => void
  onExportJson: () => void
  onExportCount: () => void
  onImport: (file: File) => void
  onOpenGallery: () => void
  onOpenHelp: () => void
}

export default function TopBar(p: Props) {
  const { design, compiled, onChange } = p
  const [menu, setMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!menu) return
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menu])

  const insert = (key: string, target: 'warp' | 'weft') => {
    const field = target === 'warp' ? 'warpFormula' : 'weftFormula'
    onChange((d) => ({ [field]: (d[field].trim() + ' 4' + key).trim() }), 'insert-' + target)
  }

  return (
    <header className="topbar">
      <div className="topbar-row">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
          </span>
          <span className="brand-text">
            <strong>Cheaks</strong>
            <small>studio</small>
          </span>
        </div>

        <input
          className="name-field"
          value={design.name}
          spellCheck={false}
          aria-label="Design name"
          onChange={(e) => onChange({ name: e.target.value }, 'name')}
        />

        <div className="topbar-actions">
          <button className="icon-btn" onClick={p.onUndo} disabled={!p.canUndo} title="Undo (Ctrl+Z)">
            ↺
          </button>
          <button className="icon-btn" onClick={p.onRedo} disabled={!p.canRedo} title="Redo (Ctrl+Shift+Z)">
            ↻
          </button>
          <span className="divider" />
          <button className="btn ghost" onClick={p.onOpenGallery}>
            Designs
          </button>
          <button className="btn ghost" onClick={p.onSave} title="Save (Ctrl+S)">
            Save
          </button>
          <button className="btn" onClick={p.onShare}>
            Share link
          </button>
          <div className="menu-wrap" ref={menuRef}>
            <button className="btn ghost" onClick={() => setMenu((v) => !v)} aria-expanded={menu}>
              Export ▾
            </button>
            {menu && (
              <div className="menu">
                <button onClick={() => { setMenu(false); p.onExportTile() }}>
                  Seamless repeat (PNG)
                  <small>One perfect tile — use as a pattern fill</small>
                </button>
                <button onClick={() => { setMenu(false); p.onExportSwatch() }}>
                  Large swatch (PNG)
                  <small>1600px square, centred on the pivot</small>
                </button>
                <button onClick={() => { setMenu(false); p.onExportCount() }}>
                  Thread count (TXT)
                  <small>The written sett, for the mill</small>
                </button>
                <button onClick={() => { setMenu(false); p.onExportJson() }}>
                  Design file (JSON)
                  <small>Back up or hand to someone else</small>
                </button>
                <button onClick={() => { setMenu(false); fileRef.current?.click() }}>
                  Import design file…
                  <small>Open a .cheak.json</small>
                </button>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) p.onImport(f)
                e.target.value = ''
              }}
            />
          </div>
          <button className="icon-btn" onClick={p.onOpenHelp} title="How the formula works (?)">
            ?
          </button>
        </div>
      </div>

      <div className="formula-bar">
        <div className="formula-lead">
          <label className="formula-label" htmlFor="warp-formula">
            Formula
            <small>centre → outer edge</small>
          </label>
          <div className="seg">
            <button
              className={design.mode === 'mirror' ? 'on' : ''}
              onClick={() => onChange({ mode: 'mirror' })}
              title="The sequence reflects at both pivots — a symmetric sett"
            >
              Mirror
            </button>
            <button
              className={design.mode === 'repeat' ? 'on' : ''}
              onClick={() => onChange({ mode: 'repeat' })}
              title="The sequence simply repeats — a running check"
            >
              Repeat
            </button>
          </div>
        </div>

        <div className="formula-fields">
          <div className="formula-line">
            <span className="axis-tag">Warp<small>↕ vertical</small></span>
            <input
              id="warp-formula"
              className={'formula-input' + (compiled.errors.length ? ' has-error' : '')}
              value={design.warpFormula}
              spellCheck={false}
              autoCapitalize="characters"
              placeholder="e.g. 2E 3F 12A 4B"
              onChange={(e) => onChange({ warpFormula: e.target.value }, 'warp-formula')}
            />
            <div className="quick-keys">
              {design.palette.map((s) => (
                <button
                  key={s.key}
                  style={{ background: s.hex }}
                  onClick={() => insert(s.key, 'warp')}
                  title={'Add 4 threads of ' + s.name}
                >
                  <span>{s.key}</span>
                </button>
              ))}
            </div>
          </div>

          {!design.linked && (
            <div className="formula-line">
              <span className="axis-tag">Weft<small>↔ horizontal</small></span>
              <input
                className="formula-input"
                value={design.weftFormula}
                spellCheck={false}
                placeholder="e.g. 6C 2A 18D"
                onChange={(e) => onChange({ weftFormula: e.target.value }, 'weft-formula')}
              />
              <div className="quick-keys">
                {design.palette.map((s) => (
                  <button
                    key={s.key}
                    style={{ background: s.hex }}
                    onClick={() => insert(s.key, 'weft')}
                    title={'Add 4 threads of ' + s.name}
                  >
                    <span>{s.key}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <label className="link-toggle" title="A true check uses the same sequence in both directions">
          <input
            type="checkbox"
            checked={design.linked}
            onChange={(e) =>
              onChange({
                linked: e.target.checked,
                weftFormula: e.target.checked ? design.warpFormula : design.weftFormula || design.warpFormula,
              })
            }
          />
          <span>Square check</span>
          <small>weft = warp</small>
        </label>
      </div>

      {compiled.errors.length > 0 && (
        <div className="formula-errors">
          {compiled.errors.slice(0, 3).map((e, i) => (
            <span key={i}>{e}</span>
          ))}
        </div>
      )}

      <SettStrip design={design} compiled={compiled} onChange={onChange} />
    </header>
  )
}
