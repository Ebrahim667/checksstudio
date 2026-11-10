import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Design, DesignChange, Swatch, Theme } from '../types'
import type { Compiled } from '../lib/compile'

interface Props {
  design: Design
  compiled: Compiled
  onChange: DesignChange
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
  theme: Theme
  onToggleTheme: () => void
  /** Optional extra controls at the far right (the account menu). */
  accountSlot?: ReactNode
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

  const insert = (key: string, field: 'warpFormula' | 'weftFormula') =>
    onChange((d) => ({ [field]: (d[field].trim() + ' 4' + key).trim() }), 'insert-' + field)

  const exportItems = [
    { label: 'Seamless repeat (PNG)', hint: 'One perfect tile — use as a pattern fill', run: p.onExportTile },
    { label: 'Large swatch (PNG)', hint: '1600px square, centred on the pivot', run: p.onExportSwatch },
    { label: 'Thread count (TXT)', hint: 'The written sett, for the mill', run: p.onExportCount },
    { label: 'Design file (JSON)', hint: 'Back up or hand to someone else', run: p.onExportJson },
    { label: 'Import design file…', hint: 'Open a .checks.json', run: () => fileRef.current?.click() },
  ]

  return (
    <header className="topbar">
      <div className="topbar-row">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
          </span>
          <span className="brand-text">
            <strong>Checks</strong>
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
                {exportItems.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => {
                      setMenu(false)
                      item.run()
                    }}
                  >
                    {item.label}
                    <small>{item.hint}</small>
                  </button>
                ))}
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
          <button
            className="theme-switch"
            onClick={p.onToggleTheme}
            role="switch"
            aria-checked={p.theme === 'dark'}
            aria-label="Dark mode"
            title={p.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <span className="theme-knob" aria-hidden="true" />
          </button>
          <button className="icon-btn" onClick={p.onOpenHelp} title="How the formula works (?)">
            ?
          </button>
          {p.accountSlot}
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
          <FormulaLine
            id="warp-formula"
            axis="Warp"
            direction="↕ vertical"
            value={design.warpFormula}
            placeholder="e.g. 2E 3F 12A 4B"
            hasError={compiled.warpErrors.length > 0}
            palette={design.palette}
            onType={(text) => onChange({ warpFormula: text }, 'warp-formula')}
            onAdd={(key) => insert(key, 'warpFormula')}
          />
          {!design.linked && (
            <FormulaLine
              axis="Weft"
              direction="↔ horizontal"
              value={design.weftFormula}
              placeholder="e.g. 6C 2A 18D"
              hasError={compiled.weftErrors.length > 0}
              palette={design.palette}
              onType={(text) => onChange({ weftFormula: text }, 'weft-formula')}
              onAdd={(key) => insert(key, 'weftFormula')}
            />
          )}
        </div>

        <label className="link-toggle" title="A true check uses the same sequence in both directions">
          <input
            type="checkbox"
            checked={design.linked}
            // Either way the weft starts as a copy of the warp, so the cloth does not jump.
            onChange={(e) => onChange({ linked: e.target.checked, weftFormula: design.warpFormula })}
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
    </header>
  )
}

/** One formula box with its axis label and the colour keys that append to it. */
function FormulaLine(props: {
  id?: string
  axis: string
  direction: string
  value: string
  placeholder: string
  hasError: boolean
  palette: Swatch[]
  onType: (text: string) => void
  onAdd: (key: string) => void
}) {
  return (
    <div className="formula-line">
      <span className="axis-tag">
        {props.axis}
        <small>{props.direction}</small>
      </span>
      <input
        id={props.id}
        className={'formula-input' + (props.hasError ? ' has-error' : '')}
        value={props.value}
        spellCheck={false}
        autoCapitalize="characters"
        placeholder={props.placeholder}
        onChange={(e) => props.onType(e.target.value)}
      />
      <div className="quick-keys">
        {props.palette.map((s) => (
          <button
            key={s.key}
            style={{ background: s.hex }}
            onClick={() => props.onAdd(s.key)}
            title={'Add 4 threads of ' + s.name}
          >
            <span>{s.key}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
