'use client'

import { ArrowUpRight, Gauge, TriangleAlert, Users } from 'lucide-react'
import { useMemo } from 'react'
import { stopCrowd } from '@/lib/busmind/analytics'
import { useNetwork } from '@/lib/busmind/network-context'
import { useBusMind } from '@/lib/busmind/store'
import type { Corridor, Disruption, Stop } from '@/lib/busmind/types'
import { formatNumber } from '@/lib/busmind/utils'
import { cn } from '@/lib/utils'
import { CorridorMap } from './corridor-map'
import { EmptyState, PageHeader, Panel, RouteChip, SimulatedBadge } from './shared'

function crowdLevel(crowd: number) {
  if (crowd >= 80) {
    return { label: 'High', text: 'text-critical', bg: 'bg-critical/10', border: 'border-critical/30', dot: 'bg-critical', bar: 'bg-critical' }
  }
  if (crowd >= 60) {
    return { label: 'Medium', text: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/30', dot: 'bg-warning', bar: 'bg-warning' }
  }
  return { label: 'Low', text: 'text-success', bg: 'bg-success/10', border: 'border-success/25', dot: 'bg-success', bar: 'bg-success' }
}

function openIncidentAt(disruptions: Disruption[], corridorId: string, stopId: string) {
  return disruptions.find(
    (item) => item.corridorId === corridorId && item.stopId === stopId && item.status !== 'resolved',
  )
}

function LevelBadge({ crowd }: { crowd: number }) {
  const level = crowdLevel(crowd)
  return (
    <span className={cn('inline-flex h-5 items-center gap-1.5 rounded-full border px-2 text-[11px] font-medium', level.bg, level.text, level.border)}>
      <span className={cn('size-1.5 rounded-full', level.dot)} aria-hidden />
      {level.label}
    </span>
  )
}

export function CrowdView() {
  const { CORRIDORS, getCorridor } = useNetwork()
  const { state, dispatch } = useBusMind()
  const corridor = getCorridor(state.corridorId)

  const corridorStops = useMemo(
    () =>
      corridor.stops
        .map((stop) => {
          const crowd = stopCrowd(state, stop)
          return {
            stop,
            crowd,
            level: crowdLevel(crowd),
            incident: openIncidentAt(state.disruptions, corridor.id, stop.id),
          }
        })
        .sort((a, b) => b.crowd - a.crowd),
    [corridor, state],
  )

  const highCount = corridorStops.filter((item) => item.crowd >= 80).length
  const mediumCount = corridorStops.filter((item) => item.crowd >= 60 && item.crowd < 80).length
  const lowCount = corridorStops.filter((item) => item.crowd < 60).length

  const mismatches = useMemo(() => {
    return CORRIDORS.flatMap((item) =>
      item.stops
        .map((stop) => {
          const crowd = stopCrowd(state, stop)
          const incident = openIncidentAt(state.disruptions, item.id, stop.id)
          return { corridor: item, stop, crowd, incident }
        })
        .filter((entry) => (entry.crowd >= 75 && Boolean(entry.incident)) || entry.crowd >= 88),
    ).sort((a, b) => b.crowd - a.crowd)
  }, [state])

  const tiles = [
    {
      label: 'High crowd stops',
      value: highCount,
      hint: 'At or above 80% crowd index',
      icon: TriangleAlert,
      tone: 'border-critical/25 bg-critical/10 text-critical',
    },
    {
      label: 'Medium crowd stops',
      value: mediumCount,
      hint: 'Between 60% and 79%',
      icon: Users,
      tone: 'border-warning/25 bg-warning/10 text-warning',
    },
    {
      label: 'Low crowd stops',
      value: lowCount,
      hint: 'Below 60% on this corridor',
      icon: Gauge,
      tone: 'border-success/25 bg-success/10 text-success',
    },
    {
      label: 'Demand–supply mismatches',
      value: mismatches.length,
      hint: 'Across all corridors right now',
      icon: TriangleAlert,
      tone: 'border-primary/25 bg-primary/10 text-primary',
    },
  ]

  function openIncident(corridorId: string, incidentId: string) {
    dispatch({ type: 'SET_CORRIDOR', corridorId })
    dispatch({ type: 'OPEN_INCIDENT', id: incidentId })
  }

  function focusCorridor(next: Corridor) {
    if (next.id !== state.corridorId) dispatch({ type: 'SET_CORRIDOR', corridorId: next.id })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Crowd monitoring · ${corridor.code}`}
        title={`Crowd levels on ${corridor.shortName}`}
        description={`Stop-by-stop crowd index for ${corridor.name}. High crowd paired with an active service gap is highlighted as a demand–supply mismatch.`}
        actions={<SimulatedBadge />}
      />

      <section aria-label="Crowd summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((tile) => {
          const Icon = tile.icon
          return (
            <div key={tile.label} className="glass glass-hover rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{tile.label}</p>
                <span className={cn('grid size-7 shrink-0 place-items-center rounded-lg border', tile.tone)}>
                  <Icon className="size-3.5" aria-hidden />
                </span>
              </div>
              <p className="mt-2.5 font-mono text-2xl leading-none font-semibold tabular text-foreground">{tile.value}</p>
              <p className="mt-2 text-[11px] text-muted-foreground">{tile.hint}</p>
            </div>
          )
        })}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel
          title="Crowd density map"
          description={`${corridor.stops.length} stops · circle size and colour follow the crowd index`}
          className="min-w-0 lg:col-span-8"
          bodyClassName="p-2 sm:p-2.5"
        >
          <CorridorMap corridorId={corridor.id} className="h-[360px] lg:h-[420px]" />
        </Panel>

        <Panel
          title="Demand–supply mismatches"
          description="High crowd where supply looks tight"
          className="min-w-0 lg:col-span-4"
          bodyClassName="flex flex-col gap-2.5 p-4"
        >
          {mismatches.length === 0 ? (
            <EmptyState
              icon={<Gauge className="size-5" aria-hidden />}
              title="Supply matches demand"
              description="No stop currently combines high crowd with an active service gap."
            />
          ) : (
            mismatches.map((entry) => (
              <div key={`${entry.corridor.id}-${entry.stop.id}`} className="glass-inset rounded-xl p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{entry.stop.name}</p>
                    <p className="mt-0.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                      {entry.corridor.code} · {entry.corridor.shortName}
                    </p>
                  </div>
                  <span className={cn('inline-flex h-5 shrink-0 items-center rounded-full border px-2 font-mono text-[11px] font-semibold', crowdLevel(entry.crowd).bg, crowdLevel(entry.crowd).text, crowdLevel(entry.crowd).border)}>
                    {entry.crowd}%
                  </span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                  {entry.incident
                    ? `Service gap of ${entry.incident.gapMin} min on ${entry.incident.route} is compounding the crowd.`
                    : 'Crowd index is above 88% — extra capacity may be needed.'}
                </p>
                {entry.incident ? (
                  <button
                    type="button"
                    onClick={() => openIncident(entry.corridor.id, entry.incident!.id)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    View incident
                    <ArrowUpRight className="size-3" aria-hidden />
                  </button>
                ) : null}
              </div>
            ))
          )}
        </Panel>
      </div>

      <Panel
        title="Crowd by stop"
        description={`${corridor.name} · sorted by crowd index`}
        bodyClassName="p-0"
      >
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-border/70 text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                <th scope="col" className="px-5 py-3 font-medium">Stop</th>
                <th scope="col" className="px-4 py-3 font-medium">Crowd index</th>
                <th scope="col" className="px-4 py-3 font-medium">Level</th>
                <th scope="col" className="px-4 py-3 font-medium">Daily boardings</th>
                <th scope="col" className="px-5 py-3 font-medium">Current supply</th>
              </tr>
            </thead>
            <tbody>
              {corridorStops.map(({ stop, crowd, level, incident }) => (
                <tr key={stop.id} className="border-b border-border/50 last:border-0 hover:bg-white/[0.03]">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-foreground">{stop.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{stop.landmark ?? corridor.shortName}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10" aria-hidden>
                        <div className={cn('h-full rounded-full', level.bar)} style={{ width: `${crowd}%` }} />
                      </div>
                      <span className="font-mono text-xs font-semibold tabular text-foreground">{crowd}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <LevelBadge crowd={crowd} />
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular text-foreground">
                    {formatNumber(stop.dailyBoardings)}
                  </td>
                  <td className="px-5 py-3.5">
                    {incident ? (
                      <span className="inline-flex flex-wrap items-center gap-1.5 text-[11px] text-warning">
                        <RouteChip route={incident.route} />
                        {incident.gapMin} min gap · {incident.status}
                      </span>
                    ) : (
                      <span className="text-[11px] text-success">Normal service</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title="All corridors at a glance"
        description="Crowd index along each modelled corridor · select a corridor to focus the views above"
        bodyClassName="flex flex-col gap-3 p-4"
      >
        {CORRIDORS.map((item) => {
          const levels = item.stops.map((stop: Stop) => ({ stop, crowd: stopCrowd(state, stop) }))
          const high = levels.filter((entry) => entry.crowd >= 80).length
          const medium = levels.filter((entry) => entry.crowd >= 60 && entry.crowd < 80).length
          const active = item.id === corridor.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => focusCorridor(item)}
              aria-pressed={active}
              className={cn(
                'flex w-full flex-col gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex-row lg:items-center',
                active ? 'border-primary/35 bg-primary/[0.07]' : 'glass-inset hover:border-primary/25',
              )}
            >
              <span className="flex w-full shrink-0 items-center gap-2.5 lg:w-56">
                <span className="font-mono text-xs font-semibold text-primary">{item.code}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-foreground">{item.shortName}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">{item.name}</span>
                </span>
              </span>
              <span className="flex flex-1 flex-wrap items-center gap-1.5" aria-hidden>
                {levels.map(({ stop, crowd }) => {
                  const level = crowdLevel(crowd)
                  return (
                    <span
                      key={stop.id}
                      title={`${stop.name} · ${crowd}% · ${level.label}`}
                      className={cn('inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[10px] font-medium', level.bg, level.text, level.border)}
                    >
                      <span className={cn('size-1.5 rounded-full', level.dot)} />
                      {crowd}%
                    </span>
                  )
                })}
              </span>
              <span className="flex shrink-0 items-center gap-3 text-[11px] text-muted-foreground">
                <span className="text-critical">{high} high</span>
                <span className="text-warning">{medium} medium</span>
                {active ? (
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-primary">
                    Focused
                  </span>
                ) : (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-primary">
                    Focus →
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </Panel>
    </div>
  )
}
