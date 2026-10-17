import type { Weave } from './weaves'

export type RGB = [number, number, number]

export function hexToRgb(hex: string): RGB {
  let h = hex.trim().replace('#', '')
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
  const n = parseInt(h, 16)
  if (!Number.isFinite(n)) return [128, 128, 128]
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex([r, g, b]: RGB): string {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${f(r)}${f(g)}${f(b)}`
}

/** Relative luminance, for deciding whether a label should be black or white. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex)
  const f = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

export function readableInk(hex: string): string {
  return luminance(hex) > 0.45 ? '#14100c' : '#f6f1e7'
}

const mod = (n: number, m: number) => ((n % m) + m) % m

/** Cheap deterministic 2D value noise in 0..1 — the yarn's melange and slub. */
function hash2(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) | 0
  n = (n ^ (n >> 13)) * 1274126177
  return ((n ^ (n >> 16)) >>> 0) / 4294967295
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
  // Pre-bake the interlacement into a flat lookup table: one boolean per
  // crossing inside the weave's repeat. Far cheaper than calling up() per pixel.
  const table = new Uint8Array(rep * rep)
  for (let j = 0; j < rep; j++)
    for (let i = 0; i < rep; i++) table[j * rep + i] = weave.up(i, j) ? 1 : 0

  // Per-column and per-row constants.
  const colIdx = new Int32Array(w)
  const colWeave = new Int32Array(w)
  const colU = new Float32Array(w)
  for (let x = 0; x < w; x++) {
    const t = Math.floor(x / cell)
    const gi = p.offsetI + t
    colIdx[x] = mod(gi, warp.length)
    colWeave[x] = mod(gi, rep)
    colU[x] = cell <= 1 ? 0.5 : (x - t * cell) / (cell - 1)
  }
  const rowIdx = new Int32Array(h)
  const rowWeave = new Int32Array(h)
  const rowV = new Float32Array(h)
  for (let y = 0; y < h; y++) {
    const t = Math.floor(y / cell)
    const gj = p.offsetJ + t
    rowIdx[y] = mod(gj, weft.length)
    rowWeave[y] = mod(gj, rep)
    rowV[y] = cell <= 1 ? 0.5 : (y - t * cell) / (cell - 1)
  }

  // Shading curves, sampled once per pixel offset inside a thread.
  const round = new Float32Array(cell > 1 ? w : 1)
  const pinch = new Float32Array(cell > 1 ? h : 1)
  const shadeAmt = relief * 0.5
  const pinchAmt = relief * 0.22
  // birghtness and rounded shape for the pixels of the same thread 
  for (let x = 0; x < round.length; x++) {
    const d = colU[x] * 2 - 1
    round[x] = 1 - shadeAmt * d * d + shadeAmt * 0.35 * Math.max(0, 1 - Math.abs(d + 0.35) * 3)
  }
  // the thread of the y direction 
  for (let y = 0; y < pinch.length; y++) {
    const d = rowV[y] * 2 - 1
    pinch[y] = 1 - pinchAmt * Math.pow(Math.abs(d), 4)
  }

  // Slub: a slow thickness/shade variation along each individual thread.
  const warpSlub = new Float32Array(warp.length)
  for (let i = 0; i < warp.length; i++) warpSlub[i] = (hash2(i, 7717) - 0.5) * texture * 0.22
  const weftSlub = new Float32Array(weft.length)
  for (let j = 0; j < weft.length; j++) weftSlub[j] = (hash2(9973, j) - 0.5) * texture * 0.22

  const noiseAmt = texture * 46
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
        // Warp runs vertically: round it across x, pinch it along y.
        shade = (cell > 1 ? round[x] * pinch[y] : 1) * (1 + warpSlub[wi])
      } else {
        r = weftCol[0]; g = weftCol[1]; b = weftCol[2]
        // Weft runs horizontally: swap the axes, and sit it very slightly back.
        const d = rowV[y] * 2 - 1
        const dx = colU[x] * 2 - 1
        shade =
          (cell > 1
            ? (1 - shadeAmt * d * d + shadeAmt * 0.35 * Math.max(0, 1 - Math.abs(d + 0.35) * 3)) *
              (1 - pinchAmt * Math.pow(Math.abs(dx), 4))
            : 1) *
          (1 + vSlubWeft) *
          0.985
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
export const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b

/**
 * Size of the smallest tile that repeats perfectly — the colour sett has to
 * line up with the weave's interlacement, so we take the common multiple.
 */
export function seamlessTileSize(settLen: number, weaveRepeat: number, cap = 4096): number {
  if (settLen <= 0) return 0
  const n = lcm(settLen, Math.max(1, weaveRepeat))
  return n > cap ? settLen : n
}
