import type { Design } from './types'
import type { AiDesign } from './ai/contract'

/**
 * Things that happen in the studio that the site may want to know about
 * (for analytics). The studio reports them; it doesn't care who listens.
 */
export type StudioActivity =
  | { type: 'export'; format: 'repeat_png' | 'swatch_png' | 'thread_count' | 'json'; design: Design }
  | { type: 'share'; design: Design }
  | { type: 'open'; source: 'preset' | 'gallery' | 'import'; design: Design }
  | { type: 'ai_sent'; prompt: string; scope: string; turn: number }
  | { type: 'ai_applied'; design: AiDesign }
  | { type: 'ai_limit' }
  | { type: 'ai_locked' }
  | { type: 'ai_error'; message: string }

export type ReportActivity = (activity: StudioActivity) => void
