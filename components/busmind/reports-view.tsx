'use client'

import {
  ArrowUpRight,
  CalendarX,
  Check,
  Clock,
  MessageSquareText,
  SearchX,
  ThumbsUp,
  Users,
  Wrench,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getCorridor } from '@/lib/busmind/data'
import { useBusMind } from '@/lib/busmind/store'
import type { PassengerReport, ReportStatus, ReportType } from '@/lib/busmind/types'
import { REPORT_TYPE_META, formatNumber, relativeTime } from '@/lib/busmind/utils'
import { cn } from '@/lib/utils'
import { EmptyState, PageHeader, ReportStatusBadge, RouteChip, SimulatedBadge } from './shared'

type StatusFilter = 'all' | ReportStatus
type TypeFilter = 'all' | ReportType

const STATUS_FILTER_LABELS: Record<StatusFilter, string> = {
  all: 'All reports',
  new: 'New',
  corroborated: 'Corroborated',
  dismissed: 'Dismissed',
}

const TYPE_FILTER_LABELS: Record<TypeFilter, string> = {
  all: 'All report types',
  overcrowding: 'Overcrowding',
  'missed-bus': 'Missed bus',
  breakdown: 'Breakdown',
  delay: 'Delay',
}

const TYPE_ICONS: Record<ReportType, typeof Users> = {
  overcrowding: Users,
  'missed-bus': CalendarX,
  breakdown: Wrench,
  delay: Clock,
}

export function ReportsView() {
  const { state, dispatch } = useBusMind()
  const corridor = getCorridor(state.corridorId)
  const corridorReports = useMemo(
    () => state.reports.filter((report) => report.corridorId === state.corridorId),
    [state.corridorId, state.reports],
  )

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')

  const counts = useMemo(
    () => ({
      all: corridorReports.length,
      new: corridorReports.filter((report) => report.status === 'new').length,
      corroborated: corridorReports.filter((report) => report.status === 'corroborated').length,
      dismissed: corridorReports.filter((report) => report.status === 'dismissed').length,
      linked: corridorReports.filter((report) => report.linkedDisruptionId).length,
      upvotes: corridorReports.reduce((total, report) => total + report.upvotes, 0),
    }),
    [corridorReports],
  )

  const visible = useMemo(() => {
    const order: Record<ReportStatus, number> = { new: 0, corroborated: 1, dismissed: 2 }
    return corridorReports
      .filter((report) => (statusFilter === 'all' ? true : report.status === statusFilter))
      .filter((report) => (typeFilter === 'all' ? true : report.type === typeFilter))
      .sort((a, b) => order[a.status] - order[b.status] || a.minutesAgo - b.minutesAgo)
  }, [corridorReports, statusFilter, typeFilter])

  function corroborate(report: PassengerReport) {
    dispatch({ type: 'SET_REPORT_STATUS', id: report.id, status: 'corroborated' })
    if (report.linkedDisruptionId) {
      const incident = state.disruptions.find((item) => item.id === report.linkedDisruptionId)
      toast.success('Rider report corroborated', {
        description: incident
          ? `Detection confidence on ${incident.route} at ${report.stopName} raised to ${Math.min(99, incident.confidence + 2)}%.`
          : 'The linked incident was updated.',
      })
    } else {
      toast.success('Rider report corroborated', {
        description: 'Marked as confirmed by the ops desk. No incident is linked to this report.',
      })
    }
  }

  function dismiss(report: PassengerReport) {
    dispatch({ type: 'SET_REPORT_STATUS', id: report.id, status: 'dismissed' })
    toast(`Report dismissed — ${REPORT_TYPE_META[report.type].label} at ${report.stopName}`, {
      description: 'It stays in the log for audit but is no longer counted as rider signal.',
    })
  }

  const tiles = [
    { label: 'Reports on corridor', value: formatNumber(counts.all), hint: `${counts.linked} linked to an incident` },
    { label: 'Awaiting review', value: formatNumber(counts.new), hint: 'New since 14:30 IST' },
    { label: 'Corroborated', value: formatNumber(counts.corroborated), hint: 'Confirmed by two or more signals' },
    { label: 'Rider upvotes', value: formatNumber(counts.upvotes), hint: 'Weight of rider evidence' },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Rider signal · ${corridor.code}`}
        title="Passenger reports"
        description="Rider submissions from the BusMind app, SMS and stop kiosks. Corroborating a linked report raises the detection confidence of its incident — reports themselves are simulated sample entries."
        actions={<SimulatedBadge />}
      />

      <section aria-label="Report summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{tile.label}</p>
            <p className="mt-2.5 font-mono text-2xl leading-none font-semibold tabular text-foreground">{tile.value}</p>
            <p className="mt-2 text-[11px] text-muted-foreground">{tile.hint}</p>
          </div>
        ))}
      </section>

      <section
        aria-label="Report filters"
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4"
      >
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter reports by status">
          {(Object.keys(STATUS_FILTER_LABELS) as StatusFilter[]).map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={statusFilter === status}
              onClick={() => setStatusFilter(status)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                statusFilter === status
                  ? 'border-primary/50 bg-primary/15 text-foreground'
                  : 'border-border bg-background/40 text-muted-foreground hover:text-foreground',
              )}
            >
              {STATUS_FILTER_LABELS[status]}
              <span className="font-mono text-[10.5px] tabular text-muted-foreground">{counts[status]}</span>
            </button>
          ))}
        </div>

        <Select
          value={typeFilter}
          onValueChange={(value) => {
            if (typeof value === 'string') setTypeFilter(value as TypeFilter)
          }}
        >
          <SelectTrigger className="h-8 w-full border-border bg-background/40 text-xs sm:w-[180px]" aria-label="Filter by report type">
            <SelectValue>{() => TYPE_FILTER_LABELS[typeFilter]}</SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            {(Object.keys(TYPE_FILTER_LABELS) as TypeFilter[]).map((type) => (
              <SelectItem key={type} value={type}>
                {TYPE_FILTER_LABELS[type]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>

      {visible.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visible.map((report) => {
            const incident = report.linkedDisruptionId
              ? state.disruptions.find((item) => item.id === report.linkedDisruptionId)
              : undefined
            const TypeIcon = TYPE_ICONS[report.type]
            return (
              <article
                key={report.id}
                className={cn(
                  'flex flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30',
                  report.status === 'dismissed' && 'opacity-65',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <span className="grid size-6 place-items-center rounded-md border border-border bg-background/60 text-muted-foreground">
                      <TypeIcon className="size-3.5" aria-hidden />
                    </span>
                    {REPORT_TYPE_META[report.type].label}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[10.5px] text-muted-foreground">{relativeTime(report.minutesAgo)}</span>
                    <ReportStatusBadge status={report.status} />
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-foreground/95 text-pretty">{`"${report.message}"`}</p>

                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5">
                  <RouteChip route={report.route} />
                  <span className="text-[11px] text-muted-foreground">
                    {report.stopName} · {report.source} · {report.reporter}
                  </span>
                  <span className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] tabular text-muted-foreground">
                    <ThumbsUp className="size-3" aria-hidden />
                    {report.upvotes}
                  </span>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                  {incident ? (
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'OPEN_INCIDENT', id: incident.id })}
                      className="group inline-flex min-w-0 items-center gap-1.5 rounded-md text-left text-[11px] font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="truncate">
                        Linked incident · {incident.route} {incident.title}
                      </span>
                      <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
                    </button>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">No linked incident</span>
                  )}

                  {report.status === 'new' ? (
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => corroborate(report)}>
                        <Check aria-hidden />
                        Corroborate
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => dismiss(report)}>
                        <X aria-hidden />
                        Dismiss
                      </Button>
                    </div>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon={<SearchX className="size-5" aria-hidden />}
          title="No reports match these filters"
          description="Change the status or report type filter to see the other rider reports on this corridor."
        />
      )}

      <div className="flex items-start gap-2 rounded-xl border border-dashed border-border px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
        <MessageSquareText className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        Rider reports are shown as submitted and may be incomplete or inaccurate. Corroboration here means an ops-desk
        confirmation in the simulation, not a verification against live transit data.
      </div>
    </div>
  )
}
