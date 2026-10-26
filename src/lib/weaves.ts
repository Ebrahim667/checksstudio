/**
 * Ground weaves.
 *
 * A weave is an interlacement rule: given a warp thread index `i` (a vertical
 * end) and a weft thread index `j` (a horizontal pick), it answers "is the warp
 * on top here?". When the warp is up you see the warp colour, otherwise the
 * weft colour. Everything the canvas draws comes out of this one question.
 */
import { DEFAULTS } from './presets'
import { mod } from './rules'

export interface Weave {
  id: string
  name: string
  group: 'Plain' | 'Twill' | 'Fancy' | 'Satin'
  hint: string
  /** Repeat size in threads — used for the physical size read-out. */
  repeat: number
  up: (i: number, j: number) => boolean
}

/** Standard continuous twill: `up` ends over `down` ends, moving one step per pick. */
function twill(up: number, down: number, s = false) {
  const n = up + down
  return (i: number, j: number) => mod(s ? i + j : i - j, n) < up
}

/** Reverses the twill direction every `width` ends to make a zigzag. */
function zigzag(width: number) {
  return (i: number) => {
    const seg = Math.floor(i / width)
    const local = mod(i, width)
    return seg * width + (seg % 2 === 0 ? local : width - 1 - local)
  }
}

/** A 2/2 twill that flips direction every `width` ends: the tweed arrow. */
function herringbone(width: number) {
  const z = zigzag(width)
  return (i: number, j: number) => mod(z(i) - j, 4) < 2
}

/** Zigzags in both directions at once, so the twill closes into diamonds. */
function diamond(width: number) {
  const z = zigzag(width)
  return (i: number, j: number) => mod(z(i) - z(j), 4) < 2
}

/** Reads a hand-written drawdown. '#' = warp up, '.' = weft up. Row = pick. */
function grid(rows: string[]) {
  const h = rows.length
  const w = rows[0].length
  const cells = rows.map((r) => [...r].map((c) => c === '#'))
  return (i: number, j: number) => cells[mod(j, h)][mod(i, w)]
}

export const WEAVES: Weave[] = [
  {
    id: 'plain',
    name: 'Plain / Taffeta',
    group: 'Plain',
    hint: 'One up, one down. The tightest, flattest ground — colours read as a fine pepper mix.',
    repeat: 2,
    up: (i, j) => mod(i + j, 2) === 0,
  },
  {
    id: 'basket2',
    name: 'Basket 2×2',
    group: 'Plain',
    hint: 'Plain weave doubled up. Softer, chunkier, slightly loose — good for shirting checks.',
    repeat: 4,
    up: (i, j) => mod(Math.floor(i / 2) + Math.floor(j / 2), 2) === 0,
  },
  {
    id: 'basket3',
    name: 'Basket 3×3',
    group: 'Plain',
    hint: 'A big hopsack. Very open and textural; keep your colour runs generous.',
    repeat: 6,
    up: (i, j) => mod(Math.floor(i / 3) + Math.floor(j / 3), 2) === 0,
  },
  {
    id: 'oxford',
    name: 'Oxford 2×1',
    group: 'Plain',
    hint: 'Half basket — two ends working as one against a single pick. Classic shirting.',
    repeat: 4,
    up: (i, j) => mod(Math.floor(i / 2) + j, 2) === 0,
  },
  {
    id: 'twill22z',
    name: 'Twill 2/2 Z',
    group: 'Twill',
    hint: 'The tartan standard. Balanced diagonal running bottom-left to top-right.',
    repeat: 4,
    up: twill(2, 2),
  },
  {
    id: 'twill22s',
    name: 'Twill 2/2 S',
    group: 'Twill',
    hint: 'The same cloth with the diagonal leaning the other way.',
    repeat: 4,
    up: twill(2, 2, true),
  },
  {
    id: 'twill31',
    name: 'Twill 3/1',
    group: 'Twill',
    hint: 'Warp-faced: the vertical colours dominate and the diagonal is bold.',
    repeat: 4,
    up: twill(3, 1),
  },
  {
    id: 'twill13',
    name: 'Twill 1/3',
    group: 'Twill',
    hint: 'Weft-faced: the horizontal colours take over. Mirror of 3/1.',
    repeat: 4,
    up: twill(1, 3),
  },
  {
    id: 'twill21',
    name: 'Twill 2/1',
    group: 'Twill',
    hint: 'A fine three-end twill — denim territory. Tight, steep diagonal.',
    repeat: 3,
    up: twill(2, 1),
  },
  {
    id: 'twill33',
    name: 'Twill 3/3',
    group: 'Twill',
    hint: 'Heavy balanced twill with long floats. Reads as a soft, blanketing check.',
    repeat: 6,
    up: twill(3, 3),
  },
  {
    id: 'herringbone',
    name: 'Herringbone',
    group: 'Fancy',
    hint: '2/2 twill that flips direction every few ends — the classic tweed arrow.',
    repeat: 16,
    up: herringbone(8),
  },
  {
    id: 'herringboneWide',
    name: 'Herringbone wide',
    group: 'Fancy',
    hint: 'A lazier zigzag over 16 ends. Shows off long colour runs.',
    repeat: 32,
    up: herringbone(16),
  },
  {
    id: 'gooseeye',
    name: 'Goose-eye',
    group: 'Fancy',
    hint: 'Zigzag in both directions at once — a diamond twill full of small lozenges.',
    repeat: 16,
    up: diamond(8),
  },
  {
    id: 'birdseye',
    name: 'Birdseye',
    group: 'Fancy',
    hint: 'A tiny diamond on four ends. Reads almost solid from a distance, alive up close.',
    repeat: 8,
    up: diamond(4),
  },
  {
    id: 'crow',
    name: 'Broken twill (crow)',
    group: 'Fancy',
    hint: 'A twill whose diagonal is deliberately broken. Quiet, sandy tweed ground.',
    repeat: 8,
    up: (i, j) => {
      const step = Math.floor(i / 4) % 2 === 0 ? i : i + 2
      return mod(step - j, 4) < 2
    },
  },
  {
    id: 'barleycorn',
    name: 'Barleycorn',
    group: 'Fancy',
    hint: 'Scattered floats like grains of barley — the grittiest of the tweed grounds.',
    repeat: 8,
    up: grid([
      '#..#.##.',
      '.##..#.#',
      '#.#.#..#',
      '..##.##.',
      '#..#.##.',
      '.#.##..#',
      '##..#.#.',
      '.##..##.',
    ]),
  },
  {
    id: 'panama',
    name: 'Panama',
    group: 'Fancy',
    hint: 'Basket with an offset — an airy, summer-jacket ground.',
    repeat: 8,
    up: (i, j) => mod(Math.floor(i / 2) + Math.floor(j / 2) + Math.floor(i / 4), 2) === 0,
  },
  {
    id: 'satin5',
    name: 'Satin 5-end',
    group: 'Satin',
    hint: 'Long warp floats, no visible diagonal. Smooth and lustrous; the warp colours win.',
    repeat: 5,
    up: (i, j) => mod(i - 2 * j, 5) !== 0,
  },
  {
    id: 'sateen5',
    name: 'Sateen 5-end',
    group: 'Satin',
    hint: 'The reverse: long weft floats, so the horizontal colours carry the cloth.',
    repeat: 5,
    up: (i, j) => mod(i - 2 * j, 5) === 0,
  },
  {
    id: 'satin8',
    name: 'Satin 8-end',
    group: 'Satin',
    hint: 'Even longer floats over eight ends. Liquid surface, softened check edges.',
    repeat: 8,
    up: (i, j) => mod(i - 3 * j, 8) !== 0,
  },
]

export const WEAVE_MAP: Record<string, Weave> = Object.fromEntries(
  WEAVES.map((w) => [w.id, w]),
)

export function getWeave(id: string): Weave {
  return WEAVE_MAP[id] ?? WEAVE_MAP[DEFAULTS.weave]
}

/**
 * The weave's interlacement over one repeat, as a flat rep × rep table:
 * `on` where the warp is up, 0 where the weft is. Both renderers draw from it.
 */
export function weaveTable(weave: Weave, on = 1): Uint8Array {
  const rep = Math.max(1, weave.repeat)
  const table = new Uint8Array(rep * rep)
  for (let j = 0; j < rep; j++) for (let i = 0; i < rep; i++) table[j * rep + i] = weave.up(i, j) ? on : 0
  return table
}

export const WEAVE_GROUPS = ['Plain', 'Twill', 'Fancy', 'Satin'] as const
