'use client'

import { ArrowUpRight, Clock, MapPin, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Disruption } from '@/lib/busmind/types'
import { clockAgo, formatNumber } from '@/lib/busmind/utils'
import { useNetwork } from '@/lib/busmind/network-context'
import { IncidentStatusBadge, RiskBadge, RouteChip } from './shared'

export function IncidentCard({
  incident,
  onOpen,
  className,
  dense = false,
}: {
  incident: Disruption
  onOpen: (id: string) => void
  className?: string
  dense?: boolean
}) {
  const { getCorridor } = useNetwork()
  const stop = getCorridor(incident.corridorId).stops.find((item) => item.id === incident.stopId)
  const isResolved = incident.status === 'resolved'

  return (
    <article
      className={cn(
        'group relative flex flex-col rounded-xl glass transition-colors duration-150 hover:border-primary/45 hover:bg-elevated/60 focus-within:border-primary/60',
        isResolved && 'opacity-80',
        className,
      )}
    >
      <div className={cn('flex flex-col gap-3', dense ? 'p-3.5' : 'p-4')}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <RouteChip route={incident.route} />
            <RiskBadge risk={incident.risk} />
            {incident.simulated ? (
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary/90">Sim</span>
            ) : null}
          </div>
          <IncidentStatusBadge status={incident.status} />
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-medium leading-snug text-foreground text-pretty">{incident.title}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{stop?.name ?? 'Unknown stop'}</span>
          </p>
        </div>

        <dl className="grid grid-cols-3 gap-2 rounded-lg border border-border/70 glass-inset px-3 py-2.5">
          <div className="min-w-0">
            <dt className="text-[10px] uppercase tracking-[0.06em] text-muted-foreground">Service gap</dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold tabular text-foreground">
              {incident.status === 'resolved' ? 'Closed' : `${incident.gapMin} min`}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[10px] uppercase tracking-[0.06em] text-muted-foreground">Riders</dt>
            <dd className="mt-0.5 flex items-center gap-1 font-mono text-sm font-semibold tabular text-foreground">
              <Users className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              {formatNumber(incident.passengersAffected)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[10px] uppercase tracking-[0.06em] text-muted-foreground">Confidence</dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold tabular text-foreground">{incident.confidence}%</dd>
          </div>
        </dl>

        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
            <Clock className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">
              {incident.minutesOpen === 0 ? 'Just now' : clockAgo(incident.minutesOpen)} · {incident.reportCount} reports
            </span>
          </span>
          <span className="pointer-events-none inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
            View details
            <ArrowUpRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onOpen(incident.id)}
        className="absolute inset-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        aria-label={`View details for ${incident.route} ${incident.title} at ${stop?.name ?? 'stop'}`}
      />
    </article>
  )
}
