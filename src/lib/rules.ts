import type { Design, Swatch } from '../types'
import { DEFAULTS, FALLBACK_HEX, makeId } from './presets'

/**
 * The rules a design has to follow. The app, the share links, file import and
 * the AI server all read them from here, so a limit only ever changes in one place.
 */

export interface Range {
  min: number
  max: number
}

export const LIMITS = {
  /** On-screen pixels per thread. */
  threadSize: { min: 1, max: 14 },
  /** 0..1 yarn melange / slub. */
  texture: { min: 0, max: 1 },
  /** 0..1 thread roundness shading. */
  relief: { min: 0, max: 1 },
  /** Ends per inch on the loom. */
  epi: { min: 16, max: 140 },
  /** Threads in one run of a formula, e.g. the 12 in "12A". */
  runCount: { min: 1, max: 400 },
} satisfies Record<string, Range>

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Remainder that never goes negative: mod(-1, 4) is 3. Thread indices wrap with it. */
export const mod = (n: number, m: number) => ((n % m) + m) % m

export const clampTo = (v: number, { min, max }: Range) => clamp(v, min, max)

/** "#ABC", "abc" or "#aabbcc" become "#aabbcc"; anything else is null. */
export function tidyHex(raw: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw.trim())
  if (!m) return null
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  return '#' + h.toLowerCase()
}

const isSwatch = (s: unknown): s is Swatch =>
  !!s &&
  typeof (s as Swatch).key === 'string' &&
  typeof (s as Swatch).hex === 'string' &&
  typeof (s as Swatch).name === 'string'

const numberOr = (v: unknown, fallback: number, range: Range) =>
  clampTo(typeof v === 'number' && Number.isFinite(v) ? v : fallback, range)

/**
 * Turns anything (an imported file, a saved session, a request body) into a
 * design the app can draw, or null when it is not a design at all. Missing
 * settings get defaults and out-of-range numbers are pulled back into range.
 */
export function asDesign(raw: unknown): Design | null {
  if (!raw || typeof raw !== 'object') return null
  const d = raw as Record<string, unknown>
  if (typeof d.warpFormula !== 'string' || !Array.isArray(d.palette)) return null
  if (d.palette.length === 0 || !d.palette.every(isSwatch)) return null

  const palette = (d.palette as Swatch[]).map((s) => ({ ...s, hex: tidyHex(s.hex) ?? FALLBACK_HEX }))
  return {
    id: typeof d.id === 'string' && d.id ? d.id : makeId(),
    name: typeof d.name === 'string' && d.name.trim() ? d.name : 'Untitled',
    warpFormula: d.warpFormula,
    weftFormula: typeof d.weftFormula === 'string' ? d.weftFormula : d.warpFormula,
    linked: typeof d.linked === 'boolean' ? d.linked : true,
    mode: d.mode === 'repeat' ? 'repeat' : 'mirror',
    palette,
    weave: typeof d.weave === 'string' && d.weave ? d.weave : DEFAULTS.weave,
    threadSize: Math.round(numberOr(d.threadSize, DEFAULTS.threadSize, LIMITS.threadSize)),
    texture: numberOr(d.texture, DEFAULTS.texture, LIMITS.texture),
    relief: numberOr(d.relief, DEFAULTS.relief, LIMITS.relief),
    epi: Math.round(numberOr(d.epi, DEFAULTS.epi, LIMITS.epi)),
    updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : Date.now(),
  }
}
