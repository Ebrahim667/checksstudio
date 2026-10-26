import type { Design, Swatch } from '../types'

export const SLOT_KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L']
export const MIN_SLOTS = 6
export const MAX_SLOTS = SLOT_KEYS.length

export function makeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

function pal(...entries: [string, string][]): Swatch[] {
  return entries.map(([name, hex], i) => ({ key: SLOT_KEYS[i], name, hex }))
}

export const PALETTE_PRESETS: { name: string; colors: Swatch[] }[] = [
  {
    name: 'Highland',
    colors: pal(
      ['Ink', '#12161d'],
      ['Bottle', '#1f4736'],
      ['Midnight', '#1d3557'],
      ['Madder', '#a4271f'],
      ['Bone', '#e8dfc8'],
      ['Gold', '#c9962c'],
    ),
  },
  {
    name: 'Donegal',
    colors: pal(
      ['Peat', '#3b332b'],
      ['Oat', '#cbbda2'],
      ['Moss', '#6d7550'],
      ['Rust', '#a45c33'],
      ['Slate', '#5c6672'],
      ['Cream', '#efe7d6'],
    ),
  },
  {
    name: 'Shirting',
    colors: pal(
      ['White', '#f7f5f0'],
      ['Sky', '#7ea8c9'],
      ['Navy', '#26374f'],
      ['Sage', '#8fa78c'],
      ['Clay', '#c07f63'],
      ['Charcoal', '#3a3a3c'],
    ),
  },
  {
    name: 'Madras',
    colors: pal(
      ['Saffron', '#e0a021'],
      ['Chilli', '#c1352b'],
      ['Indigo', '#2e4a7d'],
      ['Palm', '#3d7a52'],
      ['Ivory', '#f2ead7'],
      ['Plum', '#6b3355'],
    ),
  },
  {
    name: 'Monochrome',
    colors: pal(
      ['Black', '#141414'],
      ['Graphite', '#3d3d3d'],
      ['Steel', '#6f6f6f'],
      ['Ash', '#a3a3a3'],
      ['Chalk', '#d9d9d9'],
      ['White', '#f6f6f6'],
    ),
  },
  {
    name: 'Desert',
    colors: pal(
      ['Espresso', '#3a2a21'],
      ['Camel', '#b98c5a'],
      ['Sand', '#e2cfae'],
      ['Terracotta', '#b4553c'],
      ['Olive', '#7b7a4b'],
      ['Sky', '#8fb0bd'],
    ),
  },
  {
    name: 'Neon Pop',
    colors: pal(
      ['Jet', '#101014'],
      ['Electric', '#2f6bff'],
      ['Acid', '#c8f533'],
      ['Hot', '#ff2f7a'],
      ['Cyan', '#25d8e0'],
      ['Paper', '#f4f4f6'],
    ),
  },
]

/** Cloth settings a design starts with, and falls back to when a file or link leaves one out. */
export const DEFAULTS = {
  weave: 'twill22z',
  threadSize: 4,
  texture: 0.35,
  relief: 0.55,
  epi: 60,
}

/** Grey for a colour that is missing or unreadable. */
export const FALLBACK_HEX = '#888888'

const base = {
  linked: true,
  mode: 'mirror' as const,
  threadSize: DEFAULTS.threadSize,
  texture: DEFAULTS.texture,
  relief: DEFAULTS.relief,
  epi: DEFAULTS.epi,
}

export interface Preset extends Omit<Design, 'id' | 'updatedAt'> {
  note: string
}

export const DESIGN_PRESETS: Preset[] = [
  {
    ...base,
    name: 'Black Watch',
    note: 'The regimental classic. Deep green and navy with a fine black over-check.',
    warpFormula: '4A 24B 24A 24C 4A',
    weftFormula: '4A 24B 24A 24C 4A',
    palette: PALETTE_PRESETS[0].colors,
    weave: 'twill22z',
  },
  {
    ...base,
    name: 'Dress Red',
    note: 'A loud dress tartan: madder ground, bone guard lines, a gold tram line.',
    warpFormula: '2E 6D 2A 24D 4C 24D 2A 6E 2F',
    weftFormula: '2E 6D 2A 24D 4C 24D 2A 6E 2F',
    palette: PALETTE_PRESETS[0].colors,
    weave: 'twill22z',
  },
  {
    ...base,
    name: 'Houndstooth',
    note: 'Not a tartan at all — 4 dark, 4 light in both directions over a 2/2 twill. The weave draws the tooth.',
    warpFormula: '4A 4F',
    weftFormula: '4A 4F',
    mode: 'repeat',
    palette: PALETTE_PRESETS[4].colors,
    weave: 'twill22z',
    texture: 0.18,
  },
  {
    ...base,
    name: 'Gingham',
    note: 'Two colours, equal runs, plain weave. The overlap makes the third tone for free.',
    warpFormula: '10A 10F',
    weftFormula: '10A 10F',
    mode: 'repeat',
    palette: PALETTE_PRESETS[2].colors,
    weave: 'plain',
    texture: 0.2,
  },
  {
    ...base,
    name: 'Glen Check',
    note: 'Prince of Wales. Alternating 4×4 and 2×2 blocks make the woven glen box.',
    warpFormula: '8A 8F 8A 8F 4A 4F 4A 4F 4A 4F 4A 4F',
    weftFormula: '8A 8F 8A 8F 4A 4F 4A 4F 4A 4F 4A 4F',
    mode: 'repeat',
    palette: PALETTE_PRESETS[4].colors,
    weave: 'twill22z',
    texture: 0.25,
  },
  {
    ...base,
    name: 'Windowpane',
    note: 'A quiet ground with a single fine line ruling a big open square.',
    warpFormula: '2A 40B 2D 40B',
    weftFormula: '2A 40B 2D 40B',
    mode: 'repeat',
    palette: PALETTE_PRESETS[1].colors,
    weave: 'twill22z',
    threadSize: 3,
  },
  {
    ...base,
    name: 'Tattersall',
    note: 'Two different fine over-checks on a cream ground — the classic country shirt.',
    warpFormula: '2C 22A 2D 22A',
    weftFormula: '2C 22A 2D 22A',
    mode: 'repeat',
    palette: PALETTE_PRESETS[2].colors,
    weave: 'plain',
    threadSize: 3,
    texture: 0.22,
  },
  {
    ...base,
    name: 'Madras Summer',
    note: 'Uneven, hand-loom colour runs. Deliberately not symmetrical.',
    warpFormula: '12A 6B 3E 18C 4F 9D 3E 14B',
    weftFormula: '9C 4A 16D 3F 12B 6E 3A 15C',
    linked: false,
    mode: 'repeat',
    palette: PALETTE_PRESETS[3].colors,
    weave: 'plain',
    texture: 0.4,
  },
  {
    ...base,
    name: 'Donegal Tweed',
    note: 'Barleycorn ground, heathered yarn, a soft over-check in rust.',
    warpFormula: '2D 30A 2C 30B',
    weftFormula: '2D 30A 2C 30B',
    mode: 'repeat',
    palette: PALETTE_PRESETS[1].colors,
    weave: 'barleycorn',
    texture: 0.7,
    relief: 0.75,
    threadSize: 5,
  },
  {
    ...base,
    name: 'Herringbone Estate',
    note: 'A wide herringbone with a windowpane laid over the top.',
    warpFormula: '3E 44C 3A 44C',
    weftFormula: '3E 44C 3A 44C',
    mode: 'repeat',
    palette: PALETTE_PRESETS[5].colors,
    weave: 'herringbone',
    texture: 0.5,
    threadSize: 4,
  },
  {
    ...base,
    name: 'Buffalo',
    note: 'Big, blunt, two-colour blocks. Works because the runs are enormous.',
    warpFormula: '28D 28A',
    weftFormula: '28D 28A',
    mode: 'repeat',
    palette: PALETTE_PRESETS[0].colors,
    weave: 'twill22z',
    threadSize: 3,
    texture: 0.45,
  },
  {
    ...base,
    name: 'Neon Sett',
    note: 'A mirrored sett in colours no sheep ever grew.',
    warpFormula: '4A 12B 4C 20A 6D 4E 6D 20A 4C 12B 4F',
    weftFormula: '4A 12B 4C 20A 6D 4E 6D 20A 4C 12B 4F',
    palette: PALETTE_PRESETS[6].colors,
    weave: 'twill22z',
    texture: 0.15,
    relief: 0.45,
  },
]

export function designFromPreset(p: Preset): Design {
  const { note: _note, ...rest } = p
  return { ...rest, id: makeId(), updatedAt: Date.now() }
}

export function defaultDesign(): Design {
  return designFromPreset(DESIGN_PRESETS[1])
}
