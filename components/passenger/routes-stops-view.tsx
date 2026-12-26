'use client'

import { ArrowRight, BusFront, Clock, FlaskConical, MapPin, Route as RouteIcon, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useNetwork } from '@/lib/busmind/network-context'
import { crowdTone } from '@/lib/busmind/utils'
import {
  buildRouteRecords,
  occupancyBand,
  routeBadgeTone,
  routeHeadway,
} from '@/lib/passenger/data'
import { cn } from '@/lib/utils'

export function RoutesStopsView({
  corridorId,
  initialRoute,
  onOpenFind,
}: {
  corridorId: string
  initialRoute: string | null
  onOpenFind: (query: string) => void
}) {
  const { getCorridor, snapshot } = useNetwork()
  const corridor = getCorridor(corridorId)
  const [selected, setSelected] = useState<string>(
    initialRoute && corridor.routes.includes(initialRoute) ? initialRoute : corridor.routes[0],
  )

  const activeRoute = corridor.routes.includes(selected) ? selected : corridor.routes[0]
  const records = useMemo(() => buildRouteRecords(snapshot).filter((item) => item.corridor.id === corridor.id), [corridor.id, snapshot])
  const record = records.find((item) => item.route === activeRoute) ?? records[0]
  const nextStopIds = useMemo(() => new Set(record.arrivals.map((arrival) => arrival.bus.nextStopId)), [record.arrivals])

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
            Routes &amp; stops · {corridor.code}
          </p>
          <h1 className="mt-1.5 text-[26px] leading-tight font-semibold tracking-tight text-foreground text-balance sm:text-[32px]">
            {corridor.name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground text-pretty">
            {corridor.description} Pick a demo route to see its corridor stops, simulated buses and the next stop each bus is
            approaching.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/15 bg-white/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          <FlaskConical className="size-3" aria-hidden />
          Simulated data
        </span>
      </header>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="glass h-fit rounded-[24px] p-4 sm:p-5 lg:col-span-4" aria-labelledby="routes-heading">
          <h2 id="routes-heading" className="text-base font-semibold tracking-tight text-foreground">
            Routes on this corridor
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{corridor.routes.length} routes · tap to switch</p>

          <ul className="mt-4 flex flex-col gap-2.5">
            {records.map((item, index) => {
              const active = item.route === activeRoute
              const next = item.arrivals[0]
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(item.route)}
                    aria-pressed={active}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active
                        ? 'border-primary/35 bg-white/80 shadow-[0_16px_34px_-24px_rgba(13,107,80,0.6)]'
                        : 'glass-inset hover:border-primary/25 hover:bg-white/65',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex h-8 w-14 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-semibold',
                        routeBadgeTone(index),
                      )}
                    >
                      {item.route}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-foreground">
                        {item.from} → {item.to}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-muted-foreground">
                        {item.stops.length} stops · every ~{routeHeadway(snapshot, item.route)} min
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      {next ? (
                        <>
                          <span className="block font-mono text-base font-semibold tabular text-foreground">
                            {next.etaMin} min
                          </span>
                          <span className="block text-[10px] uppercase tracking-[0.1em] text-muted-foreground">next</span>
                        </>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">No bus</span>
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="glass-inset mt-5 rounded-2xl p-4">
            <p className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <RouteIcon className="size-4 text-primary" aria-hidden />
              Not sure which way to go?
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Search by destination to compare routes across all three corridors.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 rounded-lg"
              onClick={() => onOpenFind(corridor.shortName)}
            >
              Find buses by destination
              <ArrowRight aria-hidden />
            </Button>
          </div>
        </section>

        <section className="glass rounded-[24px] p-5 sm:p-6 lg:col-span-8" aria-labelledby="route-detail-heading">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-8 items-center rounded-xl bg-primary px-3 font-mono text-sm font-semibold text-primary-foreground">
                  {record.route}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-white/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  <Clock className="size-3" aria-hidden />
                  Every ~{routeHeadway(snapshot, record.route)} min
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-white/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  <MapPin className="size-3" aria-hidden />
                  {record.stops.length} stops
                </span>
              </div>
              <h2 id="route-detail-heading" className="mt-3 text-xl font-semibold tracking-tight text-foreground text-balance sm:text-2xl">
                {record.from} <span className="font-normal text-muted-foreground">→</span> {record.to}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {record.corridor.name} · {record.corridor.code}
              </p>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold',
                record.buses.length > 0
                  ? 'border-success/25 bg-success/10 text-success'
                  : 'border-border bg-muted text-muted-foreground',
              )}
            >
              <BusFront className="size-3.5" aria-hidden />
              {record.buses.filter((bus) => bus.status !== 'unavailable').length} bus
              {record.buses.filter((bus) => bus.status !== 'unavailable').length === 1 ? '' : 'es'} on this route
            </span>
          </div>

          <div className="mt-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Buses to watch for
            </h3>
            {record.arrivals.length > 0 ? (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {record.arrivals.map((arrival) => {
                  const band = occupancyBand(arrival.occupancy)
                  const nextStop = record.stops.find((stop) => stop.id === arrival.bus.nextStopId)
                  return (
                    <li key={arrival.bus.id} className="glass-inset rounded-2xl p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                          <BusFront className="size-4 text-primary" aria-hidden />
                          {arrival.etaMin} min away
                        </span>
                        <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold', band.chip)}>
                          {band.label}
                        </span>
                      </div>
                      <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">{arrival.bus.label}</p>
                      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-primary/10" aria-hidden>
                        <div className={cn('h-full rounded-full', band.bar)} style={{ width: `${arrival.occupancy}%` }} />
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <MapPin className="size-3 shrink-0" aria-hidden />
                          <span className="truncate">Next stop · {nextStop?.name ?? 'En route'}</span>
                        </span>
                        <span className="shrink-0 font-mono">{arrival.occupancy}% full</span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="glass-inset mt-3 rounded-2xl p-4 text-xs leading-relaxed text-muted-foreground">
                No buses are currently tracked on this route. Nearby routes on {record.corridor.code} may still be
                running.
              </p>
            )}
          </div>

          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Stops in order
              </h3>
              <span className="text-[11px] text-muted-foreground">Highlighted stop = a bus is approaching it now</span>
            </div>

            <ol className="mt-4">
              {record.stops.map((stop, index) => {
                const approaching = nextStopIds.has(stop.id)
                const tone = crowdTone(stop.crowd)
                const isFirst = index === 0
                const isLast = index === record.stops.length - 1
                return (
                  <li key={stop.id} className="flex gap-3.5">
                    <div className="flex w-6 shrink-0 flex-col items-center">
                      <span
                        className={cn(
                          'relative z-10 grid size-5 place-items-center rounded-full border-2',
                          approaching
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-primary/35 bg-white text-primary',
                        )}
                        aria-hidden
                      >
                        <span className={cn('size-1.5 rounded-full', approaching ? 'bg-white' : 'bg-primary/60')} />
                      </span>
                      {!isLast ? <span className="h-full w-0.5 flex-1 bg-primary/15" aria-hidden /> : null}
                    </div>
                    <div
                      className={cn(
                        'mb-2.5 flex flex-1 flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-3',
                        approaching
                          ? 'border-primary/30 bg-white/75 shadow-[0_14px_30px_-24px_rgba(13,107,80,0.55)]'
                          : 'border-transparent bg-white/35',
                        isLast && 'mb-0',
                      )}
                    >
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                          {stop.name}
                          {isFirst ? (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-primary">
                              Origin
                            </span>
                          ) : null}
                          {isLast ? (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-primary">
                              Terminus
                            </span>
                          ) : null}
                          {approaching ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-primary-foreground">
                              <span className="bm-live-dot" aria-hidden />
                              Next stop
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Stop {index + 1} of {record.stops.length}
                          {stop.landmark ? ` · ${stop.landmark}` : ''}
                        </p>
                      </div>
                      <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium', tone.text)}>
                        <Users className="size-3.5" aria-hidden />
                        {tone.label} crowd · {stop.crowd}%
                      </span>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>
      </div>
    </div>
  )
}
