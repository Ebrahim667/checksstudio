import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import type { Design, DesignChange, Swatch } from '../types'
import type { Compiled } from '../lib/compile'
import { MAX_SLOTS, MIN_SLOTS, PALETTE_PRESETS, SLOT_KEYS } from '../lib/presets'
import { harmony, shift } from '../lib/color'
import { readableInk } from '../lib/render'
import { clamp, tidyHex } from '../lib/rules'

interface Props {
  design: Design
  compiled: Compiled
  onChange: DesignChange
  open: boolean
  onClose: () => void
}

/** Small steps for tuning a colour: hue in degrees, saturation and lightness 0..1. */
const NUDGES: { label: string; title: string; dh: number; ds: number; dl: number }[] = [
  { label: 'Light', title: 'Lighter', dh: 0, ds: 0, dl: 0.05 },
  { label: 'Dark', title: 'Darker', dh: 0, ds: 0, dl: -0.05 },
  { label: 'Rich', title: 'More saturated', dh: 0, ds: 0.06, dl: 0 },
  { label: 'Soft', title: 'Softer', dh: 0, ds: -0.06, dl: 0 },
  { label: 'Hue', title: 'Shift hue', dh: 12, ds: 0, dl: 0 },
]

const POP_GAP = 12
const EDGE = 8

/**
 * A hex box that only applies complete codes (#rrggbb), so a half-typed value
 * never reaches the palette. Leaving the box puts back the real colour.
 */
function HexField({ hex, label, onCommit }: { hex: string; label: string; onCommit: (hex: string) => void }) {
  const [draft, setDraft] = useState(hex)
  useEffect(() => setDraft(hex), [hex])
  return (
    <input
      className="hex-field"
      value={draft}
      spellCheck={false}
      aria-label={label}
      onChange={(e) => {
        setDraft(e.target.value)
        const full = /^#?[0-9a-f]{6}$/i.test(e.target.value.trim()) ? tidyHex(e.target.value) : null
        if (full) onCommit(full)
      }}
      onBlur={() => setDraft(hex)}
    />
  )
}

export default function ColorPanel({ design, compiled, onChange, open, onClose }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  /** The square the editor points at, and where the editor ended up. */
  const anchorRef = useRef<HTMLElement | null>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<{ style: CSSProperties; below: boolean } | null>(null)

  const close = () => {
    setSelected(null)
    setPlace(null)
    anchorRef.current = null
  }

  /**
   * Beside the square when there is room (desktop), otherwise under it
   * (mobile drawer). Always clamped so the whole editor stays on screen.
   */
  const position = () => {
    const anchor = anchorRef.current
    const pop = popRef.current
    if (!anchor || !pop) return
    const a = anchor.getBoundingClientRect()
    // Scrolled out of the colour list: nothing left to point at.
    const list = anchor.closest('.yarn-list')?.getBoundingClientRect()
    if (list && (a.bottom < list.top || a.top > list.bottom)) return close()
    const w = pop.offsetWidth
    const h = pop.offsetHeight
    const vw = window.innerWidth
    const vh = window.innerHeight

    if (a.right + POP_GAP + w + EDGE <= vw) {
      const top = clamp(a.top + a.height / 2 - 28, EDGE, vh - h - EDGE)
      const arrowY = clamp(a.top + a.height / 2 - top - 5, 12, h - 22)
      setPlace({
        below: false,
        style: {
          left: a.right + POP_GAP,
          top,
          '--arrow-y': arrowY + 'px',
          '--origin': `left ${arrowY}px`,
        } as CSSProperties,
      })
    } else {
      const left = clamp(a.left + a.width / 2 - w / 2, EDGE, vw - w - EDGE)
      const top = clamp(a.bottom + POP_GAP, EDGE, vh - h - EDGE)
      const arrowX = clamp(a.left + a.width / 2 - left - 5, 12, w - 22)
      setPlace({
        below: true,
        style: { left, top, '--arrow-x': arrowX + 'px', '--origin': `${arrowX}px top` } as CSSProperties,
      })
    }
  }

  useLayoutEffect(() => {
    if (selected) position()
  }, [selected])

  useEffect(() => {
    if (!selected) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (popRef.current?.contains(t)) return
      if ((t as Element).closest?.('.yarn-row')) return
      close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', position)
    // Scrolling the panel moves the square; the editor follows it.
    window.addEventListener('scroll', position, true)
    return () => {
      window.removeEventListener('scroll', position, true)
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', position)
    }
  }, [selected])

  // The square for a removed slot is gone, so is its editor.
  useEffect(() => {
    if (selected && !design.palette.some((s) => s.key === selected)) close()
  }, [design.palette, selected])

  /** How much of the finished cloth each colour actually covers. */
  const usage = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const k of compiled.warpKeys) counts[k] = (counts[k] ?? 0) + 1
    for (const k of compiled.weftKeys) counts[k] = (counts[k] ?? 0) + 1
    const total = compiled.warpKeys.length + compiled.weftKeys.length || 1
    return { counts, total }
  }, [compiled])

  const pctOf = (key: string) => Math.round(((usage.counts[key] ?? 0) / usage.total) * 100)

  const setSwatch = (key: string, patch: Partial<Swatch>, tag?: string) =>
    onChange(
      (d) => ({ palette: d.palette.map((s) => (s.key === key ? { ...s, ...patch } : s)) }),
      tag,
    )

  const applyPalette = (colors: Swatch[]) =>
    onChange((d) => ({
      palette: d.palette.map((s, i) => ({
        ...s,
        hex: colors[i]?.hex ?? s.hex,
        name: colors[i]?.name ?? s.name,
      })),
    }))

  const randomise = () => {
    const hexes = harmony()
    onChange((d) => ({
      palette: d.palette.map((s, i) => ({ ...s, hex: hexes[i % hexes.length], name: 'Colour ' + s.key })),
    }))
  }

  const addSlot = () =>
    onChange((d) => {
      if (d.palette.length >= MAX_SLOTS) return {}
      const key = SLOT_KEYS[d.palette.length]
      const source = d.palette[d.palette.length - 1]
      return {
        palette: [...d.palette, { key, name: 'Colour ' + key, hex: shift(source.hex, 40, 0, 0.05) }],
      }
    })

  const removeSlot = () =>
    onChange((d) => (d.palette.length <= MIN_SLOTS ? {} : { palette: d.palette.slice(0, -1) }))

  const active = design.palette.find((s) => s.key === selected) ?? null

  return (
    <aside className={'panel panel-left' + (open ? ' open' : '')} aria-label="Colours">
      <div className="panel-head">
        <h2>Colours</h2>
        <span className="panel-count">{design.palette.length}</span>
        <button className="panel-close only-mobile" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <div className="yarn-list" role="group" aria-label="Colour slots">
        {design.palette.map((s) => {
          const pct = pctOf(s.key)
          return (
            <button
              key={s.key}
              aria-pressed={s.key === selected}
              aria-label={`Colour ${s.key}, ${s.name}`}
              className={'yarn-row' + (s.key === selected ? ' on' : '') + (pct === 0 ? ' idle' : '')}
              onClick={(e) => {
                if (s.key === selected) return close()
                anchorRef.current = e.currentTarget
                setPlace(null)
                setSelected(s.key)
              }}
              title={`${s.key} · ${s.name} · ${pct}% of the cloth`}
            >
              <span className="yarn" style={{ background: s.hex, color: readableInk(s.hex) }}>
                <span className="yarn-key">{s.key}</span>
              </span>
              <span className="yarn-text">
                <strong>{s.name}</strong>
                <small>
                  {s.hex} · {pct}%
                </small>
              </span>
            </button>
          )
        })}
        {design.palette.length < MAX_SLOTS && (
          <button className="yarn-row yarn-add-row" onClick={addSlot} title="Add a colour slot">
            <span className="yarn yarn-add">+</span>
            <span className="yarn-text">
              <strong>Add colour</strong>
              <small>Slot {SLOT_KEYS[design.palette.length]}</small>
            </span>
          </button>
        )}
      </div>

      <p className="panel-note">Click a square to change its colour. Use its letter in the formula.</p>

      {active &&
        createPortal(
          <div
            ref={popRef}
            className={'yarn-pop' + (place?.below ? ' below' : '')}
            // Measured first while hidden, then placed beside its square.
            style={place ? place.style : { visibility: 'hidden', left: 0, top: 0 }}
            role="dialog"
            aria-label={'Edit colour ' + active.key}
          >
            <div className="yarn-pop-head">
              <span>Colour {active.key}</span>
              <button onClick={close} aria-label="Close">
                ✕
              </button>
            </div>
            <div className="yarn-editor-top">
              <label
                className="yarn-pick"
                style={{ background: active.hex, color: readableInk(active.hex) }}
                title="Pick a colour"
              >
                <span>{active.key}</span>
                <input
                  type="color"
                  value={active.hex}
                  aria-label={'Colour ' + active.key}
                  onChange={(e) => setSwatch(active.key, { hex: e.target.value }, 'hex-' + active.key)}
                />
              </label>
              <div className="yarn-fields">
                <input
                  className="yarn-name"
                  value={active.name}
                  spellCheck={false}
                  aria-label={'Name for colour ' + active.key}
                  onChange={(e) => setSwatch(active.key, { name: e.target.value }, 'name-' + active.key)}
                />
                <HexField
                  hex={active.hex}
                  label={'Hex for colour ' + active.key}
                  onCommit={(hex) => setSwatch(active.key, { hex }, 'hexfield-' + active.key)}
                />
              </div>
            </div>

            <div className="nudges">
              {NUDGES.map((n) => (
                <button
                  key={n.label}
                  title={n.title}
                  onClick={() => setSwatch(active.key, { hex: shift(active.hex, n.dh, n.ds, n.dl) })}
                >
                  {n.label}
                </button>
              ))}
            </div>

            <div className="yarn-usage">
              <span className="usage-bar">
                <i style={{ width: Math.max(2, pctOf(active.key)) + '%', background: active.hex }} />
              </span>
              <span>{pctOf(active.key)}% of cloth</span>
            </div>
          </div>,
          document.body,
        )}

      <button
        className="text-btn"
        onClick={removeSlot}
        disabled={design.palette.length <= MIN_SLOTS}
        title={'Remove slot ' + design.palette[design.palette.length - 1]?.key}
      >
        Remove last slot
      </button>

      <div className="panel-section">
        <h3>Palettes</h3>
        <div className="palette-list">
          {PALETTE_PRESETS.map((p) => (
            <button key={p.name} className="palette-row" onClick={() => applyPalette(p.colors)} title={p.name}>
              <span className="palette-swatches">
                {p.colors.map((c) => (
                  <i key={c.key} style={{ background: c.hex }} />
                ))}
              </span>
              <span className="palette-name">{p.name}</span>
            </button>
          ))}
        </div>
        <button className="btn wide ghost" onClick={randomise}>
          Random palette
        </button>
      </div>
    </aside>
  )
}
