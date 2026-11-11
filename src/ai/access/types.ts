import type { ReactNode } from 'react'
import type { AiUsage } from '../contract'

/** Who may use the assistant right now, and how much they have left. Supplied by the site. */
export interface AiAccess {
  signedIn: boolean
  /** Today's usage; undefined while it loads. */
  usage: AiUsage | null | undefined
  /** Sent with each request — the server refuses requests without it. */
  getToken: () => string | null
  /** What guests see instead of the assistant (a sign-up prompt). */
  lockedView?: ReactNode
}
