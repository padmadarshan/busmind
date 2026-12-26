'use client'

import { BusFront, CircleCheck, Search, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { useNetwork } from '@/lib/busmind/network-context'
import { useBusMind } from '@/lib/busmind/store'
import type { Bus } from '@/lib/busmind/types'
import { busStatusMeta } from '@/lib/busmind/utils'
import { cn } from '@/lib/utils'
import { EmptyState, PageHeader, Panel, RouteChip, SimulatedBadge } from './shared'

type StatusFilter = 'all' | 'on-route' | 'delayed' | 'unavailable'

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All buses' },
  { id: 'on-route', label: 'On route' },
  { id: 'delayed', label: 'Running late' },
  { id: 'unavailable', label: 'Out of service' },
]

function availability(bus: Bus) {
  if (bus.status === 'unavailable') return { label: 'Unavailable', text: 'text-critical', dot: 'bg-critical' }
  if (bus.status === 'delayed') return { label: 'Limited', text: 'text-warning', dot: 'bg-warning' }
  return { label: 'Available', text: 'text-success', dot: 'bg-success' }
}

function occupancyTone(occupancy: number, status: Bus['status']) {
  if (status === 'unavailable') return 'bg-muted-foreground/50'
  if (occupancy >= 85) return 'bg-critical'
  if (occupancy >= 65) return 'bg-warning'
  return 'bg-success'
}

export function FleetView() {
  const { getCorridor } = useNetwork()
  const { state, dispatch } = useBusMind()
  const corridor = getCorridor(state.corridorId)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const corridorBuses = useMemo(
    () => state.buses.filter((bus) => bus.corridorId === corridor.id),
    [corridor.id, state.buses],
  )
  const allBuses = state.buses

  const active = allBuses.filter((bus) => bus.status !== 'unavailable')
  const highOccupancy = active.filter((bus) => bus.occupancy >= 80)

  const counts = useMemo(() => {
    const base: Record<StatusFilter, number> = { all: 0, 'on-route': 0, delayed: 0, unavailable: 0 }
    for (const bus of corridorBuses) {
      base.all += 1
      base[bus.status] += 1
    }
    return base
  }, [corridorBuses])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return corridorBuses
      .filter((bus) => (statusFilter === 'all' ? true : bus.status === statusFilter))
      .filter((bus) =>
        needle ? `${bus.label} ${bus.route} ${corridor.code} ${corridor.name}`.toLowerCase().includes(needle) : true,
      )
      .sort((a, b) => b.occupancy - a.occupancy)
  }, [corridor, corridorBuses, query, statusFilter])

  const tiles = [
    {
      label: 'Total buses',
      value: allBuses.length,
      hint: 'Across the three modelled corridors',
      icon: BusFront,
      tone: 'border-primary/25 bg-primary/10 text-primary',
    },
    {
      label: 'Active buses',
      value: active.length,
      hint: 'On route or running late right now',
      icon: CircleCheck,
      tone: 'border-success/25 bg-success/10 text-success',
    },
    {
      label: 'High occupancy buses',
      value: highOccupancy.length,
      hint: 'At or above 80% load factor',
      icon: BusFront,
      tone: 'border-warning/25 bg-warning/10 text-warning',
    },
    {
      label: 'Out of service',
      value: allBuses.length - active.length,
      hint: 'Unavailable on this corridor or another',
      icon: Wrench,
      tone: 'border-critical/25 bg-critical/10 text-critical',
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Fleet management · ${corridor.code}`}
        title={`Fleet on ${corridor.shortName}`}
        description={`Bus number, current route, occupancy, availability and status for vehicles assigned to ${corridor.name}. Simulated incidents and recovery actions update this register live.`}
        actions={<SimulatedBadge />}
      />

      <section aria-label="Fleet summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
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

      <Panel
        title="Fleet register"
        description={`${corridorBuses.length} buses assigned to ${corridor.name}`}
        bodyClassName="p-0"
      >
        <div className="flex flex-col gap-3 border-b border-border/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter fleet by status">
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={statusFilter === filter.id}
                onClick={() => setStatusFilter(filter.id)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  statusFilter === filter.id
                    ? 'border-primary/50 bg-primary/15 text-foreground'
                    : 'border-border bg-white/[0.02] text-muted-foreground hover:text-foreground',
                )}
              >
                {filter.label}
                <span className="font-mono text-[10.5px] tabular text-muted-foreground">{counts[filter.id]}</span>
              </button>
            ))}
          </div>

          <div className="glass-input flex h-9 w-full items-center gap-2 rounded-xl px-3 sm:w-64">
            <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search bus number or route"
              aria-label="Search fleet by bus number or route"
              className="h-8 border-0 bg-transparent px-0 text-xs shadow-none focus-visible:ring-0"
            />
          </div>
        </div>

        {visible.length > 0 ? (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-border/70 text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th scope="col" className="px-5 py-3 font-medium">Bus number</th>
                  <th scope="col" className="px-4 py-3 font-medium">Current route</th>
                  <th scope="col" className="px-4 py-3 font-medium">Occupancy</th>
                  <th scope="col" className="px-4 py-3 font-medium">Availability</th>
                  <th scope="col" className="px-5 py-3 font-medium">Current status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((bus) => {
                  const status = busStatusMeta(bus.status)
                  const avail = availability(bus)
                  const nextStop = corridor.stops.find((stop) => stop.id === bus.nextStopId)
                  return (
                    <tr key={bus.id} className="border-b border-border/50 last:border-0 hover:bg-white/[0.03]">
                      <td className="px-5 py-3.5">
                        <p className="font-mono text-xs font-semibold tracking-tight text-foreground">{bus.label}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Next stop · {nextStop?.name ?? '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <RouteChip route={bus.route} />
                          <span className="font-mono text-[11px] text-muted-foreground">{corridor.code}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10" aria-hidden>
                            <div
                              className={cn('h-full rounded-full', occupancyTone(bus.occupancy, bus.status))}
                              style={{ width: `${bus.occupancy}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs font-semibold tabular text-foreground">
                            {bus.occupancy}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', avail.text)}>
                          <span className={cn('size-1.5 rounded-full', avail.dot)} aria-hidden />
                          {avail.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={cn('inline-flex h-5 items-center gap-1.5 rounded-full border px-2 text-[11px] font-medium', status.bg, status.text, status.border)}>
                          <span className={cn('size-1.5 rounded-full bg-current')} aria-hidden />
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 sm:p-5">
            <EmptyState
              icon={<BusFront className="size-5" aria-hidden />}
              title="No buses match this view"
              description="Try another status filter or clear the search. Switch the corridor in the top bar to inspect another fleet."
            />
          </div>
        )}
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border px-4 py-3 text-[11px] text-muted-foreground">
        <span>
          Fleet register reflects simulated operations state. Buses taken out of service in the Simulation Lab or restored
          by a recovery plan update here immediately.
        </span>
        <button
          type="button"
          onClick={() => dispatch({ type: 'SET_VIEW', view: 'simulation' })}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          Open Simulation Lab
        </button>
      </div>
    </div>
  )
}
