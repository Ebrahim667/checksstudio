import { useEffect, useState } from 'react'
import type { Design, Run } from '../types'
import type { Compiled } from '../lib/compile'
import { formatRuns, normalise, parseFormula } from '../lib/formula'
import { readableInk } from '../lib/render'

type Patch = Partial<Design> | ((d: Design) => Partial<Design>)
type Field = 'warpFormula' | 'weftFormula'

interface Props {
  design: Design
  compiled: Compiled
  onChange: (patch: Patch, tag?: string) => void
}

/**
 * The sett strip is the formula made touchable: every run in the formula is a
 * block you can click, recolour, widen or delete. Editing a block rewrites the
 * formula text, so the two views never disagree.
 */
export default function SettStrip({ design, compiled, onChange }: Props) {
  const [selected, setSelected] = useState<{ field: Field; index: number } | null>(null)

  useEffect(() => {
    setSelected(null)
  }, [design.id])

  const strips: { field: Field; label: string }[] = design.linked
    ? [{ field: 'warpFormula', label: 'Sett' }]
    : [
        { field: 'warpFormula', label: 'Warp sett' },
        { field: 'weftFormula', label: 'Weft sett' },
      ]

  const runsOf = (field: Field) =>
    parseFormula(design[field], design.palette.map((s) => s.key)).runs

  const commit = (field: Field, runs: Run[]) => {
    const text = formatRuns(normalise(runs))
    onChange(
      design.linked && field === 'warpFormula'
        ? { warpFormula: text, weftFormula: text }
        : ({ [field]: text } as Partial<Design>),
      'strip',
    )
  }

  const setCount = (field: Field, index: number, count: number) => {
    const runs = runsOf(field)
    if (!runs[index]) return
    runs[index] = { ...runs[index], count: Math.max(1, Math.min(400, count)) }
    commit(field, runs)
  }

  const setColor = (field: Field, index: number, key: string) => {
    const runs = runsOf(field)
    if (!runs[index]) return
    runs[index] = { ...runs[index], key }
    commit(field, runs)
  }

  const insertAfter = (field: Field, index: number) => {
    const runs = runsOf(field)
    const src = runs[index]
    if (!src) return
    const nextKey =
      design.palette[(design.palette.findIndex((s) => s.key === src.key) + 1) % design.palette.length]?.key ??
      src.key
    runs.splice(index + 1, 0, { count: 4, key: nextKey })
    commit(field, runs)
    setSelected({ field, index: index + 1 })
  }

  const removeRun = (field: Field, index: number) => {
    const runs = runsOf(field)
    if (runs.length <= 1) return
    runs.splice(index, 1)
    commit(field, runs)
    setSelected(null)
  }

  const move = (field: Field, index: number, dir: -1 | 1) => {
    const runs = runsOf(field)
    const to = index + dir
    if (to < 0 || to >= runs.length) return
    const [item] = runs.splice(index, 1)
    runs.splice(to, 0, item)
    onChange(
      design.linked && field === 'warpFormula'
        ? { warpFormula: formatRuns(runs), weftFormula: formatRuns(runs) }
        : ({ [field]: formatRuns(runs) } as Partial<Design>),
      'strip-move',
    )
    setSelected({ field, index: to })
  }

  const hexOf = (key: string) => design.palette.find((s) => s.key === key)?.hex ?? '#888888'
  const nameOf = (key: string) => design.palette.find((s) => s.key === key)?.name ?? key

  return (
    <div className="sett-strips">
      {strips.map(({ field, label }) => {
        const runs = runsOf(field)
        const total = runs.reduce((n, r) => n + r.count, 0) || 1
        const sel = selected?.field === field ? selected.index : -1
        const active = sel >= 0 ? runs[sel] : null

        return (
          <div className="sett-block" key={field}>
            <div className="sett-row">
              <span className="sett-label">
                {label}
                <small>{design.mode === 'mirror' ? 'centre → edge' : 'one repeat'}</small>
              </span>

              <div className="strip" role="list">
                {design.mode === 'mirror' && <span className="pivot-tag">pivot</span>}
                {runs.map((r, i) => {
                  const hex = hexOf(r.key)
                  return (
                    <button
                      role="listitem"
                      key={i}
                      className={'strip-run' + (i === sel ? ' selected' : '')}
                      style={{
                        flexGrow: r.count,
                        flexBasis: (r.count / total) * 100 + '%',
                        background: hex,
                        color: readableInk(hex),
                      }}
                      title={r.count + ' threads of ' + nameOf(r.key) + ' — click to edit'}
                      onClick={() => setSelected(i === sel ? null : { field, index: i })}
                    >
                      <span className="run-key">{r.key}</span>
                      <span className="run-count">{r.count}</span>
                    </button>
                  )
                })}
                {runs.length === 0 && <span className="strip-empty">Write a formula to begin — try 2E 3F 12A</span>}
              </div>

              <span className="sett-total">
                {field === 'warpFormula' ? compiled.warp.length : compiled.weft.length}
                <small>ends</small>
              </span>
            </div>

            {active && (
              <div className="run-editor">
                <span className="run-editor-title">
                  Section {sel + 1} — {nameOf(active.key)}
                </span>

                <div className="run-colors">
                  {design.palette.map((s) => (
                    <button
                      key={s.key}
                      className={'run-color' + (s.key === active.key ? ' on' : '')}
                      style={{ background: s.hex, color: readableInk(s.hex) }}
                      onClick={() => setColor(field, sel, s.key)}
                      title={'Change this section to ' + s.name}
                    >
                      {s.key}
                    </button>
                  ))}
                </div>

                <div className="run-count-edit">
                  <button onClick={() => setCount(field, sel, active.count - 1)} title="Narrower">
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={400}
                    value={active.count}
                    onChange={(e) => setCount(field, sel, parseInt(e.target.value, 10) || 1)}
                  />
                  <button onClick={() => setCount(field, sel, active.count + 1)} title="Wider">
                    +
                  </button>
                  <small>threads</small>
                </div>

                <div className="run-tools">
                  <button onClick={() => move(field, sel, -1)} title="Move towards the centre">
                    ←
                  </button>
                  <button onClick={() => move(field, sel, 1)} title="Move towards the edge">
                    →
                  </button>
                  <button onClick={() => insertAfter(field, sel)}>+ Section</button>
                  <button className="danger" onClick={() => removeRun(field, sel)} disabled={runs.length <= 1}>
                    Delete
                  </button>
                  <button className="ghost" onClick={() => setSelected(null)}>
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
