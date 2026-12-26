'use client'

import { BarChart3, TrendingUp } from 'lucide-react'
import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as ChartTip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  buildCrowdSeries,
  buildDisruptionsByCorridor,
  buildRecoveryPerformance,
  buildWaitingSeries,
  computeMetrics,
  stopCrowd,
} from '@/lib/busmind/analytics'
import { useNetwork } from '@/lib/busmind/network-context'
import { useBusMind } from '@/lib/busmind/store'
import { RISK_ORDER, formatNumber } from '@/lib/busmind/utils'
import { cn } from '@/lib/utils'
import { AXIS_TICK, ChartTooltip, GRID_STROKE, LegendDot } from './charts'
import { PageHeader, Panel, SimulatedBadge } from './shared'

export function AnalyticsView() {
  const { CORRIDORS, getCorridor } = useNetwork()
  const { state } = useBusMind()
  const corridor = getCorridor(state.corridorId)
  const metrics = computeMetrics(state)

  const waiting = useMemo(() => buildWaitingSeries(state), [state])
  const crowd = useMemo(() => buildCrowdSeries(state), [state])
  const byCorridor = useMemo(() => buildDisruptionsByCorridor(state), [state])
  const recovery = useMemo(() => buildRecoveryPerformance(state), [state])
  const busyStops = useMemo(
    () =>
      corridor.stops
        .map((stop) => ({ stop, crowd: stopCrowd(state, stop), boardings: stop.dailyBoardings }))
        .sort((a, b) => b.crowd - a.crowd)
        .slice(0, 6),
    [corridor, state],
  )

  const corridorCode = useMemo(() => {
    const lookup: Record<string, string> = {}
    for (const item of CORRIDORS) lookup[item.code] = `${item.code} · ${item.shortName}`
    return lookup
  }, [])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Corridor analytics · ${corridor.code}`}
        title="Corridor performance analytics"
        description={`Waiting time and crowd growth follow ${corridor.name}. Disruption load compares all three modelled corridors, and recovery performance reflects every plan applied in this session.`}
        actions={<SimulatedBadge />}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel
          title="Passenger waiting time"
          description={`Average wait per hour · ${metrics.avgWait.toFixed(1)} min now vs ${metrics.baselineWait.toFixed(1)} min scheduled`}
          className="min-w-0 lg:col-span-7"
          action={
            <div className="hidden flex-wrap items-center gap-3 sm:flex">
              <LegendDot color="#36b88a" label="With disruptions" />
              <LegendDot color="#7f9d8f" label="Scheduled" dashed />
            </div>
          }
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={waiting} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="hour" tick={AXIS_TICK} tickLine={false} axisLine={false} tickMargin={10} minTickGap={24} />
                <YAxis
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  tickFormatter={(value: number) => `${value}m`}
                  domain={[0, 'auto']}
                />
                <ChartTip
                  content={<ChartTooltip unit=" min" />}
                  cursor={{ stroke: '#36b88a', strokeWidth: 1, strokeDasharray: '3 4' }}
                />
                <ReferenceLine x="15:00" stroke="#5bc0eb" strokeDasharray="4 4" strokeOpacity={0.7} />
                <Line
                  type="monotone"
                  dataKey="scheduled"
                  name="Scheduled"
                  stroke="#7f9d8f"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                  activeDot={{ r: 3.5, strokeWidth: 0 }}
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  name="With disruptions"
                  stroke="#36b88a"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Teal marker shows the current hour. Disruption pressure is applied across the day using the corridor&apos;s
            peak profile.
          </p>
        </Panel>

        <Panel
          title="Crowd growth over time"
          description="Corridor occupancy index · last 2 hours"
          className="min-w-0 lg:col-span-5"
          action={
            <div className="hidden flex-wrap items-center gap-3 sm:flex">
              <LegendDot color="#5bc0eb" label="Crowd index" />
              <LegendDot color="#e6706b" label="Heavy 80%" dashed />
            </div>
          }
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={crowd} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="crowdFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5bc0eb" stopOpacity={0.38} />
                    <stop offset="100%" stopColor="#5bc0eb" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="time" tick={AXIS_TICK} tickLine={false} axisLine={false} tickMargin={10} minTickGap={28} />
                <YAxis
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  width={46}
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(value: number) => `${value}%`}
                />
                <ChartTip content={<ChartTooltip unit="%" />} cursor={{ stroke: '#5bc0eb', strokeWidth: 1 }} />
                <ReferenceLine y={80} stroke="#e6706b" strokeDasharray="4 4" strokeOpacity={0.75} />
                <Area
                  type="monotone"
                  dataKey="crowd"
                  name="Crowd index"
                  stroke="#5bc0eb"
                  strokeWidth={2.5}
                  fill="url(#crowdFill)"
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Combines stop-level crowd readings with injected demand spikes from the Simulation Lab.
          </p>
        </Panel>

        <Panel
          title="Disruptions by corridor"
          description="Open incidents by risk level across the modelled network"
          className="min-w-0 lg:col-span-5"
          action={
            <div className="hidden flex-wrap items-center gap-2.5 sm:flex">
              {RISK_ORDER.map((risk) => (
                <LegendDot
                  key={risk}
                  color={
                    risk === 'critical' ? '#e6706b' : risk === 'high' ? '#e6b85c' : risk === 'medium' ? '#5bc0eb' : '#8fa69b'
                  }
                  label={risk === 'critical' ? 'Critical' : risk === 'high' ? 'High' : risk === 'medium' ? 'Medium' : 'Low'}
                />
              ))}
            </div>
          }
        >
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCorridor} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="code" tick={AXIS_TICK} tickLine={false} axisLine={false} tickMargin={10} />
                <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} allowDecimals={false} />
                <ChartTip
                  content={<ChartTooltip labelFormatter={(label) => corridorCode[String(label)] ?? String(label)} />}
                  cursor={{ fill: 'rgba(59, 140, 255, 0.06)' }}
                />
                <Bar dataKey="critical" name="Critical" stackId="risk" fill="#e6706b" barSize={40} />
                <Bar dataKey="high" name="High" stackId="risk" fill="#e6b85c" barSize={40} />
                <Bar dataKey="medium" name="Medium" stackId="risk" fill="#5bc0eb" barSize={40} />
                <Bar dataKey="low" name="Low" stackId="risk" fill="#8fa69b" barSize={40} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 grid grid-cols-3 gap-2 border-t border-border/70 pt-3">
            {byCorridor.map((item) => (
              <li
                key={item.code}
                className={
                  item.code === corridor.code
                    ? 'rounded-lg border border-primary/30 bg-primary/[0.07] px-2.5 py-2'
                    : 'rounded-lg border border-border/70 px-2.5 py-2'
                }
              >
                <p className="font-mono text-[10.5px] text-muted-foreground">{item.code}</p>
                <p className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-mono text-base font-semibold tabular text-foreground">{item.total}</span>
                  <span className="truncate text-[11px] text-muted-foreground">{item.corridor}</span>
                </p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Recovery performance"
          description="Waiting time saved per applied recovery action"
          className="min-w-0 lg:col-span-7"
        >
          <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border">
            <div className="glass-inset px-3 py-2.5">
              <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Actions applied</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold tabular text-foreground">
                {recovery.actionsApplied}
              </dd>
            </div>
            <div className="glass-inset px-3 py-2.5">
              <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Passengers restored</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold tabular text-foreground">
                {formatNumber(recovery.passengersRestored)}
              </dd>
            </div>
            <div className="glass-inset px-3 py-2.5">
              <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Avg time saved</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold tabular text-success">
                {recovery.avgMinutesSaved.toFixed(1)} min
              </dd>
            </div>
          </dl>

          <div className="mt-4 h-[248px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={recovery.chart} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 4 }}>
                <CartesianGrid stroke={GRID_STROKE} strokeDasharray="3 4" horizontal={false} />
                <XAxis
                  type="number"
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value: number) => `${value}m`}
                  domain={[0, 'auto']}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={136}
                  tick={{ fill: '#dcebe4', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <ChartTip
                  content={<ChartTooltip unit=" min" />}
                  cursor={{ fill: 'rgba(59, 140, 255, 0.06)' }}
                />
                <Bar dataKey="minutesSaved" name="Minutes saved" fill="#36b88a" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <TrendingUp className="size-3.5" aria-hidden />
            Applying plans in the recovery queue adds them to this chart in real time.
          </p>
        </Panel>
      </div>

      <Panel
        title="Busiest stops"
        description={`Top stops on ${corridor.name} by crowd index and daily boardings`}
        className="min-w-0"
      >
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {busyStops.map(({ stop, crowd, boardings }) => (
            <li key={stop.id} className="glass-inset rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium text-foreground">{stop.name}</p>
                <span className="font-mono text-xs font-semibold tabular text-foreground">{crowd}%</span>
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
                <div
                  className={cn('h-full rounded-full', crowd >= 80 ? 'bg-critical' : crowd >= 60 ? 'bg-warning' : 'bg-success')}
                  style={{ width: `${crowd}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                {crowd >= 80 ? 'High crowd' : crowd >= 60 ? 'Medium crowd' : 'Low crowd'} ·{' '}
                {formatNumber(boardings)} daily boardings
              </p>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="flex items-start gap-2 rounded-xl border border-dashed border-border px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
        <BarChart3 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        All series are generated from the BusMind demo dataset and recompute from the same simulated state as the map,
        incident list and recovery recommendations.
      </div>
    </div>
  )
}
