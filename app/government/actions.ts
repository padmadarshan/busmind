'use server'

import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getSessionProfile } from '@/lib/auth/profile'
import type { OutboxEmail, OutboxStatus } from '@/lib/email/outbox'

export type FetchOutboxResult =
  | { ok: true; emails: OutboxEmail[]; providerConfigured: boolean }
  | { ok: false; error: string }

const OUTBOX_LIMIT = 25

/**
 * Reads the private email outbox for the operator settings screen. The table
 * is service-role only, so access is checked against the caller's verified
 * government role before the admin client is used.
 */
export async function fetchEmailOutbox(): Promise<FetchOutboxResult> {
  const profile = await getSessionProfile()
  if (!profile || profile.role !== 'government') {
    return { ok: false, error: 'Operator access is required to view the email outbox.' }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    return { ok: false, error: 'Email storage is not configured for this environment.' }
  }

  const admin = createAdminClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data, error } = await admin
    .from('email_outbox')
    .select(
      'id, template, recipient_email, recipient_name, subject, html_body, text_body, status, provider, error_message, created_at, sent_at',
    )
    .order('created_at', { ascending: false })
    .limit(OUTBOX_LIMIT)

  if (error) {
    return { ok: false, error: 'Could not load the email outbox right now. Please try again.' }
  }

  const emails: OutboxEmail[] = (data ?? []).map((row) => ({
    id: row.id,
    template: row.template,
    recipientEmail: row.recipient_email,
    recipientName: row.recipient_name,
    subject: row.subject,
    htmlBody: row.html_body,
    textBody: row.text_body,
    status: row.status as OutboxStatus,
    provider: row.provider,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    sentAt: row.sent_at,
  }))

  return { ok: true, emails, providerConfigured: Boolean(process.env.RESEND_API_KEY?.trim()) }
}
