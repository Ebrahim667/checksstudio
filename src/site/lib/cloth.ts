import type { Design } from '../../types'
import { DESIGN_PRESETS, designFromPreset, type Preset } from '../../lib/presets'
import { getWeave } from '../../lib/weaves'

/**
 * Marketing-side helpers over the studio's own pattern library. Read-only:
 * the landing page shows real cloth from the real renderer, nothing faked.
 */

export function preset(name: string): Preset {
  return DESIGN_PRESETS.find((p) => p.name === name) ?? DESIGN_PRESETS[0]
}

export function presetDesign(name: string, overrides: Partial<Design> = {}): Design {
  return { ...designFromPreset(preset(name)), ...overrides }
}

export const weaveName = (id: string) => getWeave(id).name

export interface FormulaToken {
  count: number
  key: string
  hex: string
  colour: string
}

/** `4A 24B` → coloured tokens, for showing a formula as the designer types it. */
export function formulaTokens(design: Pick<Design, 'warpFormula' | 'palette'>): FormulaToken[] {
  const out: FormulaToken[] = []
  for (const m of design.warpFormula.matchAll(/(\d+)\s*([A-Za-z])/g)) {
    const key = m[2].toUpperCase()
    const sw = design.palette.find((s) => s.key === key)
    out.push({ count: Number(m[1]), key, hex: sw?.hex ?? '#888', colour: sw?.name ?? key })
  }
  return out
}
