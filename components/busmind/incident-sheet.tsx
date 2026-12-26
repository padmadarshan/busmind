'use client'

import { CheckCircle2, FlaskConical, MapPin, MessageSquare, TimerReset } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { recommendationsForDisruption } from '@/lib/busmind/analytics'
import { useNetwork } from '@/lib/busmind/network-context'
import { useBusMind } from '@/lib/busmind/store'
import type { Recommendation } from '@/lib/busmind/types'
import { clockAgo, formatNumber, relativeTime } from '@/lib/busmind/utils'
import {
  FeasibilityBadge,
  IncidentStatusBadge,
  RiskBadge,
  RouteChip,
} from './shared'

export function IncidentSheet() {
  const { getCorridor } = useNetwork()
  const { state, dispatch } = useBusMind()
  const incident = state.selectedIncidentId
    ? state.disruptions.find((item) => item.id === state.selectedIncidentId) ?? null
    : null

  if (!incident) return null

  const corridor = getCorridor(incident.corridorId)
  const stop = corridor.stops.find((item) => item.id === incident.stopId)
  const stopIndex = corridor.stops.findIndex((item) => item.id === incident.stopId)
  const prevStop = stopIndex > 0 ? corridor.stops[stopIndex - 1] : null
  const nextStop = stopIndex >= 0 && stopIndex < corridor.stops.length - 1 ? corridor.stops[stopIndex + 1] : null
  const recommendations = recommendationsForDisruption(state, incident.id)
  const linkedReports = state.reports.filter((report) => report.linkedDisruptionId === incident.id)
  const closed = incident.status === 'resolved'

  function accept(rec: Recommendation) {
    dispatch({ type: 'ACCEPT_RECOMMENDATION', id: rec.id })
    toast.success(`${rec.shortLabel} applied`, {
      description: `${formatNumber(rec.impactPassengers)} passengers restored · average wait down ${rec.waitSavedMin.toFixed(1)} min`,
    })
  }

  const stats: { label: string; value: string }[] = [
    { label: 'Service gap', value: closed ? 'Closed' : `${incident.gapMin} min` },
    { label: 'Scheduled headway', value: `${incident.headwayMin} min` },
    { label: 'Passengers affected', value: formatNumber(incident.passengersAffected) },
    { label: 'Queue estimate', value: formatNumber(incident.queue) },
    { label: 'Peak load factor', value: `${Math.round(incident.loadFactor * 100)}%` },
    { label: 'ETA to recovery', value: closed ? '—' : `${incident.etaMin} min` },
    { label: 'Rider reports', value: formatNumber(incident.reportCount) },
    { label: 'Detected', value: clockAgo(incident.minutesOpen) },
  ]

  return (
    <Sheet
      open={Boolean(incident)}
      onOpenChange={(open) => {
        if (!open) dispatch({ type: 'CLOSE_INCIDENT' })
      }}
    >
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 scrollbar-thin sm:max-w-xl">
        <SheetHeader className="gap-2.5 border-b border-border px-5 py-4 pr-12">
          <div className="flex flex-wrap items-center gap-1.5">
            <RouteChip route={incident.route} />
            <RiskBadge risk={incident.risk} />
            <IncidentStatusBadge status={incident.status} />
            {incident.simulated ? (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-primary/90">
                <FlaskConical className="size-3" aria-hidden />
                Injected
              </span>
            ) : null}
            <span className="ml-auto font-mono text-[11px] text-muted-foreground">{corridor.code}</span>
          </div>
          <SheetTitle className="text-lg leading-snug text-balance">{incident.title}</SheetTitle>
          <SheetDescription className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden />
              {stop?.name}
            </span>
            <span>{incident.cause}</span>
            <span>
              Detected {clockAgo(incident.minutesOpen)}
              {incident.minutesOpen > 0 ? ` · ${incident.minutesOpen} min open` : ''}
            </span>
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 px-5 py-5">
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{incident.summary}</p>

          <div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">Detection confidence</span>
              <span className="font-mono tabular text-muted-foreground">{incident.confidence}%</span>
            </div>
            <Progress
              value={incident.confidence}
              className="mt-2 h-1.5"
              aria-label={`Detection confidence ${incident.confidence} percent`}
            />
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              Fused from headway monitoring, vehicle telemetry and {incident.reportCount} rider reports. Simulated model
              output.
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="glass-inset px-3 py-3">
                <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{stat.label}</dt>
                <dd className="mt-1 font-mono text-sm font-semibold tabular text-foreground">{stat.value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex items-start gap-3 rounded-xl border border-border glass-inset px-4 py-3.5">
            <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-primary/30 bg-primary/10 text-primary">
              <TimerReset className="size-3.5" aria-hidden />
            </span>
            <div className="min-w-0 text-xs leading-relaxed">
              <p className="font-medium text-foreground">
                Corridor position · stop {stopIndex + 1} of {corridor.stops.length} on {corridor.code}
              </p>
              <p className="mt-0.5 text-muted-foreground">
                {prevStop ? prevStop.name : 'Corridor origin'}
                {' → '}
                <span className="text-foreground">{stop?.name}</span>
                {' → '}
                {nextStop ? nextStop.name : 'Corridor terminus'}
                {stop?.dailyBoardings ? ` · ${formatNumber(stop.dailyBoardings)} daily boardings` : ''}
              </p>
            </div>
          </div>

          {recommendations.length > 0 ? (
            <section aria-labelledby="sheet-recovery-heading">
              <h3 id="sheet-recovery-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Recovery options
              </h3>
              <ul className="mt-3 flex flex-col gap-2.5">
                {recommendations.map((rec) => {
                  const canApply = rec.status === 'pending' && !closed
                  return (
                    <li key={rec.id} className="rounded-xl border border-border glass-inset p-3.5">
                      <p className="text-sm font-medium leading-snug text-foreground text-pretty">{rec.action}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <FeasibilityBadge feasibility={rec.feasibility} />
                        <span className="text-[11px] text-muted-foreground">
                          {formatNumber(rec.impactPassengers)} passengers · −{rec.waitSavedMin.toFixed(1)} min wait · ETA{' '}
                          {rec.etaMin} min
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        {canApply ? (
                          <Button size="sm" onClick={() => accept(rec)}>
                            <CheckCircle2 aria-hidden />
                            Accept plan
                          </Button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            {rec.status === 'accepted'
                              ? `Applied at ${rec.acceptedAt}`
                              : rec.status === 'dismissed'
                                ? rec.dismissedReason ?? 'Dismissed'
                                : 'Incident closed — no action needed'}
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-muted-foreground">{rec.confidence}% model confidence</span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="sheet-timeline-heading">
            <h3 id="sheet-timeline-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Incident timeline
            </h3>
            <ol className="mt-3 flex flex-col">
              {incident.timeline.map((event, index) => (
                <li key={`${event.at}-${event.label}-${index}`} className="flex gap-3">
                  <div className="flex w-11 shrink-0 flex-col items-end">
                    <span className="font-mono text-[11px] tabular text-muted-foreground">{event.at}</span>
                  </div>
                  <div className="flex flex-col items-center pt-1">
                    <span className="size-2 rounded-full bg-primary" aria-hidden />
                    {index < incident.timeline.length - 1 ? (
                      <span className="my-1 w-px flex-1 bg-border" aria-hidden />
                    ) : null}
                  </div>
                  <div className={index < incident.timeline.length - 1 ? 'min-w-0 pb-4' : 'min-w-0'}>
                    <p className="text-xs font-medium leading-5 text-foreground">{event.label}</p>
                    {event.detail ? (
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{event.detail}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {linkedReports.length > 0 ? (
            <section aria-labelledby="sheet-reports-heading">
              <h3 id="sheet-reports-heading" className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                <MessageSquare className="size-3.5" aria-hidden />
                Linked rider reports ({linkedReports.length})
              </h3>
              <ul className="mt-3 flex flex-col gap-2">
                {linkedReports.slice(0, 3).map((report) => (
                  <li key={report.id} className="rounded-lg border border-border/70 glass-inset px-3.5 py-3">
                    <p className="text-xs leading-relaxed text-foreground/90">{`"${report.message}"`}</p>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      {report.reporter} · {report.source} · {relativeTime(report.minutesAgo)} · {report.upvotes} upvotes
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <p className="flex items-start gap-2 rounded-lg border border-dashed border-border px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
            <FlaskConical className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            This incident comes from the BusMind demo dataset. No live BMTC or Karnataka transit feed is connected — every
            figure on this screen is simulated.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  )
}
