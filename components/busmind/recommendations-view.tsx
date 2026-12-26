'use client'

import { Clock, FlaskConical, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  allCorridorRecommendations,
  computeMetrics,
  pendingRecommendations,
} from '@/lib/busmind/analytics'
import { useNetwork } from '@/lib/busmind/network-context'
import { useBusMind } from '@/lib/busmind/store'
import type { RecommendationStatus } from '@/lib/busmind/types'
import { formatNumber } from '@/lib/busmind/utils'
import { cn } from '@/lib/utils'
import { RecommendationCard } from './recommendation-card'
import { EmptyState, PageHeader, SimulatedBadge } from './shared'

type QueueFilter = 'pending' | 'accepted' | 'dismissed' | 'all'

const FILTER_LABELS: Record<QueueFilter, string> = {
  pending: 'Pending',
  accepted: 'Applied',
  dismissed: 'Dismissed',
  all: 'All plans',
}

export function RecommendationsView() {
  const { getCorridor } = useNetwork()
  const { state, dispatch } = useBusMind()
  const corridor = getCorridor(state.corridorId)
  const metrics = computeMetrics(state)
  const pending = pendingRecommendations(state)
  const all = allCorridorRecommendations(state)
  const [filter, setFilter] = useState<QueueFilter>('pending')

  const counts: Record<QueueFilter, number> = useMemo(
    () => ({
      pending: pending.length,
      accepted: all.filter((item) => item.status === 'accepted').length,
      dismissed: all.filter((item) => item.status === 'dismissed').length,
      all: all.length,
    }),
    [all, pending.length],
  )

  const visible = useMemo(() => {
    if (filter === 'all') return all
    return all.filter((item) => item.status === (filter as RecommendationStatus))
  }, [all, filter])

  const avgEta =
    pending.length > 0 ? Math.round(pending.reduce((total, item) => total + item.etaMin, 0) / pending.length) : 0

  const tiles = [
    {
      label: 'Pending plans',
      value: String(pending.length),
      hint: `${counts.accepted} applied this session`,
      icon: Sparkles,
      tone: 'border-primary/25 bg-primary/10 text-primary',
    },
    {
      label: 'Passengers protectable',
      value: formatNumber(pending.reduce((total, item) => total + item.impactPassengers, 0)),
      hint: `Across ${corridor.code} incidents`,
      icon: Users,
      tone: 'border-warning/25 bg-warning/10 text-warning',
    },
    {
      label: 'Average response ETA',
      value: pending.length > 0 ? `${avgEta} min` : '—',
      hint: pending.length > 0 ? 'From dispatch to service restored' : 'No pending plans',
      icon: Clock,
      tone: 'border-success/25 bg-success/10 text-success',
    },
    {
      label: 'Feasible without approval',
      value: String(pending.filter((item) => item.feasibility === 'feasible').length),
      hint: 'Can be dispatched immediately',
      icon: ShieldCheck,
      tone: 'border-info/25 bg-info/10 text-info',
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Recovery queue · ${corridor.code}`}
        title="Recovery recommendations"
        description="Draft recovery plans generated from live disruptions on this corridor. Accept a plan to resolve its incident immediately, or open the simulation preview to inspect the projected outcome first."
        actions={<SimulatedBadge />}
      />

      <section aria-label="Recommendation summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((tile) => {
          const Icon = tile.icon
          return (
            <div key={tile.label} className="rounded-xl glass p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  {tile.label}
                </p>
                <span className={cn('grid size-7 shrink-0 place-items-center rounded-lg border', tile.tone)}>
                  <Icon className="size-3.5" aria-hidden />
                </span>
              </div>
              <p className="mt-2.5 font-mono text-2xl leading-none font-semibold tabular text-foreground">
                {tile.value}
              </p>
              <p className="mt-2 text-[11px] text-muted-foreground">{tile.hint}</p>
            </div>
          )
        })}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter recommendations">
          {(Object.keys(FILTER_LABELS) as QueueFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                filter === key
                  ? 'border-primary/50 bg-primary/15 text-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              {FILTER_LABELS[key]}
              <span className="font-mono text-[10.5px] tabular text-muted-foreground">{counts[key]}</span>
            </button>
          ))}
        </div>
        <span className="text-[11px] text-muted-foreground">
          {metrics.resolvedCount} resolved · {metrics.activeCount} active on {corridor.code}
        </span>
      </div>

      {visible.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {visible.map((rec) => (
            <RecommendationCard key={rec.id} rec={rec} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<FlaskConical className="size-5" aria-hidden />}
          title={filter === 'pending' ? 'No pending recovery plans' : `No ${FILTER_LABELS[filter].toLowerCase()} plans`}
          description={
            filter === 'pending'
              ? 'Every open incident on this corridor has been actioned. Run a scenario in the Simulation Lab to draft new recovery options.'
              : 'Switch to another queue filter to see the rest of the plans for this corridor.'
          }
        />
      )}

      {filter === 'pending' && visible.length > 0 ? (
        <div className="flex justify-start">
          <Button variant="outline" onClick={() => dispatch({ type: 'SET_VIEW', view: 'simulation' })}>
            <FlaskConical aria-hidden />
            Stress-test with a simulation
          </Button>
        </div>
      ) : null}
    </div>
  )
}
