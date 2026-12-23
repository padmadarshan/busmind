import { createClient } from '@supabase/supabase-js'
import { buildWelcomeEmail } from './welcome'

export type WelcomeEmailStatus = 'sent' | 'queued' | 'failed'

export interface WelcomeDeliveryResult {
  delivered: boolean
  status: WelcomeEmailStatus
  provider: 'resend' | 'outbox'
}

/**
 * Sends the passenger welcome email.
 *
 * - When RESEND_API_KEY is present it delivers through Resend's HTTP API.
 * - Otherwise, or when delivery fails, the fully rendered email is recorded in
 *   the private email_outbox table (service-role only) so it can be replayed
 *   once a sender is connected. Welcome-email problems never block signup.
 */
export async function sendWelcomeEmail(input: {
  email: string
  displayName?: string | null
  appUrl: string
}): Promise<WelcomeDeliveryResult> {
  const composed = buildWelcomeEmail(input)

  let status: WelcomeEmailStatus = 'queued'
  let provider: 'resend' | 'outbox' = 'outbox'
  let errorMessage: string | null = null
  let sentAt: string | null = null

  const resendKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.WELCOME_EMAIL_FROM?.trim() || 'BusMind <onboarding@resend.dev>'

  if (resendKey) {
    provider = 'resend'
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [input.email],
          subject: composed.subject,
          html: composed.html,
          text: composed.text,
        }),
      })

      if (response.ok) {
        status = 'sent'
        sentAt = new Date().toISOString()
      } else {
        status = 'failed'
        const detail = await response.text().catch(() => '')
        errorMessage = `Resend responded with ${response.status}: ${detail.slice(0, 280)}`
      }
    } catch (error) {
      status = 'failed'
      errorMessage = error instanceof Error ? error.message.slice(0, 280) : 'Network error while calling Resend'
    }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (url && serviceKey) {
    try {
      const admin = createClient(url, serviceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
      await admin.from('email_outbox').insert({
        template: 'welcome_passenger',
        recipient_email: input.email,
        recipient_name: input.displayName?.trim().slice(0, 80) || null,
        subject: composed.subject,
        html_body: composed.html,
        text_body: composed.text,
        status,
        provider,
        error_message: errorMessage,
        sent_at: sentAt,
      })
    } catch {
      // Recording to the outbox is best-effort and must not break signup.
    }
  }

  return { delivered: status === 'sent', status, provider }
}
