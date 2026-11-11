import { getAuthUserId } from '@convex-dev/auth/server'
import { ConvexError, v } from 'convex/values'
import { mutation, query, type QueryCtx } from './_generated/server'
// The studio's own validator: whatever reaches the database is a design the app can render.
import { asDesign } from '../src/lib/rules'

// Keeps "My designs" well inside Convex's per-query limits: 200 × 40 KB ≈ 8 MB at most.
const MAX_DESIGNS = 200
const MAX_THUMB = 40_000 // characters of data URL (the app sends ~10 KB JPEGs)
const MAX_ID = 64

async function requireUser(ctx: QueryCtx) {
  const userId = await getAuthUserId(ctx)
  if (userId === null) throw new ConvexError('Sign in to save designs.')
  return userId
}

/** The signed-in user's designs, newest first. Guests get an empty list. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    const rows = await ctx.db
      .query('designs')
      .withIndex('by_owner', (q) => q.eq('ownerId', userId))
      .order('desc')
      .take(MAX_DESIGNS)
    return rows.map((r) => ({ ...r.data, id: r.designId, name: r.name, updatedAt: r.updatedAt, thumb: r.thumb }))
  },
})

/** Saves a design: updates it if this user saved it before, otherwise adds it. */
export const save = mutation({
  args: { design: v.any(), thumb: v.optional(v.string()) },
  handler: async (ctx, { design, thumb }) => {
    const userId = await requireUser(ctx)
    const clean = asDesign(design)
    if (!clean || !clean.id || clean.id.length > MAX_ID) throw new ConvexError('That is not a valid design.')
    const name = clean.name.trim().slice(0, 120) || 'Untitled design'
    const now = Date.now()
    const row = {
      name,
      data: { ...clean, name },
      thumb: thumb && thumb.length <= MAX_THUMB && thumb.startsWith('data:image/') ? thumb : undefined,
      updatedAt: now,
    }

    const existing = await ctx.db
      .query('designs')
      .withIndex('by_owner_design', (q) => q.eq('ownerId', userId).eq('designId', clean.id))
      .unique()
    if (existing) {
      await ctx.db.patch(existing._id, row)
      return
    }

    const count = (await ctx.db.query('designs').withIndex('by_owner', (q) => q.eq('ownerId', userId)).take(MAX_DESIGNS)).length
    if (count >= MAX_DESIGNS) throw new ConvexError(`You can keep up to ${MAX_DESIGNS} designs. Delete some to save more.`)
    await ctx.db.insert('designs', { ownerId: userId, designId: clean.id, ...row })
  },
})

export const remove = mutation({
  args: { designId: v.string() },
  handler: async (ctx, { designId }) => {
    const userId = await requireUser(ctx)
    const existing = await ctx.db
      .query('designs')
      .withIndex('by_owner_design', (q) => q.eq('ownerId', userId).eq('designId', designId))
      .unique()
    if (existing) await ctx.db.delete(existing._id)
  },
})
