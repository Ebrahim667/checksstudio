/**
 * Product analytics (PostHog). The project key is public by design — it only
 * lets the browser send events, never read them.
 *
 * To switch project or region, change these two values (or set
 * VITE_POSTHOG_KEY / VITE_POSTHOG_HOST at build time).
 */
export const POSTHOG = {
  /** Project API key (Project settings → Project API key, starts with phc_). Empty = analytics off. */
  key: (import.meta.env.VITE_POSTHOG_KEY as string | undefined) ?? 'phc_DfJhrdu7V5zbNyKyEErnRApp6CsHoDj89B8rA67Jyggu',
  /** US Cloud. To move to EU Cloud: new project at eu.posthog.com, its key above, and https://eu.i.posthog.com here. */
  host: (import.meta.env.VITE_POSTHOG_HOST as string | undefined) ?? 'https://us.i.posthog.com',
  /** Local development sends nothing unless VITE_POSTHOG_DEV=1, so test clicks don't mix with real users. */
  enabled: import.meta.env.PROD || import.meta.env.VITE_POSTHOG_DEV === '1',
}
