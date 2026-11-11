import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'
import { authTables } from '@convex-dev/auth/server'

/**
 * Database schema. `authTables` adds users, sessions, accounts, etc.
 * Add new tables beside `designs` as the product grows.
 */
export default defineSchema({
  ...authTables,

  /** A signed-in user's saved designs ("My designs" in the studio). */
  designs: defineTable({
    ownerId: v.id('users'),
    /** The design's own id from the app, so saving again updates the same row. */
    designId: v.string(),
    name: v.string(),
    /** The full Design object, checked by the app's own rules before it is stored. */
    data: v.any(),
    /** Small PNG data URL for the gallery card. */
    thumb: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index('by_owner', ['ownerId', 'updatedAt'])
    .index('by_owner_design', ['ownerId', 'designId']),

  /** AI assistant allowance: messages used in the user's current 24-hour window. */
  aiUsage: defineTable({
    userId: v.id('users'),
    windowStart: v.number(),
    count: v.number(),
  }).index('by_user', ['userId']),
})
