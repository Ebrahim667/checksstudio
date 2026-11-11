import type { PostHog } from 'posthog-js'
import { POSTHOG } from '../config/analytics'

/**
 * The app's one door to product analytics. Pages and components call
 * `track()` / `identify()` and never import PostHog directly, so the tool can
 * be swapped without touching them. Everything here is fire-and-forget: if
 * analytics is off, blocked by the browser, or fails to load, the app doesn't care.
 */

/** Every event the app sends, with its properties — one list, checked by the compiler. */
export interface AnalyticsEvents {
  signed_up: Record<string, never>
  signed_in: Record<string, never>
  signed_out: Record<string, never>
  design_saved: DesignProps & { automatic?: boolean }
  design_deleted: Record<string, never>
  design_duplicated: DesignProps
  design_opened: DesignProps & { source: 'preset' | 'gallery' | 'import' }
  design_exported: DesignProps & { format: 'repeat_png' | 'swatch_png' | 'thread_count' | 'json' }
  share_link_copied: DesignProps
  save_blocked_guest: Record<string, never>
  ai_message_sent: { prompt: string; scope: string; conversation_turn: number }
  ai_design_applied: DesignProps
  ai_limit_reached: Record<string, never>
  ai_locked_guest: Record<string, never>
  ai_error: { message: string }
}

/** What a design looks like, in analytics: enough to see what people make. */
export interface DesignProps {
  design_name: string
  warp_formula: string
  weft_formula?: string
  weave: string
  colors: string[]
  mode: string
}

let loading: Promise<PostHog | null> | null = null

function load(): Promise<PostHog | null> {
  if (!POSTHOG.enabled || !POSTHOG.key) return Promise.resolve(null)
  loading ??= import('posthog-js')
    .then(({ default: posthog }) => {
      posthog.init(POSTHOG.key, {
        api_host: POSTHOG.host,
        // Single-page app: count a page view on every route change.
        capture_pageview: 'history_change',
        capture_pageleave: true,
        // Anonymous visitors are still counted; a person profile is made once they sign in.
        person_profiles: 'identified_only',
        session_recording: {
          // Show what people type in the studio (formulas, names) but never passwords or emails.
          maskAllInputs: false,
          maskInputOptions: { password: true, email: true },
        },
      })
      return posthog
    })
    .catch(() => null)
  return loading
}

/** Starts analytics. Called once when the app boots. */
export function initAnalytics() {
  void load()
}

export function track<E extends keyof AnalyticsEvents>(event: E, ...props: AnalyticsEvents[E] extends Record<string, never> ? [] : [AnalyticsEvents[E]]) {
  void load().then((ph) => ph?.capture(event, props[0]))
}

/** Ties this browser's activity to an account, so PostHog shows the person by name. */
export function identify(user: { id: string; email: string; name: string }) {
  void load().then((ph) => {
    if (ph && ph.get_distinct_id() !== user.id) ph.identify(user.id, { email: user.email, name: user.name })
  })
}

/** On sign-out: the next activity on this browser belongs to an anonymous visitor again. */
export function resetIdentity() {
  void load().then((ph) => ph?.reset())
}

/** Design → analytics properties. */
export function designProps(d: {
  name: string
  warpFormula: string
  weftFormula: string
  linked: boolean
  weave: string
  mode: string
  palette: { hex: string }[]
}): DesignProps {
  return {
    design_name: d.name,
    warp_formula: d.warpFormula,
    ...(d.linked ? {} : { weft_formula: d.weftFormula }),
    weave: d.weave,
    colors: d.palette.map((s) => s.hex),
    mode: d.mode,
  }
}
