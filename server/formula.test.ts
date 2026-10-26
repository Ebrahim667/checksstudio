import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSett, parseFormula, settWidth } from '../src/lib/formula'

const KEYS = ['A', 'B', 'C', 'D', 'E', 'F']

test('reads runs in every spelling the help sheet promises', () => {
  for (const src of ['2E 3F 12A', '2E3F12A', 'E2 F3 A12', '2E, 3F / 12A']) {
    const { runs, errors } = parseFormula(src, KEYS)
    assert.deepEqual(errors, [], src)
    assert.deepEqual(runs, [
      { count: 2, key: 'E' },
      { count: 3, key: 'F' },
      { count: 12, key: 'A' },
    ])
  }
})

test('reports letters missing from the palette and runs that are too wide', () => {
  const { runs, errors } = parseFormula('4A 2Z 401B', KEYS)
  assert.deepEqual(runs, [{ count: 4, key: 'A' }])
  assert.equal(errors.length, 2)
  assert.match(errors[0], /Colour Z isn't in your palette/)
  assert.match(errors[1], /401B is too wide/)
})

test('a mirrored sett reflects without doubling its pivots', () => {
  const runs = parseFormula('2A 4B 6C', KEYS).runs
  const sett = buildSett(runs, 'mirror')
  // 2A 4B 6C 4B: the pivots 2A and 6C appear once per repeat.
  assert.equal(sett.threads.length, 2 + 4 + 6 + 4)
  assert.equal(sett.axis, 1)
  assert.equal(settWidth(runs, 'repeat'), 12)
})

test('neighbouring runs of one colour merge', () => {
  const sett = buildSett(parseFormula('2A 3A 4B', KEYS).runs, 'repeat')
  assert.deepEqual(sett.runs, [
    { count: 5, key: 'A' },
    { count: 4, key: 'B' },
  ])
})
