const MESSAGES: { match: RegExp; message: string }[] = [
  {
    match: /email not confirmed|email_not_confirmed/i,
    message: 'Please confirm your email address using the link we sent, then sign in.',
  },
  {
    match: /invalid login credentials|invalid_credentials/i,
    message: 'Invalid email or password. Please try again.',
  },
  {
    match: /password should be at least|weak_password/i,
    message: 'Use a stronger password with at least 8 characters.',
  },
  {
    match: /over_email_send_rate_limit|email rate limit|too many requests|rate limit/i,
    message: 'Too many attempts right now. Please wait a minute and try again.',
  },
  {
    match: /user already registered|already been registered|email_exists/i,
    message: 'An account with this email already exists. Sign in instead.',
  },
  {
    match: /email address.*invalid|email_address_invalid|unable to validate email/i,
    message: 'Enter a valid email address.',
  },
  {
    match: /signups not allowed|signup is disabled/i,
    message: 'New sign-ups are currently unavailable. Please try again later.',
  },
]

/**
 * Turns Supabase auth errors into safe, actionable copy. Credential and
 * existence signals collapse to one generic message; anything the user can
 * act on (unconfirmed email, weak password, rate limits) passes through.
 */
export function authErrorMessage(error: unknown, fallback: string) {
  const detail =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : ''
  const match = MESSAGES.find((entry) => entry.match.test(detail))
  return match?.message ?? fallback
}
