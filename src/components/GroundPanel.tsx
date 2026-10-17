import { useMemo } from 'react'
import type { Design } from '../types'
import type { Compiled } from '../lib/compile'
import { WEAVE_GROUPS, WEAVES } from '../lib/weaves'
import { luminance } from '../lib/render'
import WeaveThumb from './WeaveThumb'

type Patch = Partial<Design> | ((d: Design) => Partial<Design>)

interface Props {
  design: Design
  compiled: Compiled
  onChange: (patch: Patch, tag?: string) => void
  open: boolean
  onClose: () => void
}

function Slider({
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  suffix,
  onChange,
}: {
  label: string
  hint?: string
  value: number
  min: number
  max: number
  step?: number
  suffix?: string
  onChange: (v: number) => void
}) {
  return (
    <label className="slider">
      <span className="slider-top">
        <span>{label}</span>
        <b>
          {step < 1 ? Math.round(value * 100) + '%' : value}
          {suffix}
        </b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      {hint && <small>{hint}</small>}
    </label>
  )
}

export default function GroundPanel({ design, compiled, onChange, open, onClose }: Props) {
  /** Thumbnails read best with the palette's own extremes. */
  const [dark, light] = useMemo(() => {
    const sorted = [...design.palette].sort((a, b) => luminance(a.hex) - luminance(b.hex))
    return [sorted[0]?.hex ?? '#222222', sorted[sorted.length - 1]?.hex ?? '#dddddd']
  }, [design.palette])

  const repeatInches = compiled.warp.length / Math.max(1, design.epi)

  return (
    <aside className={'panel panel-right' + (open ? ' open' : '')} aria-label="Ground">
      <div className="panel-head">
        <h2>Ground</h2>
        <button className="panel-close only-mobile" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <p className="panel-note">
        The ground is how the threads interlace. It decides whether your colours read crisp, blurred, or
        broken into a tweed.
      </p>

      <div className="weave-current">
        <WeaveThumb weave={compiled.weave} warp={dark} weft={light} size={62} cell={5} />
        <div>
          <strong>{compiled.weave.name}</strong>
          <small>{compiled.weave.hint}</small>
        </div>
      </div>

      <div className="weave-groups">
        {WEAVE_GROUPS.map((group) => (
          <div className="weave-group" key={group}>
            <h3>{group}</h3>
            <div className="weave-grid">
              {WEAVES.filter((w) => w.group === group).map((w) => (
                <button
                  key={w.id}
                  className={'weave-card' + (w.id === design.weave ? ' on' : '')}
                  onClick={() => onChange({ weave: w.id })}
                  title={w.hint}
                >
                  <WeaveThumb weave={w} warp={dark} weft={light} />
                  <span>{w.name}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="panel-section">
        <h3>Cloth</h3>
        <Slider
          label="Thread size"
          hint="How big each single thread is drawn on screen."
          value={design.threadSize}
          min={1}
          max={14}
          suffix="px"
          onChange={(v) => onChange({ threadSize: v }, 'threadSize')}
        />
        <Slider
          label="Yarn texture"
          hint="Melange and slub — flat worsted at zero, hairy tweed at full."
          value={design.texture}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => onChange({ texture: v }, 'texture')}
        />
        <Slider
          label="Relief"
          hint="How rounded and three-dimensional each thread looks."
          value={design.relief}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => onChange({ relief: v }, 'relief')}
        />
        <Slider
          label="Sett density"
          hint="Ends per inch on the loom — sets the real-world size of the repeat."
          value={design.epi}
          min={16}
          max={140}
          suffix=" epi"
          onChange={(v) => onChange({ epi: v }, 'epi')}
        />
      </div>

      <div className="spec">
        <div>
          <span>Repeat</span>
          <b>
            {compiled.warp.length} × {compiled.weft.length}
          </b>
          <small>ends × picks</small>
        </div>
        <div>
          <span>On cloth</span>
          <b>{repeatInches.toFixed(1)}″</b>
          <small>{(repeatInches * 2.54).toFixed(1)} cm</small>
        </div>
        <div>
          <span>Interlacing</span>
          <b>{compiled.weave.repeat}</b>
          <small>thread repeat</small>
        </div>
      </div>
    </aside>
  )
}
