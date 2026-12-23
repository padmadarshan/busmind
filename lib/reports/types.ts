export type IssueType = 'overcrowding' | 'delay' | 'skipped-stop' | 'other'

export type ReportStatus = 'submitted' | 'acknowledged' | 'in_progress' | 'resolved' | 'dismissed'

export interface PassengerReportRow {
  id: string
  user_id: string | null
  reporter_name: string
  corridor_id: string
  stop_id: string
  stop_name: string
  route: string
  issue_type: IssueType
  description: string
  status: ReportStatus
  operator_note: string | null
  created_at: string
  updated_at: string
}

export const REPORT_COLUMNS =
  'id, user_id, reporter_name, corridor_id, stop_id, stop_name, route, issue_type, description, status, operator_note, created_at, updated_at'

export const ISSUE_TYPE_META: Record<IssueType, { label: string; short: string }> = {
  overcrowding: { label: 'Overcrowding', short: 'Overcrowded bus or stop' },
  delay: { label: 'Bus delay', short: 'Bus running noticeably late' },
  'skipped-stop': { label: 'Bus skipped stop', short: 'Bus did not stop to pick up' },
  other: { label: 'Other issue', short: 'Anything else on the corridor' },
}

export const REPORT_STATUS_META: Record<
  ReportStatus,
  { label: string; description: string; text: string; bg: string; border: string; step: number }
> = {
  submitted: {
    label: 'Submitted',
    description: 'Received by the operations desk and waiting for review.',
    text: 'text-info',
    bg: 'bg-info/10',
    border: 'border-info/30',
    step: 0,
  },
  acknowledged: {
    label: 'Acknowledged',
    description: 'An operator has reviewed the report.',
    text: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/30',
    step: 1,
  },
  in_progress: {
    label: 'In progress',
    description: 'Operations is acting on the issue on this corridor.',
    text: 'text-primary',
    bg: 'bg-primary/10',
    border: 'border-primary/30',
    step: 2,
  },
  resolved: {
    label: 'Resolved',
    description: 'The issue has been closed by the operations desk.',
    text: 'text-success',
    bg: 'bg-success/10',
    border: 'border-success/30',
    step: 3,
  },
  dismissed: {
    label: 'Dismissed',
    description: 'Reviewed and closed without action.',
    text: 'text-muted-foreground',
    bg: 'bg-muted',
    border: 'border-border',
    step: 3,
  },
}

export const STATUS_FLOW: ReportStatus[] = ['submitted', 'acknowledged', 'in_progress', 'resolved']

export function formatReportWhen(iso: string) {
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

export function reportReference(id: string) {
  return `BM-${id.replace(/-/g, '').slice(0, 6).toUpperCase()}`
}
