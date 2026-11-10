import { getAuthUserId } from '@convex-dev/auth/server'
import { query } from './_generated/server'

/** The signed-in user's profile, or null. Read by src/auth/backends/ConvexAuthProvider.tsx. */
export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return null
    const user = await ctx.db.get(userId)
    if (!user) return null
    return { _id: user._id, _creationTime: user._creationTime, email: user.email, name: user.name }
  },
})
