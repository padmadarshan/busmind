'use client'

import { Eye, Inbox, Mail, RefreshCw, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import useSWR from 'swr'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { fetchEmailOutbox } from '@/app/government/actions'
import {
  OUTBOX_STATUS_META,
  formatOutboxWhen,
  outboxTemplateLabel,
  type OutboxEmail,
  type OutboxStatus,
} from '@/lib/email/outbox'
import { cn } from '@/lib/utils'
import { EmptyState, Panel } from './shared'

type PreviewMode = 'preview' | 'text'

const STATUS_ORDER: OutboxStatus[] = ['queued', 'sent', 'failed']

export function EmailOutboxPanel() {
  const [selected, setSelected] = useState<OutboxEmail | null>(null)
  const [previewMode, setPreviewMode] = useState<PreviewMode>('preview')

  const { data, error, isLoading, isValidating, mutate } = useSWR(
    'operator-email-outbox',
    async () => {
      const result = await fetchEmailOutbox()
      if (!result.ok) throw new Error(result.error)
      return result
    },
    { revalidateOnFocus: true },
  )

  const emails = data?.emails ?? []
  const providerConfigured = data?.providerConfigured ?? false

  const counts: Record<OutboxStatus, number> = { queued: 0, sent: 0, failed: 0 }
  for (const email of emails) counts[email.status] += 1

  function openEmail(email: OutboxEmail) {
    setPreviewMode('preview')
    setSelected(email)
  }

  return (
    <>
      <Panel
        title="Email outbox"
        description="Welcome emails generated when new passengers create an account"
        className="min-w-0 lg:col-span-2"
        bodyClassName="p-0"
        action={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {data ? (
              <span
                className={cn(
                  'hidden items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] sm:inline-flex',
                  providerConfigured
                    ? 'border-success/30 bg-success/10 text-success'
                    : 'border-warning/30 bg-warning/10 text-warning',
                )}
              >
                <span className={cn('size-1.5 rounded-full', providerConfigured ? 'bg-success' : 'bg-warning')} aria-hidden />
                {providerConfigured ? 'Resend connected' : 'Outbox mode'}
              </span>
            ) : null}
            <Button variant="outline" size="sm" onClick={() => mutate()} disabled={isValidating}>
              <RefreshCw className={cn(isValidating && 'animate-spin')} aria-hidden />
              Refresh
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3 px-4 pt-4 sm:px-5">
          <div className="grid grid-cols-3 gap-3">
            {STATUS_ORDER.map((status) => {
              const meta = OUTBOX_STATUS_META[status]
              return (
                <div key={status} className="glass-inset rounded-xl px-3.5 py-3">
                  <p className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    <span className={cn('size-1.5 rounded-full', meta.dot)} aria-hidden />
                    {meta.label}
                  </p>
                  <p className="mt-1.5 font-mono text-xl leading-none font-semibold tabular text-foreground">
                    {counts[status]}
                  </p>
                </div>
              )
            })}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {providerConfigured
              ? 'Welcome emails are delivered through Resend when a passenger signs up. Every attempt is recorded here with a preview of exactly what was sent.'
              : 'No email sender is connected in this environment, so welcome emails are rendered and kept here in the private outbox. The same sender delivers them automatically once an email provider is configured.'}{' '}
            Showing the latest {emails.length > 0 ? Math.min(emails.length, 25) : 0} of up to 25 entries.
          </p>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-2 p-4 sm:p-5" aria-live="polite">
            {[0, 1, 2].map((row) => (
              <div key={row} className="glass-inset h-[66px] animate-pulse rounded-xl" />
            ))}
            <span className="sr-only">Loading email outbox</span>
          </div>
        ) : error ? (
          <div className="p-4 sm:p-5">
            <div className="flex flex-col items-start gap-3 rounded-xl border border-critical/25 bg-critical/10 px-4 py-3.5 text-xs leading-relaxed text-critical sm:flex-row sm:items-center sm:justify-between">
              <span className="inline-flex items-start gap-2">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                {error instanceof Error ? error.message : 'Could not load the email outbox.'}
              </span>
              <Button variant="outline" size="sm" onClick={() => mutate()}>
                <RefreshCw aria-hidden />
                Try again
              </Button>
            </div>
          </div>
        ) : emails.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon={<Inbox className="size-5" aria-hidden />}
              title="No welcome emails yet"
              description="When a passenger creates an account, the personalised welcome email appears here with its delivery status and a preview."
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-y border-border/70 text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th scope="col" className="px-5 py-3 font-medium">Recipient</th>
                  <th scope="col" className="px-4 py-3 font-medium">Subject</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Created</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Email</th>
                </tr>
              </thead>
              <tbody>
                {emails.map((email) => {
                  const meta = OUTBOX_STATUS_META[email.status]
                  return (
                    <tr key={email.id} className="border-b border-border/50 last:border-0 hover:bg-white/[0.03]">
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-medium text-foreground">{email.recipientName ?? 'Passenger'}</p>
                        <p className="mt-0.5 max-w-[220px] truncate font-mono text-[11px] text-muted-foreground">
                          {email.recipientEmail}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="max-w-[260px] truncate text-sm text-foreground">{email.subject}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{outboxTemplateLabel(email.template)}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            'inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full border px-2 text-[11px] font-medium',
                            meta.bg,
                            meta.text,
                            meta.border,
                          )}
                        >
                          <span className={cn('size-1.5 rounded-full', meta.dot)} aria-hidden />
                          {meta.label}
                        </span>
                        <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                          via {email.provider === 'outbox' ? 'outbox' : email.provider}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-mono text-[11px] tabular text-foreground">{formatOutboxWhen(email.createdAt)}</p>
                        {email.errorMessage ? (
                          <p className="mt-1 max-w-[180px] truncate text-[10.5px] text-critical" title={email.errorMessage}>
                            {email.errorMessage}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button size="sm" variant="outline" onClick={() => openEmail(email)}>
                          <Eye aria-hidden />
                          View email
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-2xl">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-start gap-2 leading-snug">
                  <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {selected.subject}
                </DialogTitle>
                <DialogDescription>
                  To {selected.recipientName ? `${selected.recipientName} · ` : ''}
                  {selected.recipientEmail} · {OUTBOX_STATUS_META[selected.status].label} ·{' '}
                  {formatOutboxWhen(selected.createdAt)}
                </DialogDescription>
              </DialogHeader>

              <div
                role="tablist"
                aria-label="Email format"
                className="glass-inset inline-flex w-fit items-center gap-1 rounded-xl p-1"
              >
                {(['preview', 'text'] as PreviewMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={previewMode === mode}
                    onClick={() => setPreviewMode(mode)}
                    className={cn(
                      'h-8 rounded-lg px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      previewMode === mode
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {mode === 'preview' ? 'HTML preview' : 'Plain text'}
                  </button>
                ))}
              </div>

              {previewMode === 'preview' ? (
                <div className="overflow-hidden rounded-xl border border-border bg-[#eef4ef]">
                  <iframe
                    title={`Email preview: ${selected.subject}`}
                    srcDoc={selected.htmlBody}
                    sandbox=""
                    className="h-[420px] w-full bg-[#eef4ef]"
                  />
                </div>
              ) : (
                <pre className="scrollbar-thin max-h-[420px] overflow-auto rounded-xl border border-border glass-inset p-4 font-sans text-xs leading-relaxed whitespace-pre-wrap text-foreground/90">
                  {selected.textBody}
                </pre>
              )}

              {selected.errorMessage ? (
                <p className="rounded-xl border border-critical/25 bg-critical/10 px-3.5 py-3 text-xs leading-relaxed text-critical">
                  {selected.errorMessage}
                </p>
              ) : null}

              <DialogFooter>
                <Button variant="outline" onClick={() => setSelected(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}
