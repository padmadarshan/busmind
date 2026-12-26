'use client'

import {
  ArrowRight,
  ArrowUpRight,
  BusFront,
  CalendarX,
  CheckCircle2,
  FlaskConical,
  Minus,
  Play,
  Plus,
  RotateCcw,
  TrendingDown,
  Users,
  Wrench,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { computeMetrics, stopCrowd } from '@/lib/busmind/analytics'
import { SCENARIOS } from '@/lib/busmind/data'
import { useNetwork } from '@/lib/busmind/network-context'
import { useBusMind } from '@/lib/busmind/store'
import { createInitialState } from '@/lib/busmind/reducer'
import type { Recommendation, ScenarioId } from '@/lib/busmind/types'
import { formatNumber } from '@/lib/busmind/utils'
import { cn } from '@/lib/utils'
import { EmptyState, FeasibilityBadge, PageHeader, Panel, SimulatedBadge } from './shared'

const SCENARIO_STYLE: Record<ScenarioId, { icon: typeof Wrench; tile: string }> = {
  breakdown: { icon: Wrench, tile: 'border-critical/25 bg-critical/10 text-critical' },
  'missed-service': { icon: CalendarX, tile: 'border-warning/25 bg-warning/10 text-warning' },
  'demand-surge': { icon: Users, tile: 'border-success/25 bg-success/10 text-success' },
  'bus-unavailable': { icon: BusFront, tile: 'border-primary/25 bg-primary/10 text-primary' },
  'extra-buses': { icon: BusFront, tile: 'border-primary/25 bg-primary/10 text-primary' },
}

function deltaLabel(current: number, baseline: number, digits = 0) {
  const diff = current - baseline
  if (Math.abs(diff) < (digits === 0 ? 0.5 : 0.05)) return 'At seeded baseline'
  const formatted = Math.abs(diff).toFixed(digits)
  return `${diff > 0 ? '+' : '−'}${formatted} vs seeded baseline`
}

export function SimulationView() {
  const { getCorridor, snapshot } = useNetwork()
  const { state, dispatch } = useBusMind()
  const corridor = getCorridor(state.corridorId)
  const metrics = computeMetrics(state)
  const baseline = useMemo(() => computeMetrics(createInitialState(snapshot), state.corridorId), [state.corridorId, snapshot])
  const runs = state.simulations.filter((run) => run.corridorId === corridor.id)
  const [allocBuses, setAllocBuses] = useState(1)
  const existingAllocation = state.allocation[corridor.id] ?? 0
  const currentCrowd = Math.round(
    corridor.stops.reduce((total, stop) => total + stopCrowd(state, stop), 0) / corridor.stops.length,
  )
  const projectedWait = Math.round(Math.max(corridor.baseWaitMin * 0.6, metrics.avgWait - allocBuses * 0.85) * 10) / 10
  const projectedCrowd = Math.max(5, currentCrowd - allocBuses * 3)
  const waitSaved = Math.round((metrics.avgWait - projectedWait) * 10) / 10

  const tiles = [
    {
      label: 'Active disruptions',
      value: String(metrics.activeCount),
      delta: deltaLabel(metrics.activeCount, baseline.activeCount),
      tone: metrics.activeCount > baseline.activeCount ? 'text-critical' : 'text-muted-foreground',
    },
    {
      label: 'Passengers affected',
      value: formatNumber(metrics.paxAffected),
      delta: deltaLabel(metrics.paxAffected, baseline.paxAffected),
      tone: metrics.paxAffected > baseline.paxAffected ? 'text-warning' : 'text-muted-foreground',
    },
    {
      label: 'Average wait',
      value: `${metrics.avgWait.toFixed(1)} min`,
      delta: deltaLabel(metrics.avgWait, baseline.avgWait, 1),
      tone: metrics.avgWait > baseline.avgWait ? 'text-critical' : 'text-muted-foreground',
    },
    {
      label: 'Recovery actions',
      value: String(metrics.pendingActions),
      delta: deltaLabel(metrics.pendingActions, baseline.pendingActions),
      tone: metrics.pendingActions > baseline.pendingActions ? 'text-primary' : 'text-muted-foreground',
    },
  ]

  function runScenario(scenarioId: ScenarioId) {
    const scenario = SCENARIOS.find((item) => item.id === scenarioId)
    dispatch({ type: 'RUN_SIMULATION', scenarioId })
    toast.success(`${scenario?.title ?? 'Scenario'} injected`, {
      description: `New disruption and 2 recovery options added to ${corridor.code}. Metrics and alerts updated.`,
    })
  }

  function acceptPlan(rec: Recommendation) {
    dispatch({ type: 'ACCEPT_RECOMMENDATION', id: rec.id })
    toast.success(`${rec.shortLabel} applied`, {
      description: `${formatNumber(rec.impactPassengers)} passengers restored · average wait down ${rec.waitSavedMin.toFixed(1)} min`,
    })
  }

  function runAllocation() {
    const count = allocBuses
    dispatch({ type: 'RUN_ALLOCATION', buses: count })
    toast.success('Allocation scenario added', {
      description: `${count} simulated ${count === 1 ? 'bus' : 'buses'} added to ${corridor.code}. Current and simulated figures are compared above.`,
    })
  }

  function resetDemo() {
    dispatch({ type: 'RESET_DEMO' })
    toast('Demo data reset', {
      description: 'Every corridor is back to the seeded sample dataset, including recovery history.',
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Simulation Lab"
        title="Stress-test this corridor"
        description={`Inject a disruption into ${corridor.code} · ${corridor.name} and watch detection, passenger impact, recovery recommendations and analytics recompute from the same model. Scenarios are deterministic and fully simulated.`}
        actions={
          <>
            <SimulatedBadge />
            <Button variant="outline" size="lg" onClick={resetDemo}>
              <RotateCcw aria-hidden />
              Reset demo data
            </Button>
          </>
        }
      />

      <section aria-label="Live corridor state" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-xl glass p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{tile.label}</p>
            <p className="mt-2.5 font-mono text-2xl leading-none font-semibold tabular text-foreground">{tile.value}</p>
            <p className={cn('mt-2 text-[11px]', tile.tone)}>{tile.delta}</p>
          </div>
        ))}
      </section>

      <Panel
        title="Extra bus allocation planner"
        description={`Test adding buses on ${corridor.code} · compare current and simulated operations`}
        bodyClassName="grid gap-4 p-4 sm:p-5 lg:grid-cols-12 lg:items-center"
      >
        <div className="lg:col-span-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Additional buses to test
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="icon"
              className="size-9 rounded-xl"
              onClick={() => setAllocBuses((value) => Math.max(1, value - 1))}
              disabled={allocBuses <= 1}
              aria-label="Test one fewer bus"
            >
              <Minus aria-hidden />
            </Button>
            <span className="min-w-10 text-center font-mono text-3xl leading-none font-semibold tabular text-foreground">
              {allocBuses}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-9 rounded-xl"
              onClick={() => setAllocBuses((value) => Math.min(4, value + 1))}
              disabled={allocBuses >= 4}
              aria-label="Test one more bus"
            >
              <Plus aria-hidden />
            </Button>
            <span className="text-xs text-muted-foreground">
              {allocBuses === 1 ? 'extra bus' : 'extra buses'} on {corridor.code}
            </span>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            {existingAllocation > 0
              ? `${existingAllocation} extra bus${existingAllocation === 1 ? '' : 'es'} already simulated on ${corridor.code}. `
              : ''}
            Each simulated bus reduces modelled waiting time by about 0.85 min and the crowd index by roughly 3 points.
          </p>
        </div>

        <div className="lg:col-span-7">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="glass-inset rounded-2xl p-4">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Average waiting time
              </p>
              <p className="mt-2 flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-base text-muted-foreground line-through decoration-muted-foreground/40">
                  {metrics.avgWait.toFixed(1)}
                </span>
                <ArrowRight className="size-3.5 text-primary" aria-hidden />
                <span className="font-mono text-2xl font-semibold tabular text-foreground">
                  {projectedWait.toFixed(1)}
                  <span className="ml-1 font-sans text-xs font-medium text-muted-foreground">min</span>
                </span>
              </p>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-success">
                <TrendingDown className="size-3.5" aria-hidden />
                {waitSaved > 0 ? `−${waitSaved.toFixed(1)} min simulated` : 'No change simulated'}
              </p>
            </div>
            <div className="glass-inset rounded-2xl p-4">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Corridor crowd index
              </p>
              <p className="mt-2 flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-base text-muted-foreground line-through decoration-muted-foreground/40">
                  {currentCrowd}%
                </span>
                <ArrowRight className="size-3.5 text-primary" aria-hidden />
                <span className="font-mono text-2xl font-semibold tabular text-foreground">{projectedCrowd}%</span>
              </p>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-success">
                <TrendingDown className="size-3.5" aria-hidden />
                −{Math.max(0, currentCrowd - projectedCrowd)} points simulated
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button size="sm" onClick={runAllocation}>
              <Play aria-hidden />
              Run allocation simulation
            </Button>
            <span className="text-[11px] leading-relaxed text-muted-foreground">
              Clearly labelled simulated result. The run is added to the log below and updates live metrics.
            </span>
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel
          title="Scenario library"
          description={`Runs inject into ${corridor.code} · ${corridor.name}`}
          className="lg:col-span-5"
          bodyClassName="flex flex-col gap-3 p-4"
        >
          {SCENARIOS.map((scenario) => {
            const style = SCENARIO_STYLE[scenario.id]
            const Icon = style.icon
            return (
              <article
                key={scenario.id}
                className="flex flex-col rounded-xl border border-border glass-inset p-4 transition-colors hover:border-primary/35"
              >
                <div className="flex items-start gap-3">
                  <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg border', style.tile)}>
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium tracking-tight text-foreground">{scenario.title}</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">{scenario.tagline}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground text-pretty">{scenario.description}</p>
                <ul className="mt-3 flex flex-col gap-1.5">
                  {scenario.impacts.map((impact) => (
                    <li key={impact} className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
                      <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary" aria-hidden />
                      {impact}
                    </li>
                  ))}
                </ul>
                <Button size="sm" className="mt-4 w-full sm:w-fit" onClick={() => runScenario(scenario.id)}>
                  <Play aria-hidden />
                  Run simulation
                </Button>
              </article>
            )
          })}
        </Panel>

        <Panel
          title="Simulation log"
          description={
            runs.length > 0
              ? `${runs.length} run${runs.length === 1 ? '' : 's'} on ${corridor.code} · newest first`
              : `No runs yet on ${corridor.code}`
          }
          className="min-w-0 lg:col-span-7"
          bodyClassName="flex flex-col gap-3 p-4"
        >
          {runs.length === 0 ? (
            <EmptyState
              icon={<FlaskConical className="size-5" aria-hidden />}
              title="Nothing simulated yet"
              description="Pick a scenario on the left. The dashboard will add the incident, update the metrics on the Overview, and draft two recovery options for dispatch."
            />
          ) : (
            <ol className="flex flex-col gap-3">
              {runs.map((run) => {
                const style = SCENARIO_STYLE[run.scenarioId]
                const Icon = style.icon
                const incident = state.disruptions.find((item) => item.id === run.disruptionId)
                const recs = run.recommendationIds
                  .map((id) => state.recommendations.find((item) => item.id === id))
                  .filter((item): item is Recommendation => Boolean(item))
                const incidentOpen = Boolean(incident && incident.status !== 'resolved')
                return (
                  <li key={run.id} className="rounded-xl border border-border glass-inset p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className={cn('mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border', style.tile)}>
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium leading-snug text-foreground text-pretty">{run.title}</p>
                          <p className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">
                            {run.at} IST · {corridor.code} · {run.effects.length} effects
                          </p>
                        </div>
                      </div>
                      {run.disruptionId ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => dispatch({ type: 'OPEN_INCIDENT', id: run.disruptionId })}
                        >
                          View incident
                          <ArrowUpRight aria-hidden />
                        </Button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-primary">
                          Simulated allocation
                        </span>
                      )}
                    </div>

                    <ul className="mt-3 flex flex-col gap-1.5">
                      {run.effects.map((effect) => (
                        <li key={effect} className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                          <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary" aria-hidden />
                          {effect}
                        </li>
                      ))}
                    </ul>

                    {recs.length > 0 ? (
                      <div className="mt-3.5 border-t border-border/70 pt-3">
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                          Recovery options drafted
                        </p>
                        <ul className="mt-2 flex flex-col gap-2">
                          {recs.map((rec) => {
                            const canApply = rec.status === 'pending' && incidentOpen
                            return (
                              <li
                                key={rec.id}
                                className="flex flex-col gap-2 rounded-lg border border-border/70 bg-card px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="min-w-0">
                                  <p className="flex flex-wrap items-center gap-1.5 text-xs font-medium leading-snug text-foreground">
                                    <FeasibilityBadge feasibility={rec.feasibility} />
                                    <span className="text-pretty">{rec.action}</span>
                                  </p>
                                  <p className="mt-1 text-[11px] text-muted-foreground">
                                    {formatNumber(rec.impactPassengers)} passengers · −{rec.waitSavedMin.toFixed(1)} min wait
                                    · ETA {rec.etaMin} min · {rec.confidence}% confidence
                                  </p>
                                </div>
                                {canApply ? (
                                  <Button size="sm" className="shrink-0" onClick={() => acceptPlan(rec)}>
                                    <CheckCircle2 aria-hidden />
                                    Apply plan
                                  </Button>
                                ) : (
                                  <span className="shrink-0 text-[11px] text-muted-foreground">
                                    {rec.status === 'accepted'
                                      ? `Applied at ${rec.acceptedAt}`
                                      : rec.status === 'dismissed'
                                        ? rec.dismissedReason ?? 'Dismissed'
                                        : 'Incident closed — no action needed'}
                                  </span>
                                )}
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ol>
          )}
          <p className="rounded-lg border border-dashed border-border px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
            Each run advances the simulated clock by one minute and keeps its incident, recovery plans and alerts in the
            dashboard state until you reset the demo data.
          </p>
        </Panel>
      </div>
    </div>
  )
}
