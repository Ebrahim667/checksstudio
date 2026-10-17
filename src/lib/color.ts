import { hexToRgb, rgbToHex, type RGB } from './render'

export interface HSL {
  h: number
  s: number
  l: number
}

export function hexToHsl(hex: string): HSL {
  const [r0, g0, b0] = hexToRgb(hex).map((v) => v / 255) as RGB
  const max = Math.max(r0, g0, b0)
  const min = Math.min(r0, g0, b0)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === r0) h = ((g0 - b0) / d + (g0 < b0 ? 6 : 0)) / 6
  else if (max === g0) h = ((b0 - r0) / d + 2) / 6
  else h = ((r0 - g0) / d + 4) / 6
  return { h: h * 360, s, l }
}

export function hslToHex({ h, s, l }: HSL): string {
  const hh = ((h % 360) + 360) % 360 / 360
  if (s === 0) {
    const v = l * 255
    return rgbToHex([v, v, v])
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const channel = (t: number) => {
    let x = t
    if (x < 0) x += 1
    if (x > 1) x -= 1
    if (x < 1 / 6) return p + (q - p) * 6 * x
    if (x < 1 / 2) return q
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6
    return p
  }
  return rgbToHex([channel(hh + 1 / 3) * 255, channel(hh) * 255, channel(hh - 1 / 3) * 255])
}

export function shift(hex: string, dh: number, ds = 0, dl = 0): string {
  const c = hexToHsl(hex)
  return hslToHex({
    h: c.h + dh,
    s: Math.max(0, Math.min(1, c.s + ds)),
    l: Math.max(0, Math.min(1, c.l + dl)),
  })
}

const SCHEMES = [
  { name: 'Analogous', offsets: [0, 22, -22, 44, -44, 12] },
  { name: 'Split complement', offsets: [0, 150, 210, 30, 180, -30] },
  { name: 'Triad', offsets: [0, 120, 240, 60, 180, 300] },
  { name: 'Near-neutral', offsets: [0, 8, -8, 16, -16, 4] },
]

/**
 * Builds a palette that hangs together: one dark anchor, one light ground and
 * four hues taken from a colour scheme, each given its own weight so the check
 * has somewhere to breathe.
 */
export function harmony(seed = Math.random()): string[] {
  const rnd = (n: number) => (Math.sin(seed * 9973 + n * 131.7) * 0.5 + 0.5)
  const scheme = SCHEMES[Math.floor(rnd(1) * SCHEMES.length) % SCHEMES.length]
  const base = rnd(2) * 360
  const sat = 0.32 + rnd(3) * 0.42
  const out: string[] = []
  scheme.offsets.forEach((off, i) => {
    const lift = rnd(10 + i)
    if (i === 0) out.push(hslToHex({ h: base + off, s: sat * 0.55, l: 0.1 + lift * 0.06 }))
    else if (i === 4) out.push(hslToHex({ h: base + off, s: sat * 0.25, l: 0.84 + lift * 0.1 }))
    else out.push(hslToHex({ h: base + off, s: sat, l: 0.3 + lift * 0.34 }))
  })
  return out
}
