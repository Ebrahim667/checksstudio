import { convexAuth } from '@convex-dev/auth/server'
import { Password } from '@convex-dev/auth/providers/Password'
import { ConvexError } from 'convex/values'

/** Keep in sync with src/auth/validation.ts. */
const PASSWORD_MIN = 8
const NAME_MAX = 60

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
      // Shapes the user document. `name` is only sent on sign-up.
      profile(params) {
        const email = String(params.email ?? '').trim().toLowerCase()
        const name = String(params.name ?? '').trim().slice(0, NAME_MAX)
        if (!email.includes('@')) throw new ConvexError('Invalid email')
        const profile: { email: string } & Record<string, string> = { email }
        if (name) profile.name = name
        return profile
      },
      validatePasswordRequirements(password) {
        if (password.length < PASSWORD_MIN) throw new ConvexError('Invalid password: too short')
      },
    }),
    // Add more later, e.g. Google / GitHub:
    //   import Google from '@auth/core/providers/google'  →  providers: [Password(...), Google]
  ],
})
