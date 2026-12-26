'use client'

import {
  ArrowRight,
  BusFront,
  ChartColumn,
  CircleCheck,
  FlaskConical,
  Gauge,
  MessageSquareText,
  Siren,
  Sparkles,
  Timer,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  activeDisruptions,
  computeMetrics,
  corridorDisruptions,
  pendingRecommendations,
  stopCrowd,
} from '@/lib/busmind/analytics'
import { useNetwork } from '@/lib/busmind/network-context'
import { useBusMind } from '@/lib/busmind/store'
import { RISK_ORDER, RISK_META, busStatusMeta, crowdTone, formatNumber } from '@/lib/busmind/utils'
import { cn } from '@/lib/utils'
import { CorridorMap } from './corridor-map'
import { IncidentCard } from './incident-card'
import { RecommendationCard } from './recommendation-card'
import { EmptyState, PageHeader, Panel, RouteChip, SimulatedBadge } from './shared'

function MetricCard({
  label,
  value,
  unit,
  icon: Icon,
  tone,
  children,
}: {
  label: string
  value: string
  unit: string
  icon: LucideIcon
  tone: 'critical' | 'warning' | 'primary' | 'success'
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col rounded-xl glass p-4 transition-colors duration-150 hover:border-primary/35 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        <span
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-lg border',
            tone === 'critical' && 'border-critical/25 bg-critical/10 text-critical',
            tone === 'warning' && 'border-warning/25 bg-warning/10 text-warning',
            tone === 'primary' && 'border-primary/25 bg-primary/10 text-primary',
            tone === 'success' && 'border-success/25 bg-success/10 text-success',
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className="mt-3.5 flex items-baseline gap-1.5">
        <span className="font-mono text-[30px] leading-none font-semibold tracking-tight tabular text-foreground sm:text-[34px]">
          {value}
        </span>
        <span className="text-xs font-medium text-muted-foreground">{unit}</span>
      </p>
      <div className="mt-3.5 text-[11px] leading-relaxed text-muted-foreground">{children}</div>
    </div>
  )
}

export function OverviewView({
  reportedIssues = 0,
  onOpenReports,
}: {
  reportedIssues?: number
  onOpenReports?: () => void
}) {
  const { CORRIDORS, getCorridor } = useNetwork()
  const { state, dispatch } = useBusMind()
  const corridor = getCorridor(state.corridorId)
  const metrics = computeMetrics(state)
  const active = activeDisruptions(state)
  const monitoring = corridorDisruptions(state).filter((item) => item.status === 'monitoring')
  const pending = pendingRecommendations(state)
  const buses = state.buses.filter((bus) => bus.corridorId === corridor.id)
  const activeBuses = state.buses.filter((bus) => bus.status !== 'unavailable')
  const highOccupancyBuses = activeBuses.filter((bus) => bus.occupancy >= 80)
  const maxCorridorDemand = Math.max(
    ...CORRIDORS.map((item) => item.stops.reduce((total, stop) => total + stop.dailyBoardings, 0)),
  )

  const riskCounts = RISK_ORDER.map((risk) => ({
    risk,
    count: active.filter((item) => item.risk === risk).length,
  })).filter((entry) => entry.count > 0)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Corridor overview · ${corridor.code}`}
        title={corridor.name}
        description={corridor.description}
        actions={
          <>
            <SimulatedBadge />
            <Button variant="outline" size="lg" onClick={() => dispatch({ type: 'SET_VIEW', view: 'analytics' })}>
              <ChartColumn aria-hidden />
              Analytics
            </Button>
            <Button size="lg" onClick={() => dispatch({ type: 'SET_VIEW', view: 'simulation' })}>
              <FlaskConical aria-hidden />
              Simulation Lab
            </Button>
          </>
        }
      />

      <section aria-label="Corridor metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Active disruptions"
          value={String(metrics.activeCount)}
          unit="open"
          icon={Siren}
          tone={metrics.activeCount > 0 ? 'critical' : 'success'}
        >
          {riskCounts.length > 0 ? (
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {riskCounts.map((entry) => (
                <span key={entry.risk} className="inline-flex items-center gap-1.5">
                  <span className={cn('size-1.5 rounded-full', RISK_META[entry.risk].dot)} aria-hidden />
                  {entry.count} {RISK_META[entry.risk].label.toLowerCase()}
                </span>
              ))}
            </span>
          ) : (
            <span className="text-success">No active disruptions on this corridor</span>
          )}
          {metrics.monitoringCount > 0 ? (
            <span className="mt-1 block">+{metrics.monitoringCount} under monitoring</span>
          ) : null}
        </MetricCard>

        <MetricCard
          label="Passengers affected"
          value={formatNumber(metrics.paxAffected)}
          unit="riders"
          icon={Users}
          tone="warning"
        >
          <span className="block">
            Estimated across {metrics.atRiskStops} stop{metrics.atRiskStops === 1 ? '' : 's'} on {corridor.code}
          </span>
          <span className="mt-1 block">
            Recovery capacity covers {formatNumber(metrics.pendingActionPax)} riders
          </span>
        </MetricCard>

        <MetricCard
          label="Average waiting time"
          value={metrics.avgWait.toFixed(1)}
          unit="min"
          icon={Timer}
          tone={metrics.waitDelta > 3 ? 'critical' : metrics.waitDelta > 1 ? 'warning' : 'success'}
        >
          <span className="flex items-center gap-1.5">
            <TrendingUp className="size-3.5 text-critical" aria-hidden />
            <span className="font-mono font-medium text-foreground">+{metrics.waitDelta.toFixed(1)} min</span>
            vs {metrics.baselineWait.toFixed(1)} min scheduled
          </span>
          <span className="mt-1 block">Current hour average across all stops on {corridor.code}</span>
        </MetricCard>

        <MetricCard
          label="Recovery actions available"
          value={String(metrics.pendingActions)}
          unit={metrics.pendingActions === 1 ? 'plan ready' : 'plans ready'}
          icon={Sparkles}
          tone="primary"
        >
          <span className="block">AI-drafted, ranked by passenger impact</span>
          <span className="mt-1 block">
            {metrics.pendingActions > 0
              ? `${metrics.resolvedCount} incident${metrics.resolvedCount === 1 ? '' : 's'} resolved this shift`
              : 'Run a simulation to draft new plans'}
          </span>
        </MetricCard>
      </section>

      <section aria-label="Network pulse" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          {
            label: 'Total buses',
            value: state.buses.length,
            hint: 'Across all three corridors',
            icon: BusFront,
            tone: 'border-primary/25 bg-primary/10 text-primary',
          },
          {
            label: 'Active buses',
            value: activeBuses.length,
            hint: 'On route or running late',
            icon: CircleCheck,
            tone: 'border-success/25 bg-success/10 text-success',
          },
          {
            label: 'High occupancy buses',
            value: highOccupancyBuses.length,
            hint: 'At or above 80% load',
            icon: Gauge,
            tone: 'border-warning/25 bg-warning/10 text-warning',
          },
        ].map((tile) => {
          const Icon = tile.icon
          return (
            <div key={tile.label} className="glass rounded-2xl p-4">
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
        <button
          type="button"
          onClick={onOpenReports}
          className="glass glass-hover flex flex-col rounded-2xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Reported passenger issues
            </span>
            <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-info/25 bg-info/10 text-info">
              <MessageSquareText className="size-3.5" aria-hidden />
            </span>
          </span>
          <span className="mt-2.5 font-mono text-2xl leading-none font-semibold tabular text-foreground">
            {reportedIssues}
          </span>
          <span className="mt-2 flex items-center gap-1 text-[11px] text-primary">
            Submitted from passenger portal
            <ArrowRight className="size-3" aria-hidden />
          </span>
        </button>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel
          title="Simulated corridor map"
          description={`${corridor.stops.length} stops · ${corridor.routes.length} routes · ${buses.length} buses tracked`}
          className="lg:col-span-8"
          bodyClassName="p-2 sm:p-2.5"
          action={<SimulatedBadge label="Simulated feed" />}
        >
          <CorridorMap corridorId={corridor.id} className="h-[380px] sm:h-[440px] lg:h-[560px]" />
        </Panel>

        <Panel
          title="Active disruptions"
          description={`Ranked by risk · ${corridor.code}`}
          className="lg:col-span-4"
          bodyClassName="flex flex-col gap-2.5 p-4 sm:p-4"
          action={
            <Button variant="ghost" size="sm" onClick={() => dispatch({ type: 'SET_VIEW', view: 'disruptions' })}>
              View all
              <ArrowRight aria-hidden />
            </Button>
          }
        >
          {active.length === 0 ? (
            <EmptyState
              icon={<CircleCheck className="size-5" aria-hidden />}
              title="Corridor is clear"
              description="No active disruptions on this corridor. Incidents created in the Simulation Lab will appear here."
            />
          ) : (
            <>
              {active.slice(0, 3).map((incident) => (
                <IncidentCard
                  key={incident.id}
                  incident={incident}
                  dense
                  onOpen={(id) => dispatch({ type: 'OPEN_INCIDENT', id })}
                />
              ))}
              {monitoring.length > 0 ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-border px-3 py-2.5">
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="size-1.5 rounded-full bg-warning" aria-hidden />
                    {monitoring.length} incident{monitoring.length === 1 ? '' : 's'} under monitoring
                  </span>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'OPEN_INCIDENT', id: monitoring[0].id })}
                    className="text-[11px] font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Inspect
                  </button>
                </div>
              ) : null}
            </>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel
          title="Recovery recommendations"
          description="AI-drafted plans ready for dispatcher action"
          className="lg:col-span-8"
          bodyClassName="flex flex-col gap-3 p-4 sm:p-5"
          action={
            <Button variant="ghost" size="sm" onClick={() => dispatch({ type: 'SET_VIEW', view: 'recommendations' })}>
              Open queue
              <ArrowRight aria-hidden />
            </Button>
          }
        >
          {pending.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="size-5" aria-hidden />}
              title="No pending recovery plans"
              description="Every open incident on this corridor already has a plan applied or dismissed. Trigger a scenario in the Simulation Lab to draft new options."
            />
          ) : (
            pending.slice(0, 2).map((rec) => <RecommendationCard key={rec.id} rec={rec} />)
          )}
        </Panel>

        <Panel
          title="Fleet watch"
          description={`${buses.length} buses · occupancy and next stop`}
          className="lg:col-span-4"
          bodyClassName="flex flex-col gap-2 p-4 sm:p-4"
        >
          <ul className="flex flex-col gap-2">
            {buses.map((bus) => {
              const meta = busStatusMeta(bus.status)
              const nextStop = corridor.stops.find((stop) => stop.id === bus.nextStopId)
              const dot =
                bus.status === 'on-route' ? 'bg-success' : bus.status === 'delayed' ? 'bg-warning' : 'bg-critical'
              const bar =
                bus.status === 'unavailable'
                  ? 'bg-muted-foreground/50'
                  : bus.occupancy >= 85
                    ? 'bg-critical'
                    : bus.occupancy >= 65
                      ? 'bg-warning'
                      : 'bg-success'
              return (
                <li key={bus.id} className="rounded-lg border border-border/70 glass-inset px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <RouteChip route={bus.route} />
                      <span className="truncate font-mono text-[11px] text-muted-foreground">{bus.label}</span>
                    </span>
                    <span className={cn('inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium', meta.text)}>
                      <span className={cn('size-1.5 rounded-full', dot)} aria-hidden />
                      {meta.label}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <div className={cn('h-full rounded-full', bar)} style={{ width: `${bus.occupancy}%` }} />
                    </div>
                    <span className="w-9 text-right font-mono text-[11px] tabular text-muted-foreground">
                      {bus.occupancy}%
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-[11px] text-muted-foreground">
                    Next stop · {nextStop?.name ?? '—'}
                  </p>
                </li>
              )
            })}
          </ul>
          <p className="mt-1 flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2.5 text-[11px] text-muted-foreground">
            <BusFront className="size-3.5 shrink-0" aria-hidden />
            Peak crowd: {crowdTone(Math.max(...corridor.stops.map((stop) => stop.crowd))).label.toLowerCase()} at{' '}
            {[...corridor.stops].sort((a, b) => b.crowd - a.crowd)[0].name}
          </p>
        </Panel>
      </div>

      <Panel
        title="Corridor demand overview"
        description="Daily boardings, active buses and open incidents across the modelled network"
        bodyClassName="grid gap-3 p-4 sm:grid-cols-3"
      >
        {CORRIDORS.map((item) => {
          const demand = item.stops.reduce((total, stop) => total + stop.dailyBoardings, 0)
          const share = Math.round((demand / maxCorridorDemand) * 100)
          const busesOnCorridor = state.buses.filter(
            (bus) => bus.corridorId === item.id && bus.status !== 'unavailable',
          ).length
          const openIncidents = state.disruptions.filter(
            (incident) => incident.corridorId === item.id && incident.status !== 'resolved',
          ).length
          const avgCrowd = Math.round(
            item.stops.reduce((total, stop) => total + stopCrowd(state, stop), 0) / item.stops.length,
          )
          const focused = item.id === corridor.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => dispatch({ type: 'SET_CORRIDOR', corridorId: item.id })}
              aria-pressed={focused}
              className={cn(
                'flex flex-col rounded-xl border px-4 py-3.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                focused ? 'border-primary/35 bg-primary/[0.07]' : 'glass-inset hover:border-primary/25',
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-primary">{item.code}</span>
                <span className="text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  {focused ? 'Focused' : 'Focus →'}
                </span>
              </span>
              <span className="mt-1.5 text-sm font-medium text-foreground">{item.shortName}</span>
              <span className="mt-2 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-semibold tabular text-foreground">
                  {formatNumber(demand)}
                </span>
                <span className="text-[11px] text-muted-foreground">daily boardings</span>
              </span>
              <span className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
                <span className="block h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
              </span>
              <span className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                <span>{busesOnCorridor} active buses</span>
                <span>{openIncidents} open incidents</span>
                <span>avg crowd {avgCrowd}%</span>
              </span>
            </button>
          )
        })}
      </Panel>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 glass rounded-xl px-4 py-3 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <FlaskConical className="size-3.5" aria-hidden />
          Stops and routes come from the BMTC GTFS demo dataset in Supabase; operating figures are simulated for {corridor.code}. Nothing on this dashboard is a live BMTC feed.
        </span>
        <span className="ml-auto hidden items-center gap-1.5 font-mono sm:inline-flex">
          Sample window · 06:00–15:10 IST · {corridor.routes.join(' / ')}
        </span>
      </div>
    </div>
  )
}
