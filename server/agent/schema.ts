import { z } from 'zod'
import { MAX_SLOTS, MIN_SLOTS, SLOT_KEYS } from '../../src/lib/presets'
import { LIMITS } from '../../src/lib/rules'
import { WEAVES } from '../../src/lib/weaves'

/**
 * The shape the model must answer in. It is sent as a JSON schema through
 * Gemini structured output, so the reply always parses. Ranges live in the
 * descriptions rather than as min/max constraints; `validate.ts` enforces them.
 */

const weaveIds = WEAVES.map((w) => w.id) as [string, ...string[]]
const slotKeys = SLOT_KEYS as [string, ...string[]]

const SwatchSchema = z.object({
  key: z.enum(slotKeys).describe('Slot letter. Slots run A, B, C ... in order with no gaps.'),
  name: z.string().describe('A short, evocative yarn name, e.g. "Charcoal", "Sky", "Tobacco".'),
  hex: z.string().describe('Colour as #rrggbb.'),
})

const DesignSchema = z.object({
  name: z.string().describe('A short name for the cloth, e.g. "Biella Flannel Glen".'),
  palette: z
    .array(SwatchSchema)
    .describe(`${MIN_SLOTS} to ${MAX_SLOTS} colour slots, keys A, B, C ... in order. Unused slots are allowed.`),
  warpFormula: z.string().describe('Warp thread formula, centre to outer edge, e.g. "4A 24B 2C 24B".'),
  weftFormula: z.string().describe('Weft thread formula. Must equal warpFormula when linked is true.'),
  linked: z.boolean().describe('true = square check, the weft repeats the warp sequence.'),
  mode: z.enum(['mirror', 'repeat']),
  weave: z.enum(weaveIds),
  threadSize: z
    .number()
    .describe(`Integer ${LIMITS.threadSize.min}-${LIMITS.threadSize.max}. On-screen pixels per thread.`),
  texture: z.number().describe('0-1. Yarn melange/slub: 0.1 fine worsted, 0.35 flannel, 0.7 tweed.'),
  relief: z.number().describe('0-1. Thread roundness shading. 0.4-0.6 is typical.'),
  epi: z
    .number()
    .describe(`Integer ${LIMITS.epi.min}-${LIMITS.epi.max}. Ends per inch: 30 tweed, 60 tartan, 90+ fine suiting.`),
})

export const ProposalSchema = z.object({
  kind: z
    .enum(['design', 'answer'])
    .describe('"design" when you change the cloth, "answer" when the user only asked a question.'),
  reply: z
    .string()
    .describe('One to three sentences to the user: what you made and why, or the answer.'),
  design: DesignSchema.nullable().describe('The complete design when kind is "design", otherwise null.'),
})

export type Proposal = z.infer<typeof ProposalSchema>
export type ProposedDesign = z.infer<typeof DesignSchema>
