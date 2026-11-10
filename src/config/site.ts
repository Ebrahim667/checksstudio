/**
 * Brand and marketing copy in one place. Change the name, nav or footer here
 * and every page follows. When you buy your domain, set `url`.
 */
export const SITE = {
  name: 'Checks Studio',
  shortName: 'Checks',
  url: 'https://checksstudio.com', // ← replace with your domain
  tagline: 'Design check textiles in your browser',
  supportEmail: 'hello@checksstudio.com', // ← replace
  year: new Date().getFullYear(),
}

/** In-page sections on the landing page. Add one here and it appears in the header. */
export const LANDING_NAV = [
  { id: 'how', label: 'How it works' },
  { id: 'ai', label: 'AI assistant' },
  { id: 'features', label: 'Features' },
] as const
