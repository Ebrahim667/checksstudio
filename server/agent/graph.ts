import { ChatAnthropic } from '@langchain/anthropic'
import { AIMessage, HumanMessage, SystemMessage, type BaseMessage } from '@langchain/core/messages'
import type { RunnableConfig } from '@langchain/core/runnables'
import { Annotation, END, START, StateGraph } from '@langchain/langgraph'
import type { AiDesign, AiEvent, AiRequest } from '../../src/ai/contract'
import { AI_HISTORY_LIMIT } from '../../src/ai/contract'
import { SYSTEM_PROMPT } from './knowledge'
import { ProposalSchema, type Proposal } from './schema'
import { checkDesign, mergeForScope } from './validate'

/**
 * The design agent.
 *
 *   START → compose ──→ check ──→ END
 *               ↑           │
 *               └─ repair ──┘   (while the design breaks the app's rules)
 *
 * `compose` asks the model for a complete design as structured output.
 * `check` runs it through the app's own formula parser and palette rules.
 * Anything the model got wrong goes back to it with the exact errors, up to
 * MAX_ATTEMPTS times, so what reaches the browser always renders.
 */

export const MODEL = process.env.LLM_MODEL ?? 'claude-opus-5-5'
const EFFORT = (process.env.LLM_EFFORT ?? 'medium') as 'low' | 'medium' | 'high' | 'xhigh' | 'max'
const MAX_ATTEMPTS = 3

const State = Annotation.Root({
  request: Annotation<AiRequest>(),
  proposal: Annotation<Proposal | null>({ reducer: (_, b) => b, default: () => null }),
  design: Annotation<AiDesign | null>({ reducer: (_, b) => b, default: () => null }),
  issues: Annotation<string[]>({ reducer: (_, b) => b, default: () => [] }),
  notes: Annotation<string[]>({ reducer: (_, b) => b, default: () => [] }),
  attempts: Annotation<number>({ reducer: (_, b) => b, default: () => 0 }),
})

type GraphState = typeof State.State

/** Anything that turns messages into a Proposal: the real model, or a fake in tests. */
export interface Designer {
  invoke(messages: BaseMessage[], config?: RunnableConfig): Promise<Proposal>
}

function anthropicDesigner(): Designer {
  const llm = new ChatAnthropic({
    model: MODEL,
    maxTokens: 16000,
    outputConfig: { effort: EFFORT },
  })
  // Native structured outputs (output_config.format). The default
  // "functionCalling" method forces a tool call, which current models reject.
  return llm.withStructuredOutput(ProposalSchema, { method: 'jsonSchema', name: 'cheak_design' })
}

// The system prompt never changes between requests, so cache it.
const system = new SystemMessage({
  content: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
})

const SCOPE_TEXT: Record<AiRequest['scope'], string> = {
  all: 'You may change everything: palette, formulas, mode, weave and cloth settings.',
  colors: 'Change ONLY the palette colours and names. The formulas and weave stay exactly as they are.',
  pattern: 'Keep the palette EXACTLY as it is. Change only formulas, mode, linked, weave and cloth settings.',
}

function describeCurrent(req: AiRequest): string {
  const { id: _id, updatedAt: _at, ...design } = req.design
  return JSON.stringify(design, null, 2)
}

function buildMessages(state: GraphState): BaseMessage[] {
  const req = state.request
  const history = req.history
    .slice(-AI_HISTORY_LIMIT)
    .map((t) => (t.role === 'user' ? new HumanMessage(t.text) : new AIMessage(t.text)))

  const messages: BaseMessage[] = [
    system,
    ...history,
    new HumanMessage(
      `Current design on screen:\n${describeCurrent(req)}\n\n` +
        `Scope: ${SCOPE_TEXT[req.scope]}\n\n` +
        `Request: ${req.prompt}`,
    ),
  ]

  // On a repair pass, show the model its own answer and what was wrong with it.
  if (state.proposal && state.issues.length) {
    messages.push(
      new AIMessage(JSON.stringify(state.proposal)),
      new HumanMessage(
        `That design does not work in the app:\n` +
          state.issues.map((i) => `- ${i}`).join('\n') +
          `\n\nFix every problem and return the complete corrected design.`,
      ),
    )
  }
  return messages
}

function check(state: GraphState): Partial<GraphState> {
  const p = state.proposal
  if (!p || p.kind === 'answer' || !p.design) return { design: null, issues: [], notes: [] }
  const merged = mergeForScope(state.request.design, p.design, state.request.scope)
  const { design, issues, notes } = checkDesign(merged)
  return { design, issues, notes }
}

function afterCheck(state: GraphState): 'compose' | typeof END {
  return state.issues.length > 0 && state.attempts < MAX_ATTEMPTS ? 'compose' : END
}

export function buildDesignGraph(designer: Designer) {
  // The run config carries the abort signal, so Stop cancels the API call too.
  const compose = async (state: GraphState, config?: RunnableConfig): Promise<Partial<GraphState>> => {
    const proposal = await designer.invoke(buildMessages(state), config)
    return { proposal, attempts: state.attempts + 1 }
  }

  return new StateGraph(State)
    .addNode('compose', compose)
    .addNode('check', check)
    .addEdge(START, 'compose')
    .addEdge('compose', 'check')
    .addConditionalEdges('check', afterCheck, ['compose', END])
    .compile()
}

type DesignGraph = ReturnType<typeof buildDesignGraph>

// Built on first use: ChatAnthropic throws without an API key, and the server
// should still start (and say so) when the key is missing.
let defaultGraph: DesignGraph | null = null

/** Runs the graph and turns its progress into events for the browser. */
export async function* runDesignAgent(
  request: AiRequest,
  signal: AbortSignal,
  graph: DesignGraph = (defaultGraph ??= buildDesignGraph(anthropicDesigner())),
): AsyncGenerator<AiEvent> {
  yield { type: 'step', step: 'designing', attempt: 1 }

  let final: GraphState | null = null
  const stream = await graph.stream({ request }, { streamMode: ['updates', 'values'], signal })

  for await (const [mode, chunk] of stream) {
    if (mode === 'values') {
      final = chunk as GraphState
      continue
    }
    const update = chunk as Record<string, Partial<GraphState>>
    if (update.compose) {
      yield { type: 'step', step: 'checking', attempt: update.compose.attempts ?? 1 }
    }
    if (update.check?.issues?.length && final && final.attempts < MAX_ATTEMPTS) {
      yield { type: 'step', step: 'repairing', attempt: final.attempts + 1, issues: update.check.issues }
    }
  }

  if (!final?.proposal) throw new Error('The assistant returned nothing.')
  if (final.issues.length) {
    yield {
      type: 'error',
      message:
        `The assistant couldn't produce a valid design after ${MAX_ATTEMPTS} tries: ` +
        final.issues.slice(0, 2).join(' '),
    }
    return
  }
  yield { type: 'result', reply: final.proposal.reply, design: final.design, notes: final.notes }
}
