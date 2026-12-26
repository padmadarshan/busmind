'use client'

import { ArrowRight, BusFront, Database, FlaskConical, Loader2, MapPin, Search, SearchX, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { searchGtfsDirectory } from '@/app/actions/gtfs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  buildRouteRecords,
  occupancyBand,
  routeHeadway,
  searchRouteRecords,
} from '@/lib/passenger/data'
import { useNetwork } from '@/lib/busmind/network-context'
import { cn } from '@/lib/utils'


export function FindBusesView({
  initialQuery,
  corridorId,
  onOpenRoute,
}: {
  initialQuery: string
  corridorId: string
  onOpenRoute: (route: string, corridorId?: string) => void
}) {
  const { snapshot, getCorridor } = useNetwork()
  const corridor = getCorridor(corridorId)
  const suggestions = [...corridor.routes, ...corridor.stops.slice(0, 2).map(stop => stop.name)]
  const [query, setQuery] = useState(initialQuery)

  const totalRoutes = useMemo(() => buildRouteRecords(snapshot).length, [snapshot])
  const results = useMemo(() => {
    const records = searchRouteRecords(snapshot, query)
    return [...records].sort((a, b) => {
      const aHome = a.corridor.id === corridorId ? 0 : 1
      const bHome = b.corridor.id === corridorId ? 0 : 1
      return aHome - bHome
    })
  }, [corridorId, query, snapshot])

  const trimmed = query.trim()
  const directoryQuery = trimmed.length >= 2 ? trimmed : ''

  const {
    data: directory,
    error: directoryError,
    isLoading: directoryLoading,
  } = useSWR(
    directoryQuery ? ['gtfs-directory', directoryQuery] : null,
    async () => {
      const response = await searchGtfsDirectory(directoryQuery)
      if (!response.ok) throw new Error(response.error)
      return response.result
    },
    { keepPreviousData: true },
  )

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">Find buses</p>
          <h1 className="mt-1.5 text-[26px] leading-tight font-semibold tracking-tight text-foreground text-balance sm:text-[32px]">
            Find the next bus for you
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground text-pretty">
            Search by bus number, route or destination. We&apos;ll show estimated arrival, how full the bus is and
            alternative routes on the same corridor.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/15 bg-white/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          <FlaskConical className="size-3" aria-hidden />
          Simulated arrivals
        </span>
      </header>

      <section className="glass-strong rounded-[24px] p-4 sm:p-5" aria-label="Search buses">
        <form onSubmit={submit} role="search" className="flex flex-col gap-2.5 sm:flex-row">
          <div className="glass-input flex flex-1 items-center gap-2 rounded-xl px-3.5">
            <Search className="size-4 shrink-0 text-primary" aria-hidden />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Bus number, route or destination (e.g. ${corridor.routes[0]})`}
              aria-label="Search by bus number, route or destination"
              className="h-12 border-0 bg-transparent px-0 text-[15px] shadow-none focus-visible:ring-0"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-primary/10 hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>
          <Button type="submit" className="h-12 rounded-xl px-6 text-sm font-semibold emerald-glow">
            <Search aria-hidden />
            Search
          </Button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Try</span>
          {suggestions.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setQuery(item)}
              className="glass glass-hover inline-flex h-7 items-center rounded-full px-3 text-xs font-medium text-foreground"
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p aria-live="polite">
          Showing <span className="font-semibold text-foreground">{results.length}</span> of{' '}
          <span className="font-semibold text-foreground">{totalRoutes}</span> routes
          {trimmed ? (
            <>
              {' '}
              for <span className="font-medium text-foreground">“{trimmed}”</span>
            </>
          ) : (
            ' across all corridors'
          )}
        </p>
        {trimmed ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Clear search
          </button>
        ) : null}
      </div>

      {results.length > 0 ? (
        <ul className="grid gap-4 xl:grid-cols-2">
          {results.map((record) => {
            const next = record.arrivals[0]
            const following = record.arrivals[1]
            const band = occupancyBand(next?.occupancy ?? 0)
            const nextStop = record.stops.find((stop) => stop.id === next?.bus.nextStopId)
            return (
              <li key={record.id} className="glass glass-hover flex flex-col rounded-[24px] p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-7 items-center rounded-lg bg-primary px-2.5 font-mono text-sm font-semibold text-primary-foreground">
                        {record.route}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-white/60 px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                        {record.corridor.code} · {record.corridor.shortName}
                      </span>
                    </div>
                    <h2 className="mt-2.5 text-base font-semibold leading-snug text-foreground text-pretty">
                      {record.from} <span className="text-muted-foreground">→</span> {record.to}
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {record.stops.length} stops · every ~{routeHeadway(snapshot, record.route)} min
                    </p>
                  </div>
                  {next ? (
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-[30px] leading-none font-semibold tracking-tight tabular text-foreground">
                        {next.etaMin}
                        <span className="ml-1 font-sans text-xs font-medium text-muted-foreground">min</span>
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">estimated arrival</p>
                    </div>
                  ) : null}
                </div>

                {next ? (
                  <div className="glass-inset mt-4 rounded-2xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                        <BusFront className="size-4 text-primary" aria-hidden />
                        Bus {next.bus.label}
                        <span className="text-xs font-normal text-muted-foreground">
                          ({next.bus.status === 'delayed' ? 'running late' : 'on route'})
                        </span>
                      </span>
                      <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold', band.chip)}>
                        {band.label} · {next.occupancy}%
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary/10" aria-hidden>
                      <div className={cn('h-full rounded-full', band.bar)} style={{ width: `${next.occupancy}%` }} />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-3 shrink-0" aria-hidden />
                        Next stop · {nextStop?.name ?? 'En route'}
                      </span>
                      {following ? (
                        <span>
                          Next after that in {following.etaMin} min · {following.occupancy}% full
                        </span>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <p className="glass-inset mt-4 rounded-2xl p-4 text-xs leading-relaxed text-muted-foreground">
                    No buses are currently tracked on this route. Check the other routes on {record.corridor.code} for
                    the next best option.
                  </p>
                )}

                {record.alternatives.length > 0 ? (
                  <div className="mt-4">
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      Alternative routes on {record.corridor.code}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {record.alternatives.map((alt) => (
                        <button
                          key={alt.route}
                          type="button"
                          onClick={() => setQuery(alt.route)}
                          className="glass-inset inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-white/70"
                        >
                          <span className="font-mono font-semibold text-primary">{alt.route}</span>
                          <span className="text-muted-foreground">~{alt.headwayMin} min</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 pt-4">
                  <p className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                    <MapPin className="size-3 shrink-0" aria-hidden />
                    <span className="truncate">{record.corridor.name}</span>
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-lg"
                    onClick={() => onOpenRoute(record.route, record.corridor.id)}
                  >
                    View route &amp; stops
                    <ArrowRight aria-hidden />
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="glass flex flex-col items-center rounded-[24px] px-6 py-12 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <SearchX className="size-5" aria-hidden />
          </span>
          <h2 className="mt-3 text-base font-semibold text-foreground">
            {trimmed ? `No buses match “${trimmed}”` : 'No buses to show'}
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
            Try a bus number, a stop name or a destination.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {suggestions.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setQuery(item)}
                className="glass glass-hover inline-flex h-8 items-center rounded-full px-3.5 text-xs font-medium text-foreground"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      {directoryQuery ? (
        <section className="glass rounded-[24px] p-5" aria-label="BMTC directory results">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-primary">
                BMTC GTFS dataset · Supabase
              </p>
              <h2 className="mt-1 text-base font-semibold text-foreground text-balance">
                Wider BMTC directory for “{directoryQuery}”
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground text-pretty">
                Real routes and stops from the BMTC GTFS feed stored in Supabase. These are network directory matches,
                not live arrivals.
              </p>
            </div>
            <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-primary/15 bg-white/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              <Database className="size-3" aria-hidden />
              {snapshot.dataset.totalStops.toLocaleString('en-IN')} stops · {snapshot.dataset.totalRoutes.toLocaleString('en-IN')} routes
            </span>
          </div>

          {directoryLoading && !directory ? (
            <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
              Searching the BMTC directory…
            </p>
          ) : directoryError ? (
            <p className="mt-4 text-xs text-muted-foreground">The BMTC directory could not be searched right now.</p>
          ) : directory && directory.routes.length + directory.stops.length > 0 ? (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {directory.routes.length > 0 ? (
                <div>
                  <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Routes</h3>
                  <ul className="mt-2 flex flex-col gap-2">
                    {directory.routes.map((route) => (
                      <li key={route.id} className="glass-inset flex items-start gap-2.5 rounded-xl px-3 py-2.5">
                        <span className="mt-0.5 inline-flex h-6 min-w-8 shrink-0 items-center justify-center rounded-md bg-primary px-1.5 font-mono text-xs font-semibold text-primary-foreground">
                          {route.code}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs leading-snug font-semibold text-foreground">{route.title}</span>
                          <span className="mt-0.5 block text-[11px] text-muted-foreground">{route.subtitle}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {directory.stops.length > 0 ? (
                <div>
                  <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Stops</h3>
                  <ul className="mt-2 flex flex-col gap-2">
                    {directory.stops.map((stop) => (
                      <li key={stop.id} className="glass-inset flex items-start gap-2.5 rounded-xl px-3 py-2.5">
                        <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
                        <span className="min-w-0">
                          <span className="block text-xs leading-snug font-semibold text-foreground">{stop.title}</span>
                          <span className="mt-0.5 block font-mono text-[10.5px] text-muted-foreground">
                            Stop {stop.code || '—'} · {stop.lat.toFixed(4)}, {stop.lng.toFixed(4)}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="mt-4 text-xs text-muted-foreground">
              No extra routes or stops in the BMTC directory match “{directoryQuery}”.
            </p>
          )}
        </section>
      ) : null}
    </div>
  )
}
