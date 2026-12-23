'use client'

import {
  ArrowRight,
  BellRing,
  BusFront,
  Clock,
  FlaskConical,
  Footprints,
  MapPin,
  Search,
  TriangleAlert,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getCorridor } from '@/lib/busmind/data'
import {
  PASSENGER_DEMO_CLOCK,
  nearbyStops,
  occupancyBand,
  passengerAlerts,
  routeArrivals,
  routeBadgeTone,
  routeHeadway,
} from '@/lib/passenger/data'
import { RISK_META } from '@/lib/busmind/utils'
import { cn } from '@/lib/utils'
import { PassengerMap } from './passenger-map'
import type { PassengerView } from './passenger-shell'

const QUICK_SEARCHES = ['401-AK', 'Yelahanka', 'Jakkur']

export function HomeView({
  displayName,
  isGuest,
  corridorId,
  onSearch,
  onOpenRoute,
  onNavigate,
}: {
  displayName: string
  isGuest: boolean
  corridorId: string
  onSearch: (query: string) => void
  onOpenRoute: (route: string, corridorId?: string) => void
  onNavigate: (view: PassengerView) => void
}) {
  const [query, setQuery] = useState('')
  const corridor = getCorridor(corridorId)

  const routes = useMemo(
    () =>
      corridor.routes.map((route, index) => ({
        route,
        index,
        headway: routeHeadway(route),
        arrivals: routeArrivals(corridor, route),
      })),
    [corridor],
  )
  const nearby = useMemo(() => nearbyStops(corridor, 4), [corridor])
  const alerts = useMemo(() => passengerAlerts(corridorId).slice(0, 3), [corridorId])

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSearch(query.trim())
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="glass-strong relative overflow-hidden rounded-[28px] p-5 sm:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(520px_320px_at_100%_0%,rgba(36,168,121,0.16),transparent_65%)]"
        />
        <div className="relative">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
            Tuesday · {PASSENGER_DEMO_CLOCK} · {corridor.code} {corridor.shortName}
          </p>
          <h1 className="mt-2 text-[26px] leading-tight font-semibold tracking-tight text-foreground text-balance sm:text-[34px]">
            Good afternoon, {displayName}.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            {isGuest
              ? 'You are browsing as a guest. Search a bus number, route or stop to see what is arriving next — or sign in to track the reports you send.'
              : 'Search a bus number, route or stop to see what is arriving next on your corridor.'}
          </p>

          <form onSubmit={submitSearch} className="mt-5 flex flex-col gap-2.5 sm:flex-row" role="search">
            <div className="glass-input flex flex-1 items-center gap-2 rounded-xl px-3.5">
              <Search className="size-4 shrink-0 text-primary" aria-hidden />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Try “401-AK”, “Yelahanka” or “Jakkur”"
                aria-label="Search bus number, route or destination"
                className="h-12 border-0 bg-transparent px-0 text-[15px] shadow-none focus-visible:ring-0"
              />
            </div>
            <Button type="submit" className="h-12 rounded-xl px-6 text-sm font-semibold emerald-glow">
              <Search aria-hidden />
              Search buses
            </Button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Popular right now
            </span>
            {QUICK_SEARCHES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onSearch(item)}
                className="glass glass-hover inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-foreground"
              >
                {item}
                <ArrowRight className="size-3 text-primary" aria-hidden />
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-12">
        <section className="glass rounded-[24px] p-5 sm:p-6 lg:col-span-8" aria-labelledby="arrivals-heading">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="arrivals-heading" className="text-lg font-semibold tracking-tight text-foreground">
                Upcoming bus arrivals
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Next buses on {corridor.name} · simulated schedule
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-white/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              <FlaskConical className="size-3" aria-hidden />
              Simulated
            </span>
          </div>

          <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {routes.map(({ route, index, headway, arrivals }) => {
              const next = arrivals[0]
              const following = arrivals[1]
              const band = occupancyBand(next?.occupancy ?? 0)
              const nextStop = corridor.stops.find((stop) => stop.id === next?.bus.nextStopId)
              return (
                <li key={route} className="glass glass-hover flex flex-col rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'inline-flex h-6 items-center rounded-lg border px-2 font-mono text-[11.5px] font-semibold',
                        routeBadgeTone(index),
                      )}
                    >
                      {route}
                    </span>
                    <span className="text-[11px] text-muted-foreground">Every ~{headway} min</span>
                  </div>

                  {next ? (
                    <>
                      <div className="mt-3 flex items-end justify-between gap-2">
                        <p className="font-mono text-[30px] leading-none font-semibold tracking-tight tabular text-foreground">
                          {next.etaMin}
                          <span className="ml-1 font-sans text-xs font-medium text-muted-foreground">min</span>
                        </p>
                        <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold', band.chip)}>
                          {band.label}
                        </span>
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <BusFront className="size-3.5 shrink-0 text-primary" aria-hidden />
                        Towards {corridor.name.split('→').pop()?.trim()}
                      </p>
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>Occupancy · {next.occupancy}%</span>
                          <span className="font-mono">{next.bus.label}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-primary/10" aria-hidden>
                          <div className={cn('h-full rounded-full', band.bar)} style={{ width: `${next.occupancy}%` }} />
                        </div>
                      </div>
                      <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <MapPin className="size-3 shrink-0" aria-hidden />
                        <span className="truncate">Next stop · {nextStop?.name ?? 'En route'}</span>
                      </p>
                      {following ? (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Following bus in {following.etaMin} min · {following.occupancy}% full
                        </p>
                      ) : null}
                    </>
                  ) : (
                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                      No buses are currently tracked on this route.
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenRoute(route, corridor.id)}
                    className="mt-3 inline-flex items-center gap-1.5 self-start text-xs font-semibold text-primary outline-none transition-colors hover:text-primary/80 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Route details
                    <ArrowRight className="size-3.5" aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="glass rounded-[24px] p-5 sm:p-6 lg:col-span-4" aria-labelledby="nearby-heading">
          <h2 id="nearby-heading" className="text-lg font-semibold tracking-tight text-foreground">
            Nearby bus stops
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Closest stops to your location</p>

          <ul className="mt-4 flex flex-col gap-2.5">
            {nearby.map((item) => (
              <li key={item.stop.id}>
                <button
                  type="button"
                  onClick={() => onSearch(item.stop.name)}
                  aria-label={`Find buses near ${item.stop.name}`}
                  className="glass-inset glass-hover flex w-full items-start gap-3 rounded-2xl p-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <MapPin className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-foreground">{item.stop.name}</span>
                      <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{item.distanceKm} km</span>
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Footprints className="size-3" aria-hidden />
                        {item.walkMin} min walk
                      </span>
                      <span className={cn('inline-flex items-center gap-1 font-medium', item.crowdToneText)}>
                        <span className={cn('size-1.5 rounded-full', item.crowdToneBar)} aria-hidden />
                        {item.crowdLabel} · {item.crowd}%
                      </span>
                    </span>
                    <span className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-foreground/80">
                      <Clock className="size-3 text-primary" aria-hidden />
                      Next {item.nextRoute} in {item.nextEtaMin ?? '—'} min
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-12">
        <section className="glass rounded-[24px] p-3 sm:p-4 lg:col-span-8" aria-labelledby="map-heading">
          <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-1.5 pb-3">
            <div>
              <h2 id="map-heading" className="text-lg font-semibold tracking-tight text-foreground">
                Stops around {corridor.shortName}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {corridor.stops.length} stops · {corridor.routes.length} routes · tap a stop for crowd level
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('routes')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary outline-none transition-colors hover:text-primary/80 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Routes &amp; stops
              <ArrowRight className="size-3.5" aria-hidden />
            </button>
          </div>
          <PassengerMap corridorId={corridorId} className="h-[300px] sm:h-[350px]" />
        </section>

        <section className="glass rounded-[24px] p-5 sm:p-6 lg:col-span-4" aria-labelledby="alerts-heading">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-primary/10 text-primary">
              <BellRing className="size-4" aria-hidden />
            </span>
            <div>
              <h2 id="alerts-heading" className="text-lg font-semibold tracking-tight text-foreground">
                Service alerts
              </h2>
              <p className="text-xs text-muted-foreground">Corridor {corridor.code} · simulated incidents</p>
            </div>
          </div>

          {alerts.length > 0 ? (
            <ul className="mt-4 flex flex-col gap-2.5">
              {alerts.map((alert) => {
                const meta = RISK_META[alert.risk]
                return (
                  <li key={alert.id} className="glass-inset rounded-2xl p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={cn('size-1.5 rounded-full', meta.dot)} aria-hidden />
                        <span className="font-mono text-[11.5px] font-semibold text-foreground">{alert.route}</span>
                        <span className={cn('text-[10.5px] font-semibold uppercase tracking-[0.1em]', meta.text)}>
                          {meta.label}
                        </span>
                      </span>
                      <span className="font-mono text-[10.5px] text-muted-foreground">{alert.at}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium leading-snug text-foreground text-pretty">{alert.title}</p>
                    <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                      <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                      <span>
                        {alert.stopName} · {alert.detail}
                      </span>
                    </p>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mt-4 rounded-2xl border border-success/20 bg-success/5 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              No disruptions are being reported on this corridor right now.
            </p>
          )}

          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            Alerts are simulated over the BMTC GTFS demo dataset for this hackathon build — not a live transit feed.
          </p>
        </section>
      </div>
    </div>
  )
}
