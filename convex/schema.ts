import { defineSchema } from 'convex/server'
import { authTables } from '@convex-dev/auth/server'

/**
 * Database schema. `authTables` adds users, sessions, accounts, etc.
 *
 * Add your own tables beside it as the product grows, e.g. cloud-saved designs:
 *
 *   designs: defineTable({
 *     ownerId: v.id('users'),
 *     name: v.string(),
 *     data: v.string(),          // JSON of the Design
 *     thumb: v.optional(v.string()),
 *     updatedAt: v.number(),
 *   }).index('by_owner', ['ownerId', 'updatedAt']),
 *
 * (import { defineTable } from 'convex/server' and { v } from 'convex/values')
 */
export default defineSchema({
  ...authTables,
})
