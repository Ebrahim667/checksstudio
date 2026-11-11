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
  | {
      type: 'error'
      message: string
      /** 'auth': sign in first. 'quota': today's free messages are used up (see resetAt). */
      code?: 'auth' | 'quota'
      /** ms since epoch when the daily allowance comes back. */
      resetAt?: number
    }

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

/** Free AI messages per signed-in user, per day. Enforced by the server and Convex (convex/aiUsage.ts). */
export const AI_DAILY_LIMIT = 10
/** The allowance refills this long after the first message of a window. */
export const AI_WINDOW_MS = 24 * 60 * 60 * 1000

/** One user's usage in the current window, as Convex stores it. */
export interface AiUsage {
  count: number
  windowStart: number
}

/** Messages left right now — a window that has expired counts as a fresh one. */
export function aiRemaining(usage: AiUsage | null | undefined, now = Date.now()): number {
  if (!usage || now - usage.windowStart >= AI_WINDOW_MS) return AI_DAILY_LIMIT
  return Math.max(0, AI_DAILY_LIMIT - usage.count)
}

export function aiResetAt(usage: AiUsage): number {
  return usage.windowStart + AI_WINDOW_MS
}

/** "5 h 12 min", "38 min", "less than a minute". */
export function formatWait(ms: number): string {
  const mins = Math.ceil(Math.max(0, ms) / 60_000)
  if (mins <= 1) return ms <= 0 ? 'a moment' : 'less than a minute'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`
}

export function quotaMessage(resetAt: number, now = Date.now()): string {
  return `You've used your ${AI_DAILY_LIMIT} free AI messages for today. They reset in ${formatWait(resetAt - now)}.`
}
