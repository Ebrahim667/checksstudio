import type { Run, ColorKey, SettMode } from '../types'
import { LIMITS } from './rules'

export interface ParseResult {
  runs: Run[]
  errors: string[]
}

const TOKEN = /(\d+)\s*([A-Za-z])|([A-Za-z])\s*(\d+)|(\S+)/g

/**
 * Parses a thread formula.
 *
 *   "2E3F"      -> 2 threads of E, 3 threads of F
 *   "12A 4B 2C" -> spaces, commas, slashes and dashes are all just separators
 *   "A12 B4"    -> the letter-first spelling works too
 *
 * The sequence reads from the centre of the design outwards.
 */
export function parseFormula(src: string, available: ColorKey[]): ParseResult {
  const runs: Run[] = []
  const errors: string[] = []
  const clean = src.replace(/[,/|]+/g, ' ')
  const have = new Set(available.map((k) => k.toUpperCase()))

  TOKEN.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = TOKEN.exec(clean))) {
    const junk = m[5]
    if (junk !== undefined) {
      if (junk === '-' || junk === '.') continue
      errors.push(`Don't know what to do with "${junk}"`)
      continue
    }
    const rawCount = m[1] ?? m[4]
    const rawKey = (m[2] ?? m[3]).toUpperCase()
    const count = parseInt(rawCount, 10)

    if (!have.has(rawKey)) {
      errors.push(`Colour ${rawKey} isn't in your palette`)
      continue
    }
    if (!Number.isFinite(count) || count < LIMITS.runCount.min) {
      errors.push(`${rawCount}${rawKey} needs at least 1 thread`)
      continue
    }
    if (count > LIMITS.runCount.max) {
      errors.push(`${count}${rawKey} is too wide — keep runs to ${LIMITS.runCount.max} threads or fewer`)
      continue
    }
    runs.push({ count, key: rawKey })
  }

  return { runs, errors }
}

/** Merges neighbouring runs of the same colour. */
function normalise(runs: Run[]): Run[] {
  const out: Run[] = []
  for (const r of runs) {
    const last = out[out.length - 1]
    if (last && last.key === r.key) last.count += r.count
    else out.push({ ...r })
  }
  return out
}

export interface Sett {
  /** One seamless repeat of the pattern, one entry per thread. */
  threads: ColorKey[]
  /** Thread index inside `threads` that sits on the mirror axis (design centre). */
  axis: number
  /** Runs after mirroring — the full written thread count. */
  runs: Run[]
}

/**
 * Expands a formula into a seamless repeat.
 *
 * `mirror` builds a reflective sett: the sequence runs from the centre pivot out
 * to the edge pivot and then reflects, so the repeat is
 * `r0 r1 … rN r(N-1) … r1` — the two pivot blocks are never doubled, which is
 * what makes the tile join itself invisibly.
 *
 * `repeat` simply tiles the sequence as written (a running check).
 */
export function buildSett(runs: Run[], mode: SettMode): Sett {
  const src = normalise(runs.filter((r) => r.count > 0))
  if (src.length === 0) return { threads: [], axis: 0, runs: [] }

  let full: Run[]
  if (mode === 'mirror' && src.length > 1) {
    const middle = src.slice(1, -1).reverse().map((r) => ({ ...r }))
    full = [...src.map((r) => ({ ...r })), ...middle]
  } else {
    full = src.map((r) => ({ ...r }))
  }

  const threads: ColorKey[] = []
  for (const r of full) for (let i = 0; i < r.count; i++) threads.push(r.key)

  // In a reflective sett the axis falls through the middle of the first block.
  const axis = mode === 'mirror' ? src[0].count / 2 : 0
  return { threads, axis, runs: full }
}

/** Total threads in one repeat. */
export function settWidth(runs: Run[], mode: SettMode): number {
  return buildSett(runs, mode).threads.length
}
