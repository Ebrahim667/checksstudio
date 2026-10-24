import type { Design } from '../../src/types'
import type { AiDesign, AiScope } from '../../src/ai/contract'
import { buildSett, parseFormula } from '../../src/lib/formula'
import { MAX_SLOTS, MIN_SLOTS, SLOT_KEYS } from '../../src/lib/presets'
import { WEAVE_MAP } from '../../src/lib/weaves'
import type { ProposedDesign } from './schema'

/** Smallest and largest repeat (in threads) we accept from the model. */
const MIN_SETT = 4
const MAX_SETT = 1200

/**
 * Lays the model's proposal over the current design, honouring the scope the
 * user picked. Whatever is out of scope is taken from the current design, so
 * the model cannot change it even if it tries.
 */
export function mergeForScope(current: Design, proposed: ProposedDesign, scope: AiScope): AiDesign {
  const pattern = {
    warpFormula: proposed.warpFormula,
    weftFormula: proposed.weftFormula,
    linked: proposed.linked,
    mode: proposed.mode,
    weave: proposed.weave,
    threadSize: proposed.threadSize,
    texture: proposed.texture,
    relief: proposed.relief,
    epi: proposed.epi,
  }
  const kept = {
    warpFormula: current.warpFormula,
    weftFormula: current.weftFormula,
    linked: current.linked,
    mode: current.mode,
    weave: current.weave,
    threadSize: current.threadSize,
    texture: current.texture,
    relief: current.relief,
    epi: current.epi,
  }
  if (scope === 'colors') return { name: proposed.name, palette: proposed.palette, ...kept }
  if (scope === 'pattern') return { name: proposed.name, palette: current.palette, ...pattern }
  return { name: proposed.name, palette: proposed.palette, ...pattern }
}

export interface CheckResult {
  /** The design with harmless problems fixed (clamped numbers, tidy hex). */
  design: AiDesign
  /** Problems only the model can fix. Non-empty means "send it back". */
  issues: string[]
  /** Things we fixed ourselves; shown to the user as small print. */
  notes: string[]
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function tidyHex(raw: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw.trim())
  if (!m) return null
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  return '#' + h.toLowerCase()
}

/** Checks a design against the same rules the app uses to draw it. */
export function checkDesign(input: AiDesign): CheckResult {
  const issues: string[] = []
  const notes: string[] = []
  const design: AiDesign = { ...input, palette: input.palette.map((s) => ({ ...s })) }

  // Palette: slots must be A, B, C ... in order, with valid colours.
  if (design.palette.length < MIN_SLOTS || design.palette.length > MAX_SLOTS) {
    issues.push(
      `The palette has ${design.palette.length} slots; it needs ${MIN_SLOTS} to ${MAX_SLOTS} (unused slots are fine).`,
    )
  }
  design.palette.forEach((s, i) => {
    if (s.key !== SLOT_KEYS[i]) {
      issues.push(`Palette slot ${i + 1} is keyed "${s.key}" but must be "${SLOT_KEYS[i]}".`)
    }
    const hex = tidyHex(s.hex)
    if (!hex) issues.push(`Colour ${s.key} has an invalid hex value "${s.hex}"; use #rrggbb.`)
    else s.hex = hex
    if (!s.name.trim()) s.name = 'Colour ' + s.key
  })

  // Formulas: parse with the app's own parser against this palette.
  const keys = design.palette.map((s) => s.key)
  if (design.linked) design.weftFormula = design.warpFormula
  const sides: ['warp' | 'weft', string][] = design.linked
    ? [['warp', design.warpFormula]]
    : [['warp', design.warpFormula], ['weft', design.weftFormula]]

  for (const [side, formula] of sides) {
    const parsed = parseFormula(formula, keys)
    for (const e of parsed.errors) issues.push(`${side} formula: ${e}.`)
    if (parsed.runs.length === 0) {
      issues.push(`The ${side} formula is empty.`)
      continue
    }
    const width = buildSett(parsed.runs, design.mode).threads.length
    if (width < MIN_SETT || width > MAX_SETT) {
      issues.push(
        `The ${side} repeat is ${width} threads; keep it between ${MIN_SETT} and ${MAX_SETT}.`,
      )
    }
  }

  // Weave: the schema restricts it, but guard anyway in case of drift.
  if (!WEAVE_MAP[design.weave]) issues.push(`"${design.weave}" is not a known weave id.`)

  // Cloth numbers: clamp quietly, these are never worth a round trip.
  const fix = (field: 'threadSize' | 'texture' | 'relief' | 'epi', lo: number, hi: number, round: boolean) => {
    const raw = Number(design[field])
    const safe = Number.isFinite(raw) ? raw : lo
    const v = clamp(round ? Math.round(safe) : safe, lo, hi)
    if (v !== raw) notes.push(`${field} adjusted to ${round ? v : v.toFixed(2)}.`)
    design[field] = v
  }
  fix('threadSize', 1, 14, true)
  fix('texture', 0, 1, false)
  fix('relief', 0, 1, false)
  fix('epi', 16, 140, true)

  if (!design.name.trim()) design.name = 'Untitled cheak'
  return { design, issues, notes }
}
