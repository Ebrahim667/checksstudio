import { useEffect, useRef, useState } from 'react'
import type { Design } from '../../types'
import { renderSwatch } from '../../lib/exporters'
import { prefersReducedMotion } from '../lib/hooks'

interface Props {
  design: Design
  /** Pixel size of the (square) canvas backing store. CSS sizes it on screen. */
  size?: number
  /** Pixels per thread. */
  cell?: number
  /** Weave the cloth in pick by pick, with a shuttle line, when the design changes. */
  weave?: boolean
  /** How long one weave-in takes. */
  duration?: number
  className?: string
  label?: string
}

/**
 * Real cloth from the studio's renderer. When the design changes the new cloth
 * is woven over the old one from the top, a pick at a time, like a loom.
 */
export default function WovenCanvas({ design, size = 640, cell, weave = true, duration = 1400, className, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [shuttle, setShuttle] = useState<number | null>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const src = renderSwatch(design, size, cell ?? design.threadSize)

    if (!weave || prefersReducedMotion()) {
      ctx.drawImage(src, 0, 0)
      return
    }

    let raf = 0
    let drawn = 0
    const start = performance.now()
    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 2.2)
      const row = Math.round(eased * size)
      if (row > drawn) {
        ctx.drawImage(src, 0, drawn, size, row - drawn, 0, drawn, size, row - drawn)
        drawn = row
      }
      setShuttle(t < 1 ? row / size : null)
      if (t < 1) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [design, size, cell, weave, duration])

  return (
    <div className={'woven ' + (className ?? '')}>
      <canvas ref={ref} width={size} height={size} role="img" aria-label={label ?? `${design.name} cloth`} />
      {shuttle !== null && <span className="woven-shuttle" style={{ top: `${shuttle * 100}%` }} aria-hidden="true" />}
    </div>
  )
}
