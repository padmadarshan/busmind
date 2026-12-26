'use client'

import {
  CircleOff,
  Clock3,
  Inbox,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useNetwork } from '@/lib/busmind/network-context'
import {
  ISSUE_TYPE_META,
  REPORT_COLUMNS,
  REPORT_STATUS_META,
  formatReportWhen,
  reportReference,
  type IssueType,
  type PassengerReportRow,
  type ReportStatus,
} from '@/lib/reports/types'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { ReportsView } from './reports-view'
import { EmptyState, PageHeader, Panel, SimulatedBadge } from './shared'

type InboxTab = 'inbox' | 'signal'
type StatusFilter = 'all' | ReportStatus

const ISSUE_ICONS: Record<IssueType, typeof Users> = {
  overcrowding: Users,
  delay: Clock3,
  'skipped-stop': CircleOff,
  other: MessageSquareText,
}

const REVIEW_STATUSES: ReportStatus[] = ['acknowledged', 'in_progress', 'resolved', 'dismissed']

const FILTER_ORDER: StatusFilter[] = ['all', 'submitted', 'acknowledged', 'in_progress', 'resolved', 'dismissed']

export function GovReportsView({
  reports,
  refreshing,
  onRefresh,
}: {
  reports: PassengerReportRow[]
  refreshing: boolean
  onRefresh: () => Promise<unknown> | void
}) {
  const { getCorridor } = useNetwork()
  const [tab, setTab] = useState<InboxTab>('inbox')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [query, setQuery] = useState('')

  const [selected, setSelected] = useState<PassengerReportRow | null>(null)
  const [nextStatus, setNextStatus] = useState<ReportStatus>('acknowledged')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const counts = useMemo(() => {
    const base: Record<StatusFilter, number> = {
      all: reports.length,
      submitted: 0,
      acknowledged: 0,
      in_progress: 0,
      resolved: 0,
      dismissed: 0,
    }
    for (const report of reports) base[report.status] += 1
    return base
  }, [reports])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return reports
      .filter((report) => (statusFilter === 'all' ? true : report.status === statusFilter))
      .filter((report) => {
        if (!needle) return true
        const corridor = getCorridor(report.corridor_id)
        return [
          reportReference(report.id),
          report.reporter_name,
          report.stop_name,
          report.route,
          report.description,
          corridor.code,
          corridor.name,
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle)
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }, [query, reports, statusFilter])

  const awaitingReview = counts.submitted
  const inProgress = counts.acknowledged + counts.in_progress
  const closed = counts.resolved + counts.dismissed

  function openReview(report: PassengerReportRow) {
    setSelected(report)
    setNextStatus(report.status === 'submitted' ? 'acknowledged' : report.status)
    setNote(report.operator_note ?? '')
    setSaveError('')
  }

  async function saveReview() {
    if (!selected || saving) return
    const trimmed = note.trim()
    if (trimmed.length > 600) {
      setSaveError('Keep the operator note under 600 characters.')
      return
    }
    setSaving(true)
    setSaveError('')

    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('passenger_reports')
        .update({ status: nextStatus, operator_note: trimmed ? trimmed : null })
        .eq('id', selected.id)
        .select(REPORT_COLUMNS)
        .single()

      if (error) throw error
      await onRefresh()
      toast.success('Report updated', {
        description: `${reportReference(selected.id)} · ${REPORT_STATUS_META[nextStatus].label}. Visible to the passenger.`,
      })
      setSelected(null)
    } catch {
      setSaveError('Could not save this update. Check your connection and that your operator session is still active.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="glass inline-flex w-fit items-center gap-1 rounded-xl p-1" role="tablist" aria-label="Passenger reports source">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'inbox'}
            onClick={() => setTab('inbox')}
            className={cn(
              'inline-flex h-8 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
              tab === 'inbox' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Inbox className="size-3.5" aria-hidden />
            Submitted reports
            {counts.all > 0 ? (
              <span className={cn('font-mono text-[10.5px] tabular', tab === 'inbox' ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
                {counts.all}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signal'}
            onClick={() => setTab('signal')}
            className={cn(
              'inline-flex h-8 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
              tab === 'signal' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            Simulated rider signal
          </button>
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {tab === 'inbox'
            ? 'Live reports from the passenger portal, shared securely between both portals.'
            : 'Curated demo rider signal used for incident corroboration in the simulation.'}
        </p>
      </div>

      {tab === 'signal' ? (
        <div className="flex flex-col gap-4">
          <div className="glass flex items-start gap-2.5 rounded-xl px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
            <SimulatedBadge label="Simulated dataset" />
            <span>
              This tab keeps the original simulation-only rider reports that corroborate detected incidents. Real
              reports submitted by passengers live in the Submitted reports tab.
            </span>
          </div>
          <ReportsView />
        </div>
      ) : (
        <>
          <PageHeader
            eyebrow="Passenger reports · live inbox"
            title="Reports from passengers"
            description="Issue reports submitted from the passenger portal by guests and signed-in riders. Update a report's status and add a note — the passenger sees it instantly in My Reports."
            actions={
              <Button variant="outline" size="lg" onClick={() => onRefresh()} disabled={refreshing}>
                <RefreshCw className={cn(refreshing && 'animate-spin')} aria-hidden />
                Refresh
              </Button>
            }
          />

          <section aria-label="Report inbox summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[
              { label: 'All reports', value: counts.all, hint: 'From the passenger portal' },
              { label: 'Awaiting review', value: awaitingReview, hint: 'Not yet acknowledged' },
              { label: 'In progress', value: inProgress, hint: 'Acknowledged or being actioned' },
              { label: 'Closed', value: closed, hint: 'Resolved or dismissed' },
            ].map((tile) => (
              <div key={tile.label} className="glass rounded-2xl p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{tile.label}</p>
                <p className="mt-2.5 font-mono text-2xl leading-none font-semibold tabular text-foreground">{tile.value}</p>
                <p className="mt-2 text-[11px] text-muted-foreground">{tile.hint}</p>
              </div>
            ))}
          </section>

          <Panel title="Inbox" description={`${visible.length} of ${reports.length} reports shown`} bodyClassName="p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter reports by status">
                {FILTER_ORDER.map((status) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={statusFilter === status}
                    onClick={() => setStatusFilter(status)}
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      statusFilter === status
                        ? 'border-primary/50 bg-primary/15 text-foreground'
                        : 'border-border bg-white/[0.02] text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {status === 'all' ? 'All' : REPORT_STATUS_META[status].label}
                    <span className="font-mono text-[10.5px] tabular text-muted-foreground">{counts[status]}</span>
                  </button>
                ))}
              </div>
              <div className="glass-input flex h-9 w-full items-center gap-2 rounded-xl px-3 sm:w-64">
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search reference, stop, route"
                  aria-label="Search passenger reports"
                  className="h-8 border-0 bg-transparent px-0 text-xs shadow-none focus-visible:ring-0"
                />
              </div>
            </div>

            {visible.length > 0 ? (
              <ul className="mt-4 flex flex-col gap-3">
                {visible.map((report) => {
                  const statusMeta = REPORT_STATUS_META[report.status]
                  const issueMeta = ISSUE_TYPE_META[report.issue_type]
                  const IssueIcon = ISSUE_ICONS[report.issue_type]
                  const corridor = getCorridor(report.corridor_id)
                  return (
                    <li key={report.id} className="glass-inset rounded-2xl p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                            <IssueIcon className="size-4" aria-hidden />
                          </span>
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-foreground">
                              {issueMeta.label}
                              <span className="font-mono text-[10.5px] font-normal uppercase tracking-[0.1em] text-muted-foreground">
                                {reportReference(report.id)}
                              </span>
                            </p>
                            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                              <span className="font-mono text-primary">{corridor.code}</span>
                              <span>{report.stop_name}</span>
                              {report.route ? <span>Route {report.route}</span> : <span>No route given</span>}
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                {report.reporter_name}
                                {report.user_id ? null : (
                                  <span className="rounded-full border border-border px-1.5 py-px text-[9.5px] uppercase tracking-[0.08em]">
                                    Guest
                                  </span>
                                )}
                              </span>
                              <span>·</span>
                              <span className="font-mono">{formatReportWhen(report.created_at)}</span>
                            </p>
                          </div>
                        </div>
                        <span
                          className={cn(
                            'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold',
                            statusMeta.bg,
                            statusMeta.text,
                            statusMeta.border,
                          )}
                        >
                          <span className="size-1.5 rounded-full bg-current" aria-hidden />
                          {statusMeta.label}
                        </span>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-foreground/90 text-pretty">
                        {`“${report.description}”`}
                      </p>

                      {report.operator_note ? (
                        <div className="mt-3 rounded-xl border border-primary/20 bg-primary/[0.05] px-3.5 py-2.5">
                          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-primary">
                            Operator note · updated {formatReportWhen(report.updated_at)}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-foreground/90">{report.operator_note}</p>
                        </div>
                      ) : null}

                      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                        <p className="text-[11px] text-muted-foreground">{statusMeta.description}</p>
                        <Button size="sm" variant="outline" onClick={() => openReview(report)}>
                          Review &amp; update
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : reports.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={<Inbox className="size-5" aria-hidden />}
                  title="No passenger reports yet"
                  description="Reports submitted from the passenger portal — as a guest or signed in — land here instantly. Open the passenger portal in another tab and submit an issue to see it arrive."
                />
              </div>
            ) : (
              <div className="mt-4">
                <EmptyState
                  icon={<Search className="size-5" aria-hidden />}
                  title="No reports match these filters"
                  description="Try a different status filter or clear the search to see every submitted report."
                />
              </div>
            )}
          </Panel>
        </>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-lg">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle className="leading-snug">Update report {reportReference(selected.id)}</DialogTitle>
                <DialogDescription>
                  {ISSUE_TYPE_META[selected.issue_type].label} at {selected.stop_name}
                  {selected.route ? ` · route ${selected.route}` : ''} · reported by {selected.reporter_name}
                  {selected.user_id ? '' : ' (guest)'}
                </DialogDescription>
              </DialogHeader>

              <p className="rounded-xl border border-border/70 bg-white/[0.03] px-3.5 py-3 text-xs leading-relaxed text-foreground/90">
                {`“${selected.description}”`}
              </p>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="review-status">Status shown to the passenger</Label>
                <Select
                  value={nextStatus}
                  onValueChange={(value) => {
                    if (typeof value === 'string') setNextStatus(value as ReportStatus)
                  }}
                >
                  <SelectTrigger id="review-status" className="glass-input h-10 w-full rounded-xl px-3.5 text-sm">
                    <SelectValue>{() => REPORT_STATUS_META[nextStatus].label}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {REVIEW_STATUSES.map((status) => (
                      <SelectItem key={status} value={status} className="py-2">
                        <span className="flex flex-col">
                          <span className="text-sm">{REPORT_STATUS_META[status].label}</span>
                          <span className="text-[11px] text-muted-foreground">
                            {REPORT_STATUS_META[status].description}
                          </span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="review-note">Operator note (visible to the passenger)</Label>
                  <span className="font-mono text-[11px] tabular text-muted-foreground">{note.length}/600</span>
                </div>
                <Textarea
                  id="review-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  maxLength={600}
                  rows={4}
                  placeholder="For example: Crew assigned, replacement bus expected at Kattigenahalli in 12 minutes."
                  className="glass-input min-h-[100px] resize-y rounded-xl px-3.5 py-3 text-sm"
                />
              </div>

              {saveError ? (
                <p role="alert" className="rounded-xl border border-critical/25 bg-critical/10 px-3.5 py-3 text-xs leading-relaxed text-critical">
                  {saveError}
                </p>
              ) : null}

              <DialogFooter className="sm:justify-between">
                <Button variant="outline" onClick={() => setSelected(null)} disabled={saving}>
                  Cancel
                </Button>
                <Button onClick={saveReview} disabled={saving}>
                  {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                  Save update
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
