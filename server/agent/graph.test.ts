import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { BaseMessage } from '@langchain/core/messages'
import type { AiEvent, AiRequest } from '../../src/ai/contract'
import { DESIGN_PRESETS, designFromPreset } from '../../src/lib/presets'
import { buildDesignGraph, runDesignAgent, type Designer } from './graph'
import type { Proposal, ProposedDesign } from './schema'

/** A designer that replays scripted proposals and records what it was sent. */
function scripted(...answers: Proposal[]): Designer & { calls: BaseMessage[][] } {
  const calls: BaseMessage[][] = []
  return {
    calls,
    async invoke(messages) {
      calls.push(messages)
      const next = answers[Math.min(calls.length - 1, answers.length - 1)]
      return structuredClone(next)
    },
  }
}

const current = designFromPreset(DESIGN_PRESETS[1]) // Dress Red
const { note: _note, ...glen } = DESIGN_PRESETS[4] // Glen Check
const good: ProposedDesign = { ...glen, name: 'Biella Glen' }
const broken: ProposedDesign = { ...good, warpFormula: '8A 8Z 4A', weftFormula: '8A 8Z 4A' }

const request = (over: Partial<AiRequest> = {}): AiRequest => ({
  prompt: 'An Italian glen check',
  design: current,
  scope: 'all',
  history: [],
  ...over,
})

async function collect(designer: Designer, req = request()): Promise<AiEvent[]> {
  const events: AiEvent[] = []
  const graph = buildDesignGraph(designer)
  for await (const e of runDesignAgent(req, new AbortController().signal, graph)) events.push(e)
  return events
}

const last = (events: AiEvent[]) => events[events.length - 1]

test('a valid design goes straight through', async () => {
  const designer = scripted({ kind: 'design', reply: 'A glen.', design: good })
  const events = await collect(designer)
  assert.equal(designer.calls.length, 1)
  const result = last(events)
  assert.equal(result.type, 'result')
  assert.equal(result.type === 'result' && result.design?.warpFormula, good.warpFormula)
})

test('a broken formula is sent back with the exact problem, then fixed', async () => {
  const designer = scripted(
    { kind: 'design', reply: 'First try.', design: broken },
    { kind: 'design', reply: 'Fixed.', design: good },
  )
  const events = await collect(designer)
  assert.equal(designer.calls.length, 2)

  const repair = events.find((e) => e.type === 'step' && e.step === 'repairing')
  assert.ok(repair && repair.type === 'step' && repair.issues?.some((i) => i.includes('Colour Z')))

  const feedback = designer.calls[1].at(-1)!.content as string
  assert.match(feedback, /Colour Z isn't in your palette/)

  const result = last(events)
  assert.equal(result.type === 'result' && result.reply, 'Fixed.')
})

test('gives up with an error after three bad attempts', async () => {
  const designer = scripted({ kind: 'design', reply: 'Nope.', design: broken })
  const events = await collect(designer)
  assert.equal(designer.calls.length, 3)
  assert.equal(last(events).type, 'error')
})

test('a question gets an answer and leaves the design alone', async () => {
  const designer = scripted({ kind: 'answer', reply: 'A 2/2 twill.', design: null })
  const result = last(await collect(designer))
  assert.equal(result.type, 'result')
  assert.equal(result.type === 'result' && result.design, null)
})

test('"colours only" keeps the formula and weave on screen', async () => {
  const designer = scripted({ kind: 'design', reply: 'Recoloured.', design: good })
  const result = last(await collect(designer, request({ scope: 'colors' })))
  assert.ok(result.type === 'result' && result.design)
  assert.equal(result.design.warpFormula, current.warpFormula)
  assert.equal(result.design.weave, current.weave)
  assert.deepEqual(result.design.palette, good.palette)
})

test('"pattern only" keeps the palette on screen', async () => {
  const designer = scripted({ kind: 'design', reply: 'Re-patterned.', design: good })
  const result = last(await collect(designer, request({ scope: 'pattern' })))
  assert.ok(result.type === 'result' && result.design)
  assert.deepEqual(result.design.palette, current.palette)
  assert.equal(result.design.warpFormula, good.warpFormula)
})

test('trimmed history never opens with an assistant turn', async () => {
  const designer = scripted({ kind: 'design', reply: 'ok', design: good })
  const history = [
    { role: 'assistant' as const, text: 'left over from a trimmed exchange' },
    { role: 'user' as const, text: 'earlier' },
    { role: 'assistant' as const, text: 'earlier reply' },
  ]
  await collect(designer, request({ history }))
  const sent = designer.calls[0]
  assert.equal(sent.length, 4) // system, user, assistant, this turn
  assert.equal(sent[1].content, 'earlier')
})

test('the current design and scope reach the model', async () => {
  const designer = scripted({ kind: 'design', reply: 'ok', design: good })
  await collect(designer, request({ history: [{ role: 'user', text: 'earlier' }] }))
  const sent = designer.calls[0]
  assert.equal(sent.length, 3) // system, one history turn, this turn
  const turn = sent[2].content as string
  assert.ok(turn.includes(current.warpFormula))
  assert.ok(turn.includes('An Italian glen check'))
})
