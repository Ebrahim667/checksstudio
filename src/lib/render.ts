import { weaveTable, type Weave } from './weaves'
import { FALLBACK_HEX } from './presets'
import { clamp, mod, tidyHex } from './rules'

export type RGB = [number, number, number]

export function hexToRgb(hex: string): RGB {
  const n = parseInt((tidyHex(hex) ?? FALLBACK_HEX).slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex([r, g, b]: RGB): string {
  const f = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')
  return `#${f(r)}${f(g)}${f(b)}`
}

/** Relative luminance, for deciding whether a label should be black or white. */
function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex)
  const f = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

export function readableInk(hex: string): string {
  return luminance(hex) > 0.45 ? '#141416' : '#f7f7f5'
}

/**
 * How a thread is shaded. Shared with the GPU shader in glCloth.ts, so the
 * two renderers always draw the same cloth.
 */
export const SHADING = {
  /** Darkening towards a thread's edges, times relief. */
  round: 0.5,
  /** Highlight just off the thread's centre line, as a share of `round`. */
  highlight: 0.35,
  highlightOffset: 0.35,
  highlightWidth: 3,
  /** Pinch where a thread dips under its neighbour, times relief. */
  pinch: 0.22,
  /** Slow shade variation along each thread, times texture. */
  slub: 0.22,
  /** Per-pixel melange noise in 0..255 colour units, times texture. */
  noise: 46,
  /** The weft sits very slightly behind the warp. */
  weftDepth: 0.985,
  /** Seeds that give warp and weft threads different slub. */
  warpSeed: 7717,
  weftSeed: 9973,
}

/** Cheap deterministic 2D value noise in 0..1 — the yarn's melange and slub. */
function hash2(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) | 0
  n = (n ^ (n >> 13)) * 1274126177
  return ((n ^ (n >> 16)) >>> 0) / 4294967295
}

/**
 * The first thread index to draw so that `axis` lands in the middle of a
 * view `pixels` wide. Keeps the pivot centred on the loom and in swatches.
 */
export function centredOffset(axis: number, pixels: number, cell: number): number {
  return Math.round(axis) - Math.floor(pixels / (2 * cell))
}

export interface ClothParams {
  /** One seamless repeat of warp colours, as RGB triples. */
  warp: RGB[]
  weft: RGB[]
  weave: Weave
  /** Pixels per thread. */
  cell: number
  /** Global thread index shown at the left edge / top edge. */
  offsetI: number
  offsetJ: number
  /** 0..1 melange noise. */
  texture: number
  /** 0..1 thread roundness shading. */
  relief: number
}

/**
 * For each pixel along one axis: which thread of the sett it shows, where
 * that thread sits in the weave repeat, and how far across the thread (0..1)
 * the pixel is. Columns and rows are built the same way.
 */
function axisLookup(pixels: number, offset: number, cell: number, settLength: number, rep: number) {
  const thread = new Int32Array(pixels)
  const weaveAt = new Int32Array(pixels)
  const across = new Float32Array(pixels)
  for (let p = 0; p < pixels; p++) {
    const t = Math.floor(p / cell)
    const g = offset + t
    thread[p] = mod(g, settLength)
    weaveAt[p] = mod(g, rep)
    across[p] = cell <= 1 ? 0.5 : (p - t * cell) / (cell - 1)
  }
  return { thread, weaveAt, across }
}

/**
 * Paints woven cloth into an ImageData.
 *
 * Every pixel asks the weave whether the warp is on top at that thread
 * crossing, takes the colour of whichever thread wins, then applies:
 *   - a rounded cross-section shade across the winning thread's width,
 *   - a slight pinch where the crossing thread passes under it,
 *   - per-thread and per-pixel noise for the melange of a spun yarn.
 */
export function drawCloth(w: number, h: number, p: ClothParams): ImageData {
  const img = new ImageData(Math.max(1, w), Math.max(1, h))
  const data = img.data
  const { warp, weft, weave, cell, texture, relief } = p
  if (warp.length === 0 || weft.length === 0) return img

  const rep = Math.max(1, weave.repeat)
  // The interlacement as a lookup table: far cheaper than calling up() per pixel.
  const table = weaveTable(weave)
  const { thread: colIdx, weaveAt: colWeave, across: colU } = axisLookup(w, p.offsetI, cell, warp.length, rep)
  const { thread: rowIdx, weaveAt: rowWeave, across: rowV } = axisLookup(h, p.offsetJ, cell, weft.length, rep)

  // Shading curves. A thread is rounded across its width and pinched along its
  // length where it dips under the crossing thread. Warp runs vertically and
  // weft horizontally, so each curve is sampled once per column and per row.
  const shadeAmt = relief * SHADING.round
  const pinchAmt = relief * SHADING.pinch
  const roundShade = (d: number) =>
    1 -
    shadeAmt * d * d +
    shadeAmt * SHADING.highlight * Math.max(0, 1 - Math.abs(d + SHADING.highlightOffset) * SHADING.highlightWidth)
  const pinchShade = (d: number) => 1 - pinchAmt * Math.pow(Math.abs(d), 4)
  const warpRound = new Float32Array(w)
  const weftPinch = new Float32Array(w)
  for (let x = 0; x < w; x++) {
    const d = colU[x] * 2 - 1
    warpRound[x] = roundShade(d)
    weftPinch[x] = pinchShade(d)
  }
  const warpPinch = new Float32Array(h)
  const weftRound = new Float32Array(h)
  for (let y = 0; y < h; y++) {
    const d = rowV[y] * 2 - 1
    warpPinch[y] = pinchShade(d)
    weftRound[y] = roundShade(d)
  }
  const shaped = cell > 1

  // Slub: a slow thickness/shade variation along each individual thread.
  const warpSlub = new Float32Array(warp.length)
  for (let i = 0; i < warp.length; i++) warpSlub[i] = (hash2(i, SHADING.warpSeed) - 0.5) * texture * SHADING.slub
  const weftSlub = new Float32Array(weft.length)
  for (let j = 0; j < weft.length; j++) weftSlub[j] = (hash2(SHADING.weftSeed, j) - 0.5) * texture * SHADING.slub

  const noiseAmt = texture * SHADING.noise
  let o = 0
  for (let y = 0; y < h; y++) {
    const rw = rowWeave[y] * rep
    const wefti = rowIdx[y]
    const weftCol = weft[wefti]
    const vSlubWeft = weftSlub[wefti]
    for (let x = 0; x < w; x++) {
      const warpUp = table[rw + colWeave[x]] === 1
      let r: number, g: number, b: number, shade: number
      if (warpUp) {
        const wi = colIdx[x]
        const c = warp[wi]
        r = c[0]; g = c[1]; b = c[2]
        shade = (shaped ? warpRound[x] * warpPinch[y] : 1) * (1 + warpSlub[wi])
      } else {
        r = weftCol[0]; g = weftCol[1]; b = weftCol[2]
        shade = (shaped ? weftRound[y] * weftPinch[x] : 1) * (1 + vSlubWeft) * SHADING.weftDepth
      }
      const n = noiseAmt > 0 ? (hash2(x + 1, y + 1) - 0.5) * noiseAmt : 0
      data[o] = r * shade + n
      data[o + 1] = g * shade + n
      data[o + 2] = b * shade + n
      data[o + 3] = 255
      o += 4
    }
  }
  return img
}

/** Greatest common divisor / least common multiple, for seamless tile sizing. */
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b

/**
 * Size of the smallest tile that repeats perfectly — the colour sett has to
 * line up with the weave's interlacement, so we take the common multiple.
 */
export function seamlessTileSize(settLen: number, weaveRepeat: number, cap = 4096): number {
  if (settLen <= 0) return 0
  const n = lcm(settLen, Math.max(1, weaveRepeat))
  return n > cap ? settLen : n
}
