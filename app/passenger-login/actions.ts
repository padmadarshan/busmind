'use server'

import { createClient as createAdminClient } from '@supabase/supabase-js'
import { headers } from 'next/headers'
import { authErrorMessage } from '@/lib/auth/errors'
import { sendWelcomeEmail } from '@/lib/email/send'
import { createClient } from '@/lib/supabase/server'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const SIGNUP_WINDOW_MS = 10 * 60 * 1000
const MAX_SIGNUPS_PER_WINDOW = 6
const recentSignups = new Map<string, number[]>()

type RegisterResult = { ok: true } | { ok: false; error: string }

function resolveAppUrl(headerList: Headers) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  const host = headerList.get('x-forwarded-host') ?? headerList.get('host')
  if (!host) return 'http://localhost:3000'
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1')
  const proto = headerList.get('x-forwarded-proto') ?? (isLocal ? 'http' : 'https')
  return `${proto}://${host}`
}

function isRateLimited(key: string) {
  const now = Date.now()
  const windowStart = now - SIGNUP_WINDOW_MS
  const active = (recentSignups.get(key) ?? []).filter((timestamp) => timestamp > windowStart)
  if (active.length >= MAX_SIGNUPS_PER_WINDOW) {
    recentSignups.set(key, active)
    return true
  }
  active.push(now)
  recentSignups.set(key, active)
  return false
}

/**
 * Creates a confirmed passenger account on the server and signs the browser
 * in immediately. Confirmation happens through the Supabase Admin API so demo
 * sign-ups are not blocked by the built-in mailer's hourly send cap; swap this
 * for the emailed confirmation flow once custom SMTP is configured.
 */
export async function registerPassenger(input: {
  displayName: string
  email: string
  password: string
}): Promise<RegisterResult> {
  const email = input.email.trim().toLowerCase()
  const password = input.password
  const displayName = input.displayName.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 60)

  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return { ok: false, error: 'Enter a valid email address.' }
  }
  if (password.length < 8) {
    return { ok: false, error: 'Choose a password with at least 8 characters.' }
  }
  if (password.length > 72) {
    return { ok: false, error: 'Use a password with 72 characters or fewer.' }
  }

  const headerList = await headers()
  const clientKey = (headerList.get('x-forwarded-for') ?? 'local').split(',')[0].trim() || 'local'
  if (isRateLimited(clientKey)) {
    return { ok: false, error: 'Too many sign-up attempts right now. Please wait a few minutes and try again.' }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    return { ok: false, error: 'New sign-ups are temporarily unavailable. Please try again later.' }
  }

  const admin = createAdminClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: displayName ? { display_name: displayName } : {},
  })

  if (createError) {
    const detail = createError.message ?? ''
    if (/already|exists|registered/i.test(detail)) {
      return { ok: false, error: 'An account with this email already exists. Sign in instead.' }
    }
    return {
      ok: false,
      error: authErrorMessage(createError, 'We could not create your account right now. Please try again.'),
    }
  }

  try {
    const delivery = await sendWelcomeEmail({
      email,
      displayName: displayName || null,
      appUrl: resolveAppUrl(headerList),
    })
    console.log('[welcome-email]', delivery.status, delivery.provider)
  } catch {
    // A welcome-email problem must never block account creation.
  }

  const supabase = await createClient()
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
  if (signInError) {
    return {
      ok: false,
      error: 'Your account was created, but automatic sign-in did not work. Switch to Sign in and use your new password.',
    }
  }

  return { ok: true }
}
