import { useAuth } from '../auth/AuthContext'
import { authBackend } from '../config/env'
import { useConvexLibrary } from './useConvexLibrary'
import { useLocalLibrary } from './useLocalLibrary'

// Fixed for the life of the page, so the same hook runs on every render.
const useBackendLibrary = authBackend === 'convex' ? useConvexLibrary : useLocalLibrary

/** The current user's design library — empty and read-only for guests. */
export function useDesignLibrary() {
  const { status } = useAuth()
  return useBackendLibrary(status === 'signed-in')
}
