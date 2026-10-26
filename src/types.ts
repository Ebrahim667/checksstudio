/** Colour slots are addressed by a single letter: A, B, C ... L */
export type ColorKey = string

export interface Swatch {
  key: ColorKey
  name: string
  hex: string
}

/** One run of the formula: `2E` -> 2 threads of colour E. */
export interface Run {
  count: number
  key: ColorKey
}

export type SettMode = 'mirror' | 'repeat'

export interface Design {
  id: string
  name: string
  /** Warp formula, written centre -> outer edge. e.g. "2E3F 8A 2B" */
  warpFormula: string
  /** Weft formula. Ignored when `linked` is true (weft copies warp). */
  weftFormula: string
  /** true = a true square check: weft repeats the warp sequence. */
  linked: boolean
  mode: SettMode
  palette: Swatch[]
  weave: string
  /** Pixels per thread in the preview. */
  threadSize: number
  /** 0..1 melange / slub noise in the yarn. */
  texture: number
  /** 0..1 roundness shading on each thread. */
  relief: number
  /** Ends (warp threads) per inch — used for the physical size read-out. */
  epi: number
  updatedAt: number
}

/** A change to the design: the fields to set, or a function of the current design. */
export type DesignPatch = Partial<Design> | ((d: Design) => Partial<Design>)

/**
 * Applies a change as one undo step. Changes sharing a `tag` within a moment
 * (dragging a slider, typing) merge into a single step.
 */
export type DesignChange = (patch: DesignPatch, tag?: string) => void

export type Theme = 'light' | 'dark'
