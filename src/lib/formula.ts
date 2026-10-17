import type { Run, ColorKey, SettMode } from '../types'

export interface ParseResult {
  runs: Run[]
  errors: string[]
  /** Character ranges of tokens, so the editor can highlight what it understood. */
  tokens: { start: number; end: number; run: Run | null }[]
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
  const tokens: ParseResult['tokens'] = []
  const clean = src.replace(/[,/|]+/g, ' ')
  const have = new Set(available.map((k) => k.toUpperCase()))

  TOKEN.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = TOKEN.exec(clean))) {
    const start = m.index
    const end = start + m[0].length
    const junk = m[5]
    if (junk !== undefined) {
      if (junk === '-' || junk === '.') continue
      errors.push(`Don't know what to do with "${junk}"`)
      tokens.push({ start, end, run: null })
      continue
    }
    const rawCount = m[1] ?? m[4]
    const rawKey = (m[2] ?? m[3]).toUpperCase()
    const count = parseInt(rawCount, 10)

    if (!have.has(rawKey)) {
      errors.push(`Colour ${rawKey} isn't in your palette`)
      tokens.push({ start, end, run: null })
      continue
    }
    if (!Number.isFinite(count) || count < 1) {
      errors.push(`${rawCount}${rawKey} needs at least 1 thread`)
      tokens.push({ start, end, run: null })
      continue
    }
    if (count > 400) {
      errors.push(`${count}${rawKey} is too wide — keep runs under 400 threads`)
      tokens.push({ start, end, run: null })
      continue
    }
    const run = { count, key: rawKey }
    runs.push(run)
    tokens.push({ start, end, run })
  }

  return { runs, errors, tokens }
}

/** Renders runs back to canonical text: `2E 3F 8A`. */
export function formatRuns(runs: Run[]): string {
  return runs.map((r) => `${r.count}${r.key}`).join(' ')
}

/** Merges neighbouring runs of the same colour. */
export function normalise(runs: Run[]): Run[] {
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
  /** Runs after mirroring — handy for the ruler strip. */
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
