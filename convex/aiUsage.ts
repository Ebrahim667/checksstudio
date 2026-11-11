import { getAuthUserId } from '@convex-dev/auth/server'
import { mutation, query } from './_generated/server'
import { AI_DAILY_LIMIT, AI_WINDOW_MS } from '../src/ai/contract'

/**
 * The AI assistant's daily allowance. Each signed-in user gets AI_DAILY_LIMIT
 * messages per 24-hour window, starting from their first message in it.
 */

/** This user's usage (null for guests). The studio works out "messages left" from it. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return null
    const row = await ctx.db
      .query('aiUsage')
      .withIndex('by_user', (q) => q.eq('userId', userId))
      .unique()
    return row ? { count: row.count, windowStart: row.windowStart } : { count: 0, windowStart: 0 }
  },
})

/**
 * Spends one message. Called by the AI server — with the user's own sign-in
 * token — before every request reaches the model, so it cannot be skipped.
 * Calling it directly only ever uses up the caller's own allowance.
 */
export const consume = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return { ok: false as const, reason: 'signed-out' as const }

    const now = Date.now()
    const row = await ctx.db
      .query('aiUsage')
      .withIndex('by_user', (q) => q.eq('userId', userId))
      .unique()

    if (!row) {
      await ctx.db.insert('aiUsage', { userId, windowStart: now, count: 1 })
      return { ok: true as const, remaining: AI_DAILY_LIMIT - 1, resetAt: now + AI_WINDOW_MS }
    }
    if (now - row.windowStart >= AI_WINDOW_MS) {
      await ctx.db.patch(row._id, { windowStart: now, count: 1 })
      return { ok: true as const, remaining: AI_DAILY_LIMIT - 1, resetAt: now + AI_WINDOW_MS }
    }
    const resetAt = row.windowStart + AI_WINDOW_MS
    if (row.count >= AI_DAILY_LIMIT) return { ok: false as const, reason: 'quota' as const, resetAt }
    await ctx.db.patch(row._id, { count: row.count + 1 })
    return { ok: true as const, remaining: AI_DAILY_LIMIT - row.count - 1, resetAt }
  },
})
