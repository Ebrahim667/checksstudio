import { useMemo, useState } from 'react'
import type { Design, Swatch } from '../types'
import type { Compiled } from '../lib/compile'
import { MAX_SLOTS, MIN_SLOTS, PALETTE_PRESETS, SLOT_KEYS } from '../lib/presets'
import { harmony, shift } from '../lib/color'
import { readableInk } from '../lib/render'

type Patch = Partial<Design> | ((d: Design) => Partial<Design>)

interface Props {
  design: Design
  compiled: Compiled
  onChange: (patch: Patch, tag?: string) => void
  open: boolean
  onClose: () => void
}

export default function ColorPanel({ design, compiled, onChange, open, onClose }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null)

  /** How much of the finished cloth each colour actually covers. */
  const usage = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const k of compiled.warpKeys) counts[k] = (counts[k] ?? 0) + 1
    for (const k of compiled.weftKeys) counts[k] = (counts[k] ?? 0) + 1
    const total = compiled.warpKeys.length + compiled.weftKeys.length || 1
    return { counts, total }
  }, [compiled])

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
    onChange((d) =>
      d.palette.length <= MIN_SLOTS ? {} : { palette: d.palette.slice(0, -1) },
    )

  return (
    <aside className={'panel panel-left' + (open ? ' open' : '')} aria-label="Colours">
      <div className="panel-head">
        <h2>Colours</h2>
        <button className="panel-close only-mobile" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <p className="panel-note">
        Each colour has a letter. Write that letter in the formula and this is the yarn you get.
      </p>

      <div className="swatch-list">
        {design.palette.map((s) => {
          const used = usage.counts[s.key] ?? 0
          const pct = Math.round((used / usage.total) * 100)
          const isOpen = expanded === s.key
          return (
            <div className={'swatch' + (isOpen ? ' open' : '')} key={s.key}>
              <div className="swatch-main">
                <label className="swatch-chip" style={{ background: s.hex, color: readableInk(s.hex) }}>
                  <span>{s.key}</span>
                  <input
                    type="color"
                    value={s.hex}
                    aria-label={'Colour ' + s.key}
                    onChange={(e) => setSwatch(s.key, { hex: e.target.value }, 'hex-' + s.key)}
                  />
                </label>

                <div className="swatch-body">
                  <input
                    className="swatch-name"
                    value={s.name}
                    spellCheck={false}
                    aria-label={'Name for colour ' + s.key}
                    onChange={(e) => setSwatch(s.key, { name: e.target.value }, 'name-' + s.key)}
                  />
                  <div className="swatch-meta">
                    <span className="usage-bar" title={pct + '% of the cloth'}>
                      <i style={{ width: Math.max(2, pct) + '%', background: s.hex }} />
                    </span>
                    <span className="usage-num">{pct}%</span>
                  </div>
                </div>

                <button
                  className="swatch-more"
                  onClick={() => setExpanded(isOpen ? null : s.key)}
                  aria-label="Tune this colour"
                >
                  {isOpen ? '▴' : '▾'}
                </button>
              </div>

              {isOpen && (
                <div className="swatch-tools">
                  <input
                    className="hex-field"
                    value={s.hex}
                    spellCheck={false}
                    onChange={(e) => {
                      const v = e.target.value.startsWith('#') ? e.target.value : '#' + e.target.value
                      setSwatch(s.key, { hex: v }, 'hexfield-' + s.key)
                    }}
                  />
                  <div className="nudges">
                    <button onClick={() => setSwatch(s.key, { hex: shift(s.hex, 0, 0, 0.05) })} title="Lighter">
                      ☀
                    </button>
                    <button onClick={() => setSwatch(s.key, { hex: shift(s.hex, 0, 0, -0.05) })} title="Darker">
                      ☾
                    </button>
                    <button onClick={() => setSwatch(s.key, { hex: shift(s.hex, 0, 0.06) })} title="More saturated">
                      ◉
                    </button>
                    <button onClick={() => setSwatch(s.key, { hex: shift(s.hex, 0, -0.06) })} title="Softer">
                      ○
                    </button>
                    <button onClick={() => setSwatch(s.key, { hex: shift(s.hex, 12) })} title="Shift hue">
                      ↻
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="slot-controls">
        <button onClick={removeSlot} disabled={design.palette.length <= MIN_SLOTS}>
          − Slot
        </button>
        <span>{design.palette.length} colours (A–{design.palette[design.palette.length - 1]?.key})</span>
        <button onClick={addSlot} disabled={design.palette.length >= MAX_SLOTS}>
          + Slot
        </button>
      </div>

      <div className="panel-section">
        <h3>Palettes</h3>
        <div className="palette-grid">
          {PALETTE_PRESETS.map((p) => (
            <button key={p.name} className="palette-card" onClick={() => applyPalette(p.colors)} title={p.name}>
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
          Surprise me
        </button>
      </div>
    </aside>
  )
}
