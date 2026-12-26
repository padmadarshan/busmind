import {
  CROWD_SHAPE,
  HOUR_WEIGHT,
  SERVICE_HOURS,
} from './data'
import { findCorridor } from './network'
import type { BusMindState, Disruption, Recommendation, RiskLevel, Stop } from './types'
import { DEMO_CLOCK_MIN, RISK_META, formatClock } from './utils'

export interface CorridorMetrics {
  activeCount: number
  criticalCount: number
  highCount: number
  mediumCount: number
  lowCount: number
  monitoringCount: number
  resolvedCount: number
  paxAffected: number
  avgWait: number
  baselineWait: number
  waitDelta: number
  pendingActions: number
  pendingActionPax: number
  atRiskStops: number
  extraBuses: number
}

export function corridorDisruptions(state: BusMindState, corridorId: string = state.corridorId) {
  return state.disruptions.filter((item) => item.corridorId === corridorId)
}

export function corridorRecommendations(state: BusMindState, corridorId: string = state.corridorId) {
  return state.recommendations.filter((item) => item.corridorId === corridorId)
}

export function activeDisruptions(state: BusMindState, corridorId: string = state.corridorId) {
  return corridorDisruptions(state, corridorId)
    .filter((item) => item.status === 'active')
    .sort((a, b) => RISK_META[b.risk].weight - RISK_META[a.risk].weight || b.passengersAffected - a.passengersAffected)
}

export function pendingRecommendations(state: BusMindState, corridorId: string = state.corridorId) {
  const openIds = new Set(
    state.disruptions
      .filter((item) => item.corridorId === corridorId && item.status !== 'resolved')
      .map((item) => item.id),
  )
  return corridorRecommendations(state, corridorId)
    .filter((item) => item.status === 'pending' && openIds.has(item.disruptionId))
    .sort((a, b) => b.impactPassengers - a.impactPassengers)
}

export function allCorridorRecommendations(state: BusMindState, corridorId: string = state.corridorId) {
  return corridorRecommendations(state, corridorId).sort((a, b) => {
    if (a.status === b.status) return 0
    if (a.status === 'pending') return -1
    if (b.status === 'pending') return 1
    if (a.status === 'accepted') return -1
    return 1
  })
}

export function waitPressure(disruptions: Disruption[]) {
  return disruptions
    .filter((item) => item.status === 'active')
    .reduce((total, item) => {
      const raw = item.gapMin * 0.1 + item.headwayMin * 0.015
      return total + raw * RISK_META[item.risk].weight
    }, 0)
}

export function stopCrowd(state: BusMindState, stop: Stop) {
  const corridor = state.corridors.find((item) => item.stops.some((candidate) => candidate.id === stop.id))
  const extraBuses = corridor ? (state.allocation[corridor.id] ?? 0) : 0
  return Math.max(8, Math.min(100, Math.round(stop.crowd + (state.crowdBoost[stop.id] ?? 0) - extraBuses * 3)))
}

export function allocationWaitRelief(state: BusMindState, corridorId: string) {
  return (state.allocation[corridorId] ?? 0) * 0.85
}

export function computeMetrics(state: BusMindState, corridorId: string = state.corridorId): CorridorMetrics {
  const corridor = findCorridor(state.corridors, corridorId)
  const disruptions = corridorDisruptions(state, corridorId)
  const active = disruptions.filter((item) => item.status === 'active')
  const open = disruptions.filter((item) => item.status !== 'resolved')
  const pressure = waitPressure(active)
  const extraBuses = state.allocation[corridorId] ?? 0
  const avgWait = Math.round(Math.max(corridor.baseWaitMin * 0.6, corridor.baseWaitMin + pressure - extraBuses * 0.85) * 10) / 10
  const pending = pendingRecommendations(state, corridorId)
  const stops = new Set(open.map((item) => item.stopId))

  const countRisk = (risk: RiskLevel) => active.filter((item) => item.risk === risk).length

  return {
    activeCount: active.length,
    criticalCount: countRisk('critical'),
    highCount: countRisk('high'),
    mediumCount: countRisk('medium'),
    lowCount: countRisk('low'),
    monitoringCount: disruptions.filter((item) => item.status === 'monitoring').length,
    resolvedCount: disruptions.filter((item) => item.status === 'resolved').length,
    paxAffected: open.reduce((total, item) => total + item.passengersAffected, 0),
    avgWait,
    baselineWait: corridor.baseWaitMin,
    waitDelta: Math.round((avgWait - corridor.baseWaitMin) * 10) / 10,
    pendingActions: pending.length,
    pendingActionPax: pending.reduce((total, item) => total + item.impactPassengers, 0),
    atRiskStops: stops.size,
    extraBuses,
  }
}

export interface WaitingPoint {
  hour: string
  scheduled: number
  actual: number
}

export function buildWaitingSeries(state: BusMindState, corridorId: string = state.corridorId): WaitingPoint[] {
  const corridor = findCorridor(state.corridors, corridorId)
  const lift = waitPressure(corridorDisruptions(state, corridorId))
  const relief = allocationWaitRelief(state, corridorId)
  return SERVICE_HOURS.map((hour, index) => {
    const scheduled = corridor.schedule[index]
    const actual = Math.round(Math.max(scheduled * 0.72, scheduled + lift * HOUR_WEIGHT[index] - relief) * 10) / 10
    return {
      hour: `${String(hour).padStart(2, '0')}:00`,
      scheduled,
      actual,
    }
  })
}

export interface CrowdPoint {
  time: string
  crowd: number
}

export function buildCrowdSeries(state: BusMindState, corridorId: string = state.corridorId): CrowdPoint[] {
  const corridor = findCorridor(state.corridors, corridorId)
  const averageCrowd = corridor.stops.reduce((total, stop) => total + stop.crowd, 0) / corridor.stops.length
  const lift = waitPressure(corridorDisruptions(state, corridorId))
  const boost = corridor.stops.reduce((total, stop) => total + (state.crowdBoost[stop.id] ?? 0), 0)
  const runs = state.simulations.filter((run) => run.corridorId === corridorId && run.scenarioId !== 'extra-buses').length
  const relief = (state.allocation[corridorId] ?? 0) * 3.2
  const scale = averageCrowd / 60

  return CROWD_SHAPE.map((base, index) => {
    const tailFactor = index >= 8 ? 1 : 0.35
    const value =
      base * scale +
      lift * 0.8 * (0.55 + 0.45 * (index / (CROWD_SHAPE.length - 1))) +
      boost * 0.16 * tailFactor +
      runs * 2.4 * tailFactor -
      relief
    return {
      time: formatClock(DEMO_CLOCK_MIN - 120 + index * 10),
      crowd: Math.max(5, Math.min(100, Math.round(value))),
    }
  })
}

export interface CorridorLoadPoint {
  code: string
  corridor: string
  critical: number
  high: number
  medium: number
  low: number
  total: number
}

export function buildDisruptionsByCorridor(state: BusMindState): CorridorLoadPoint[] {
  return state.corridors.map((corridor) => {
    const open = state.disruptions.filter((item) => item.corridorId === corridor.id && item.status !== 'resolved')
    const point: CorridorLoadPoint = {
      code: corridor.code,
      corridor: corridor.shortName,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      total: open.length,
    }
    for (const item of open) point[item.risk] += 1
    return point
  })
}

export interface RecoveryPerformance {
  chart: { label: string; minutesSaved: number; passengersRestored: number }[]
  actionsApplied: number
  passengersRestored: number
  avgMinutesSaved: number
}

export function buildRecoveryPerformance(state: BusMindState): RecoveryPerformance {
  const history = state.recoveryHistory
  const recent = history.slice(0, 6).reverse()
  const actionsApplied = history.length
  const passengersRestored = history.reduce((total, item) => total + item.passengersRestored, 0)
  const avgMinutesSaved =
    actionsApplied === 0
      ? 0
      : Math.round((history.reduce((total, item) => total + item.minutesSaved, 0) / actionsApplied) * 10) / 10

  return {
    chart: recent.map((item) => ({
      label: item.label,
      minutesSaved: item.minutesSaved,
      passengersRestored: item.passengersRestored,
    })),
    actionsApplied,
    passengersRestored,
    avgMinutesSaved,
  }
}

export function recommendationsForDisruption(
  state: BusMindState,
  disruptionId: string,
): Recommendation[] {
  return state.recommendations.filter((item) => item.disruptionId === disruptionId)
}
