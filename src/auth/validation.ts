/** Shared form rules — the same limits the Convex backend enforces (convex/auth.ts). */

export const PASSWORD_MIN = 8
export const NAME_MAX = 60

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const normaliseEmail = (email: string) => email.trim().toLowerCase()

export function emailError(email: string): string | null {
  if (!email.trim()) return 'Enter your email.'
  return EMAIL_RE.test(email.trim()) ? null : 'That doesn’t look like an email address.'
}

export function passwordError(password: string): string | null {
  if (!password) return 'Enter a password.'
  return password.length >= PASSWORD_MIN ? null : `Use at least ${PASSWORD_MIN} characters.`
}

export function nameError(name: string): string | null {
  if (!name.trim()) return 'Tell us what to call you.'
  return name.trim().length <= NAME_MAX ? null : `Keep it under ${NAME_MAX} characters.`
}

/** 0–4, for the strength meter. A guide, not a gate: the only hard rule is the length. */
export function passwordScore(pw: string): number {
  if (!pw) return 0
  let score = 0
  if (pw.length >= PASSWORD_MIN) score++
  if (pw.length >= 12) score++
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++
  else if (/\d|[^A-Za-z0-9]/.test(pw) && score > 0) score += 0.5
  return Math.min(4, Math.floor(score))
}

export const SCORE_LABEL = ['Too short', 'Weak', 'Fair', 'Good', 'Strong']
