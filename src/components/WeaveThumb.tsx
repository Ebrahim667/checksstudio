import { useEffect, useRef } from 'react'
import type { Weave } from '../lib/weaves'
import { drawCloth, hexToRgb } from '../lib/render'

interface Props {
  weave: Weave
  warp: string
  weft: string
  size?: number
  cell?: number
}

/** A tiny loom: shows the interlacement alone, with no colour sett confusing it. */
export default function WeaveThumb({ weave, warp, weft, size = 52, cell = 4 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const px = Math.round(size * dpr)
    canvas.width = px
    canvas.height = px
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.putImageData(
      drawCloth(px, px, {
        warp: [hexToRgb(warp)],
        weft: [hexToRgb(weft)],
        weave,
        cell: Math.max(2, Math.round(cell * dpr)),
        offsetI: 0,
        offsetJ: 0,
        texture: 0.1,
        relief: 0.6,
      }),
      0,
      0,
    )
  }, [weave, warp, weft, size, cell])

  return <canvas ref={ref} className="weave-thumb" style={{ width: size, height: size }} aria-hidden="true" />
}
