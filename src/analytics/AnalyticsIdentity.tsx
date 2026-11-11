import { useEffect, useRef } from 'react'
import { useAuth } from '../auth/AuthContext'
import { identify, initAnalytics, resetIdentity, track } from '.'

/** Starts analytics and keeps PostHog's idea of "who is this" in step with sign-in. */
export default function AnalyticsIdentity() {
  const { status, user } = useAuth()
  const wasSignedIn = useRef(false)

  useEffect(() => initAnalytics(), [])

  useEffect(() => {
    if (status === 'signed-in' && user) {
      identify(user)
      wasSignedIn.current = true
    } else if (status === 'signed-out' && wasSignedIn.current) {
      track('signed_out')
      resetIdentity()
      wasSignedIn.current = false
    }
  }, [status, user])

  return null
}
