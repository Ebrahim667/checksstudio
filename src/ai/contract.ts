import type { Design } from '../types'

/**
 * The wire contract between the browser and the AI server. Both sides import
 * this file, so a change here is checked by the compiler on both ends.
 */

/** Which parts of the design the assistant is allowed to rewrite. */
export type AiScope = 'all' | 'colors' | 'pattern'

export interface AiTurn {
  role: 'user' | 'assistant'
  text: string
}

export interface AiRequest {
  prompt: string
  /** The design as it is on screen right now, including any manual edits. */
  design: Design
  scope: AiScope
  /** Earlier turns of this conversation, oldest first. */
  history: AiTurn[]
}

/** Everything the assistant can write. Identity fields (id, updatedAt) stay with the app. */
export type AiDesign = Pick<
  Design,
  | 'name'
  | 'palette'
  | 'warpFormula'
  | 'weftFormula'
  | 'linked'
  | 'mode'
  | 'weave'
  | 'threadSize'
  | 'texture'
  | 'relief'
  | 'epi'
>

export type AiStep = 'designing' | 'checking' | 'repairing'

/** One server-sent event on the `/api/design` stream. */
export type AiEvent =
  | { type: 'step'; step: AiStep; attempt: number; issues?: string[] }
  | { type: 'result'; reply: string; design: AiDesign | null; notes: string[] }
  | { type: 'error'; message: string }

export interface AiHealth {
  ok: boolean
  /** false when the server has no API key. */
  configured: boolean
  model: string
}

/** The .env variable that holds the Gemini API key. Named once, used by both sides. */
export const AI_KEY_NAME = 'GEMINI_API_KEY'

export const AI_PROMPT_LIMIT = 2000
export const AI_HISTORY_LIMIT = 10
