export type OutboxStatus = 'queued' | 'sent' | 'failed'

export interface OutboxEmail {
  id: string
  template: string
  recipientEmail: string
  recipientName: string | null
  subject: string
  htmlBody: string
  textBody: string
  status: OutboxStatus
  provider: string
  errorMessage: string | null
  createdAt: string
  sentAt: string | null
}

export const OUTBOX_STATUS_META: Record<
  OutboxStatus,
  { label: string; text: string; bg: string; border: string; dot: string }
> = {
  queued: {
    label: 'Queued',
    text: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/30',
    dot: 'bg-warning',
  },
  sent: {
    label: 'Sent',
    text: 'text-success',
    bg: 'bg-success/10',
    border: 'border-success/30',
    dot: 'bg-success',
  },
  failed: {
    label: 'Failed',
    text: 'text-critical',
    bg: 'bg-critical/10',
    border: 'border-critical/30',
    dot: 'bg-critical',
  },
}

export function formatOutboxWhen(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Unknown time'
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function outboxTemplateLabel(template: string) {
  if (template === 'welcome_passenger') return 'Passenger welcome'
  return template.replace(/_/g, ' ')
}
