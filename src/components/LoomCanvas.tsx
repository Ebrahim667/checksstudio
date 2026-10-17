import { useCallback, useEffect, useRef, useState } from 'react'
import type { Design } from '../types'
import type { Compiled } from '../lib/compile'
import { drawCloth } from '../lib/render'
import { createGlCloth, type GlCloth } from '../lib/glCloth'

type Patch = Partial<Design> | ((d: Design) => Partial<Design>)

interface Props {
  design: Design
  compiled: Compiled
  guides: boolean
  onChange: (patch: Patch, tag?: string) => void
}

const mod = (n: number, m: number) => ((n % m) + m) % m

/**
 * The loom: an endless piece of the cloth, centred on the design's pivot.
 * Drag to travel across it, scroll to change how big the threads are drawn.
 */
export default function LoomCanvas({ design, compiled, guides, onChange }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const clothRef = useRef<HTMLCanvasElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  /** GPU renderer; null means WebGL2 is unavailable and we paint on the CPU. */
  const glRef = useRef<GlCloth | null>(null)
  const uploaded = useRef<Compiled | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [pan, setPan] = useState({ i: 0, j: 0 })
  const drag = useRef<{ x: number; y: number; i: number; j: number } | null>(null)
  const frame = useRef(0)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ w: Math.max(1, Math.floor(width)), h: Math.max(1, Math.floor(height)) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const canvas = clothRef.current
    if (!canvas) return
    glRef.current = createGlCloth(canvas)
    uploaded.current = null
    return () => {
      glRef.current?.dispose()
      glRef.current = null
    }
  }, [])

  const paint = useCallback(() => {
    const cloth = clothRef.current
    const canvas = canvasRef.current
    if (!cloth || !canvas || size.w === 0 || size.h === 0) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = Math.round(size.w * dpr)
    const h = Math.round(size.h * dpr)
    for (const c of [cloth, canvas]) {
      if (c.width !== w || c.height !== h) {
        c.width = w
        c.height = h
      }
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, w, h)

    const gl = glRef.current
    if (!compiled.ok) {
      // The overlay is opaque here, so whatever the cloth canvas holds is hidden.
      ctx.fillStyle = '#171310'
      ctx.fillRect(0, 0, w, h)
      return
    }

    const cell = Math.max(1, Math.round(design.threadSize * dpr))
    const offsetI = Math.round(compiled.warpAxis) - Math.floor(w / (2 * cell)) + pan.i
    const offsetJ = Math.round(compiled.weftAxis) - Math.floor(h / (2 * cell)) + pan.j
    const look = { cell, offsetI, offsetJ, texture: design.texture, relief: design.relief }

    if (gl) {
      if (uploaded.current !== compiled) {
        gl.setSett(compiled.warp, compiled.weft, compiled.weave)
        uploaded.current = compiled
      }
      gl.draw(w, h, look)
    } else {
      cloth
        .getContext('2d')
        ?.putImageData(
          drawCloth(w, h, { warp: compiled.warp, weft: compiled.weft, weave: compiled.weave, ...look }),
          0,
          0,
        )
    }

    if (!guides) return

    const L = compiled.warp.length
    const M = compiled.weft.length
    ctx.save()
    ctx.lineWidth = Math.max(1, dpr)

    // Faint dashed lines where one full repeat butts against the next. A dark
    // shadow underneath keeps them readable over pale cloth as well as dark.
    ctx.shadowColor = 'rgba(0,0,0,0.55)'
    ctx.shadowBlur = 2 * dpr
    ctx.setLineDash([6 * dpr, 6 * dpr])
    ctx.strokeStyle = 'rgba(255,255,255,0.42)'
    const firstI = offsetI + mod(-offsetI, L)
    for (let g = firstI; (g - offsetI) * cell < w; g += L) {
      const x = Math.round((g - offsetI) * cell) + 0.5
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    const firstJ = offsetJ + mod(-offsetJ, M)
    for (let g = firstJ; (g - offsetJ) * cell < h; g += M) {
      const y = Math.round((g - offsetJ) * cell) + 0.5
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }

    // The pivot — the centre every repeat of the sett grows out from.
    if (design.mode === 'mirror') {
      ctx.setLineDash([])
      ctx.strokeStyle = 'rgba(255,206,110,0.9)'
      ctx.lineWidth = Math.max(1.5, dpr * 1.5)
      const ax = Math.round(compiled.warpAxis)
      const ay = Math.round(compiled.weftAxis)
      const arm = 16 * dpr
      // Every repetition of the pivot that falls inside the viewport.
      for (let gx = ax + Math.ceil((offsetI - ax) / L) * L; (gx - offsetI) * cell < w; gx += L) {
        const px = Math.round((gx - offsetI) * cell) + 0.5
        for (let gy = ay + Math.ceil((offsetJ - ay) / M) * M; (gy - offsetJ) * cell < h; gy += M) {
          const py = Math.round((gy - offsetJ) * cell) + 0.5
          ctx.beginPath()
          ctx.moveTo(px - arm, py)
          ctx.lineTo(px + arm, py)
          ctx.moveTo(px, py - arm)
          ctx.lineTo(px, py + arm)
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(px, py, 4.5 * dpr, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
    }
    ctx.restore()
  }, [compiled, design.threadSize, design.texture, design.relief, design.mode, guides, pan, size])

  useEffect(() => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(frame.current)
  }, [paint])

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    ;(e.target as HTMLCanvasElement).setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, i: pan.i, j: pan.j }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current
    if (!d) return
    const step = Math.max(1, design.threadSize)
    setPan({
      i: d.i - Math.round((e.clientX - d.x) / step),
      j: d.j - Math.round((e.clientY - d.y) / step),
    })
  }

  const endDrag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drag.current = null
    ;(e.target as HTMLCanvasElement).releasePointerCapture?.(e.pointerId)
  }

  const onWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const dir = e.deltaY > 0 ? -1 : 1
    onChange(
      (d) => ({ threadSize: Math.max(1, Math.min(14, d.threadSize + dir)) }),
      'zoom',
    )
  }

  const zoom = (dir: number) =>
    onChange((d) => ({ threadSize: Math.max(1, Math.min(14, d.threadSize + dir)) }), 'zoom')

  return (
    <div className="loom" ref={wrapRef}>
      <canvas ref={clothRef} className="loom-cloth" style={{ width: size.w, height: size.h }} />
      <canvas
        ref={canvasRef}
        className="loom-canvas"
        style={{ width: size.w, height: size.h }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onWheel={onWheel}
        onDoubleClick={() => setPan({ i: 0, j: 0 })}
      />

      <div className="loom-tools">
        <button onClick={() => zoom(-1)} title="Smaller threads">
          −
        </button>
        <span>{design.threadSize}px</span>
        <button onClick={() => zoom(1)} title="Bigger threads">
          +
        </button>
        <button
          className="recentre"
          onClick={() => setPan({ i: 0, j: 0 })}
          title="Back to the centre of the sett"
          disabled={pan.i === 0 && pan.j === 0}
        >
          Recentre
        </button>
      </div>

      {!compiled.ok && (
        <div className="loom-empty">
          <strong>Nothing on the loom yet</strong>
          <span>Write a formula like <code>2E 3F 12A</code> to start weaving.</span>
        </div>
      )}
    </div>
  )
}
