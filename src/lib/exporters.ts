import type { Design } from '../types'
import { compile, type Compiled } from './compile'
import { centredOffset, drawCloth, seamlessTileSize } from './render'
import { clamp } from './rules'

function canvasOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  return [c, ctx]
}

/** Weaves the design onto the whole canvas, starting at thread (offsetI, offsetJ). */
function paint(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, c: Compiled, design: Design, cell: number, offsetI: number, offsetJ: number) {
  ctx.putImageData(
    drawCloth(canvas.width, canvas.height, {
      warp: c.warp,
      weft: c.weft,
      weave: c.weave,
      cell,
      offsetI,
      offsetJ,
      texture: design.texture,
      relief: design.relief,
    }),
    0,
    0,
  )
}

/**
 * One perfect repeat of the design — the file you hand to a mill, or drop into
 * Photoshop / Illustrator as a pattern fill. Colour sett and weave repeat are
 * reconciled so the tile butts against itself with no seam.
 */
export function renderTile(design: Design, cell = design.threadSize): HTMLCanvasElement {
  const c = compile(design)
  const rep = c.weave.repeat
  const tw = seamlessTileSize(c.warp.length, rep)
  const th = seamlessTileSize(c.weft.length, rep)
  const [canvas, ctx] = canvasOf(Math.max(1, tw * cell), Math.max(1, th * cell))
  if (c.ok) paint(canvas, ctx, c, design, cell, 0, 0)
  return canvas
}

/** A square swatch centred on the design's mirror axis. */
export function renderSwatch(design: Design, size = 512, cell = design.threadSize): HTMLCanvasElement {
  const c = compile(design)
  const [canvas, ctx] = canvasOf(size, size)
  if (c.ok) paint(canvas, ctx, c, design, cell, centredOffset(c.warpAxis, size, cell), centredOffset(c.weftAxis, size, cell))
  return canvas
}

export function thumbnail(design: Design, size = 132): string {
  try {
    return renderSwatch(design, size, clamp(design.threadSize, 1, 3)).toDataURL('image/png')
  } catch {
    return ''
  }
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function slug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'checksstudio'
  )
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  canvas.toBlob((blob) => blob && saveBlob(blob, filename), 'image/png')
}

export function downloadJson(design: Design) {
  saveBlob(
    new Blob([JSON.stringify(design, null, 2)], { type: 'application/json' }),
    `${slug(design.name)}.checks.json`,
  )
}

/** A printable thread count, the way a sett is written down on paper. */
function threadCountText(design: Design): string {
  const c = compile(design)
  const line = (runs: typeof c.warpRuns) => runs.map((r) => `${r.key}${r.count}`).join(' ')
  const names = design.palette.map((s) => `  ${s.key} = ${s.name} (${s.hex})`).join('\n')
  return [
    design.name,
    '='.repeat(design.name.length),
    '',
    `Sett       ${design.mode === 'mirror' ? 'reflective (mirrored at the pivot)' : 'repeating (asymmetric)'}`,
    `Ground     ${c.weave.name}`,
    `Warp       ${design.warpFormula}`,
    `Weft       ${design.linked ? '(as warp)' : design.weftFormula}`,
    `Repeat     ${c.warp.length} ends × ${c.weft.length} picks`,
    `Density    ${design.epi} ends per inch`,
    '',
    'Palette',
    names,
    '',
    'Full thread count',
    `  warp: ${line(c.warpRuns)}`,
    `  weft: ${line(c.weftRuns)}`,
    '',
  ].join('\n')
}

export function downloadThreadCount(design: Design) {
  saveBlob(new Blob([threadCountText(design)], { type: 'text/plain' }), `${slug(design.name)}-threadcount.txt`)
}
