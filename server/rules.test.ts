import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULTS, FALLBACK_HEX } from '../src/lib/presets'
import { asDesign, LIMITS, tidyHex } from '../src/lib/rules'

test('tidyHex accepts short, long and bare codes and rejects the rest', () => {
  assert.equal(tidyHex('#ABC'), '#aabbcc')
  assert.equal(tidyHex('a4271f'), '#a4271f')
  assert.equal(tidyHex(' #A4271F '), '#a4271f')
  assert.equal(tidyHex('#12'), null)
  assert.equal(tidyHex('red'), null)
})

test('asDesign rejects things that are not designs', () => {
  for (const raw of [null, 42, 'text', {}, { warpFormula: '2A' }, { warpFormula: '2A', palette: [] }]) {
    assert.equal(asDesign(raw), null, JSON.stringify(raw))
  }
  assert.equal(asDesign({ warpFormula: '2A', palette: [{ key: 'A' }] }), null)
})

test('asDesign fills in defaults and pulls numbers back into range', () => {
  const d = asDesign({
    warpFormula: '4A 4B',
    palette: [
      { key: 'A', name: 'Ink', hex: '#000' },
      { key: 'B', name: 'Bone', hex: 'nonsense' },
    ],
    threadSize: 99,
    epi: -5,
  })
  assert.ok(d)
  assert.equal(d.weftFormula, '4A 4B')
  assert.equal(d.linked, true)
  assert.equal(d.mode, 'mirror')
  assert.equal(d.weave, DEFAULTS.weave)
  assert.equal(d.threadSize, LIMITS.threadSize.max)
  assert.equal(d.epi, LIMITS.epi.min)
  assert.equal(d.texture, DEFAULTS.texture)
  assert.deepEqual(
    d.palette.map((s) => s.hex),
    ['#000000', FALLBACK_HEX],
  )
})
