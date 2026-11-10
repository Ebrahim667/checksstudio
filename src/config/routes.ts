/** Every path in one place — link with these, never with string literals. */
export const ROUTES = {
  home: '/',
  login: '/login',
  register: '/register',
  studio: '/app',
} as const

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES]
