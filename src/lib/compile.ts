import type { Design, Run } from '../types'
import { buildSett, parseFormula } from './formula'
import { hexToRgb, type RGB } from './render'
import { FALLBACK_HEX } from './presets'
import { getWeave, type Weave } from './weaves'

export interface Compiled {
  warp: RGB[]
  weft: RGB[]
  warpKeys: string[]
  weftKeys: string[]
  warpRuns: Run[]
  weftRuns: Run[]
  warpAxis: number
  weftAxis: number
  weave: Weave
  /** Problems in each formula, and all of them together without repeats. */
  warpErrors: string[]
  weftErrors: string[]
  errors: string[]
  ok: boolean
}

/** Formula text + palette + weave -> everything the canvas needs. */
export function compile(design: Design): Compiled {
  const keys = design.palette.map((s) => s.key)
  const lookup = new Map(design.palette.map((s) => [s.key, hexToRgb(s.hex)]))
  const grey = hexToRgb(FALLBACK_HEX)
  const toRgb = (k: string) => lookup.get(k) ?? grey

  const warpParse = parseFormula(design.warpFormula, keys)
  const weftParse = design.linked
    ? warpParse
    : parseFormula(design.weftFormula, keys)

  const warpSett = buildSett(warpParse.runs, design.mode)
  const weftSett = buildSett(weftParse.runs, design.mode)

  const errors = [...warpParse.errors]
  if (!design.linked) for (const e of weftParse.errors) if (!errors.includes(e)) errors.push(e)

  return {
    warp: warpSett.threads.map(toRgb),
    weft: weftSett.threads.map(toRgb),
    warpKeys: warpSett.threads,
    weftKeys: weftSett.threads,
    warpRuns: warpSett.runs,
    weftRuns: weftSett.runs,
    warpAxis: warpSett.axis,
    weftAxis: weftSett.axis,
    weave: getWeave(design.weave),
    warpErrors: warpParse.errors,
    weftErrors: weftParse.errors,
    errors,
    ok: warpSett.threads.length > 0 && weftSett.threads.length > 0,
  }
}
