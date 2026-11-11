import { useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useAuth } from '../../auth/AuthContext'
import { authBackend } from '../../config/env'
import type { AiUsage } from '../contract'
import type { AiAccess } from './types'

function useConvexUsage(signedIn: boolean): AiUsage | null | undefined {
  return useQuery(api.aiUsage.mine, signedIn ? {} : 'skip') ?? (signedIn ? undefined : null)
}
const useLocalUsage = (): AiUsage | null => null

// Fixed for the life of the page, so the same hooks run on every render.
const useUsage = authBackend === 'convex' ? useConvexUsage : useLocalUsage

/** The current user's access to the AI assistant. Updates live as messages are used. */
export function useAiAccess(): Omit<AiAccess, 'lockedView'> {
  const { status, getToken } = useAuth()
  const signedIn = status === 'signed-in'
  const usage = useUsage(signedIn)
  return { signedIn, usage, getToken }
}
