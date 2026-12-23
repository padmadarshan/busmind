'use client'

import {
  createContext,
  useContext,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import {
  DEFAULT_CORRIDOR_ID,
  getCorridor,
  getScenario,
  seedAlerts,
  seedBuses,
  seedDisruptions,
  seedRecommendations,
  seedRecoveryHistory,
  seedReports,
} from './data'
import type {
  Alert,
  BusMindState,
  Disruption,
  Recommendation,
  ScenarioId,
  Settings,
  SimulationRun,
  ViewId,
} from './types'
import { DEMO_CLOCK_MIN, RISK_META, formatClock } from './utils'

export type Action =
  | { type: 'SET_VIEW'; view: ViewId }
  | { type: 'SET_CORRIDOR'; corridorId: string }
  | { type: 'OPEN_INCIDENT'; id: string }
  | { type: 'CLOSE_INCIDENT' }
  | { type: 'ACCEPT_RECOMMENDATION'; id: string }
  | { type: 'COMPLETE_RECOMMENDATION'; id: string }
  | { type: 'DISMISS_RECOMMENDATION'; id: string }
  | { type: 'RUN_ALLOCATION'; buses: number }
  | { type: 'RUN_SIMULATION'; scenarioId: ScenarioId }
  | { type: 'SET_REPORT_STATUS'; id: string; status: 'corroborated' | 'dismissed' }
  | { type: 'MARK_ALERTS_READ' }
  | { type: 'MARK_ALERT_READ'; id: string }
  | { type: 'SET_SETTING'; key: keyof Settings; value: boolean }
  | { type: 'RESET_DEMO' }

export function createInitialState(): BusMindState {
  return {
    view: 'overview',
    corridorId: DEFAULT_CORRIDOR_ID,
    disruptions: seedDisruptions(),
    recommendations: seedRecommendations(),
    reports: seedReports(),
    buses: seedBuses(),
    crowdBoost: {},
    simulations: [],
    recoveryHistory: seedRecoveryHistory(),
    alerts: seedAlerts(),
    settings: {
      mapBuses: true,
      mapCrowd: true,
      mapDisruptions: true,
      mapStops: true,
      alertCritical: true,
      alertRecommendations: true,
      autoResolveLinked: true,
    },
    selectedIncidentId: null,
    simCounter: 0,
    clockOffset: 0,
    allocation: {},
  }
}

function acceptRecommendation(state: BusMindState, id: string): BusMindState {
  const rec = state.recommendations.find((item) => item.id === id)
  if (!rec || rec.status !== 'pending') return state

  const corridor = getCorridor(rec.corridorId)
  const target = state.disruptions.find((item) => item.id === rec.disruptionId)
  if (!target || target.status === 'resolved') return state

  const at = formatClock(DEMO_CLOCK_MIN + state.clockOffset + 1)
  const autoResolve = state.settings.autoResolveLinked
  const residual = Math.max(0, target.passengersAffected - rec.impactPassengers)
  const fullyResolved = autoResolve || residual === 0

  const disruptions = state.disruptions.map((item) => {
    if (item.id !== target.id) return item
    const applied = {
      at,
      label: 'Recovery action applied',
      detail: `${rec.action}. ${rec.impactPassengers} passengers restored, average wait down ${rec.waitSavedMin.toFixed(1)} min.`,
    }
    if (fullyResolved) {
      return {
        ...item,
        status: 'resolved' as const,
        queue: 0,
        etaMin: 0,
        timeline: [
          ...item.timeline,
          applied,
          { at, label: 'Incident resolved', detail: `Recovery closed on ${corridor.code}; corridor headway is back within tolerance.` },
        ],
      }
    }
    return {
      ...item,
      status: 'monitoring' as const,
      gapMin: Math.max(4, Math.round(item.gapMin * 0.45)),
      passengersAffected: residual,
      queue: Math.max(0, Math.round(item.queue * 0.35)),
      etaMin: Math.max(4, Math.round(item.etaMin * 0.6)),
      timeline: [
        ...item.timeline,
        applied,
        {
          at,
          label: 'Incident downgraded to monitoring',
          detail: `${residual} passengers still exposed; alternate plans remain open.`,
        },
      ],
    }
  })

  const recommendations = state.recommendations.map((item) => {
    if (item.id === rec.id) return { ...item, status: 'accepted' as const, acceptedAt: at }
    if (autoResolve && item.disruptionId === rec.disruptionId && item.status === 'pending') {
      return {
        ...item,
        status: 'dismissed' as const,
        dismissedReason: 'Incident closed by another recovery plan',
      }
    }
    return item
  })

  const buses = rec.restoresBusId
    ? state.buses.map((bus) =>
        bus.id === rec.restoresBusId && bus.status === 'unavailable'
          ? { ...bus, status: 'on-route' as const, occupancy: 46, progress: Math.min(0.96, bus.progress + 0.07) }
          : bus,
      )
    : state.buses

  const crowdBoost = rec.relief
    ? {
        ...state.crowdBoost,
        [rec.relief.stopId]: Math.max(0, (state.crowdBoost[rec.relief.stopId] ?? 0) - rec.relief.amount),
      }
    : state.crowdBoost

  const alert: Alert = {
    id: `al-rec-${state.clockOffset}-${rec.id}`,
    title: `Recovery applied — ${rec.shortLabel}`,
    detail: `${rec.impactPassengers} passengers restored · average wait down ${rec.waitSavedMin.toFixed(1)} min on ${corridor.code}`,
    severity: 'info',
    at,
    read: false,
  }

  return {
    ...state,
    disruptions,
    recommendations,
    buses,
    crowdBoost,
    alerts: [alert, ...state.alerts],
    recoveryHistory: [
      {
        id: `rh-${state.clockOffset}-${rec.id}`,
        corridorId: rec.corridorId,
        label: rec.shortLabel,
        minutesSaved: rec.waitSavedMin,
        passengersRestored: rec.impactPassengers,
        at,
      },
      ...state.recoveryHistory,
    ],
    clockOffset: state.clockOffset + 1,
  }
}

function applySimulation(state: BusMindState, scenarioId: ScenarioId): BusMindState {
  const corridor = getCorridor(state.corridorId)
  const scenario = getScenario(scenarioId)
  const n = state.simCounter + 1
  const v = state.simCounter % 3
  const nowMin = DEMO_CLOCK_MIN + state.clockOffset + 1
  const at = (ago = 0) => formatClock(nowMin - ago)

  const openBuses = state.buses.filter((bus) => bus.corridorId === corridor.id && bus.status === 'on-route')
  const fallbackBus = state.buses.find((bus) => bus.corridorId === corridor.id && bus.status !== 'unavailable')
  const needsBus = scenarioId === 'breakdown' || scenarioId === 'bus-unavailable'
  const targetBus = needsBus ? (openBuses[0] ?? fallbackBus) : undefined

  const crowdStop = corridor.stops.reduce((best, stop) => (stop.crowd > best.crowd ? stop : best), corridor.stops[0])
  const midStops = corridor.stops.slice(1, Math.max(2, corridor.stops.length - 1))
  const stopOffset = midStops.length > 4 ? 3 : midStops.length - 1
  const stop =
    scenarioId === 'demand-surge' ? crowdStop : midStops[(state.simCounter + stopOffset) % midStops.length]

  const averageBoardings = corridor.stops.reduce((total, item) => total + item.dailyBoardings, 0) / corridor.stops.length
  const stopScale = Math.min(1.45, Math.max(0.65, stop.dailyBoardings / averageBoardings))

  let route = targetBus?.route ?? corridor.routes[state.simCounter % corridor.routes.length]
  if (scenarioId === 'missed-service') {
    route = corridor.routes[state.simCounter % corridor.routes.length]
  }
  if (scenarioId === 'demand-surge') {
    route = corridor.routes[(state.simCounter + 1) % corridor.routes.length]
  }

  let gapMin = 20
  let basePax = 160
  let risk: Disruption['risk'] = 'high'
  let confidence = 86
  let etaMin = 16
  let headwayMin = 15
  let loadFactor = 0.78
  let cause = 'Operational event'
  let crowdAdd = 0

  switch (scenarioId) {
    case 'breakdown':
      gapMin = 24 + v * 4
      basePax = 172 + v * 41
      risk = (['high', 'critical', 'high'] as const)[v]
      confidence = 90 - v * 2
      etaMin = 18 + v * 2
      headwayMin = 15
      loadFactor = 0.76 + v * 0.06
      cause = 'Mechanical failure'
      break
    case 'missed-service':
      gapMin = 30 + v * 5
      basePax = 236 + v * 38
      risk = (['high', 'critical', 'critical'] as const)[v]
      confidence = 91 - v * 2
      etaMin = 20 + v * 2
      headwayMin = 12
      loadFactor = 0.84 + v * 0.04
      cause = 'Missed service'
      break
    case 'demand-surge':
      gapMin = 12 + v * 3
      basePax = 88 + v * 24
      risk = (['medium', 'high', 'high'] as const)[v]
      confidence = 74 + v * 3
      etaMin = 12
      headwayMin = 18
      loadFactor = 0.82
      crowdAdd = 22 + v * 4
      cause = 'Demand surge'
      break
    case 'bus-unavailable':
      gapMin = 18 + v * 4
      basePax = 140 + v * 32
      risk = (['medium', 'high', 'high'] as const)[v]
      confidence = 84 - v
      etaMin = 16 + v
      headwayMin = 15
      loadFactor = 0.78
      cause = 'Fleet unavailability'
      break
  }

  const passengersAffected = Math.round(basePax * stopScale)
  const queue = Math.round(passengersAffected * 0.46)
  const reportCount = 6 + v * 3 + (risk === 'critical' ? 6 : 0)
  const altRoute = corridor.routes.find((item) => item !== route) ?? route
  const busLabel = targetBus?.label ?? 'KA-01 F 3109'

  let summary: string
  if (scenarioId === 'breakdown') {
    summary = `Bus ${busLabel} stopped at ${stop.name} with an engine overheat warning. The next ${route} trip is ${gapMin} minutes away on a ${headwayMin}-minute headway, leaving an estimated ${passengersAffected} passengers exposed.`
  } else if (scenarioId === 'missed-service') {
    summary = `The ${route} departure serving ${stop.name} did not run as scheduled. A ${gapMin}-minute gap is forming on a ${headwayMin}-minute headway with ${passengersAffected} passengers estimated on the corridor.`
  } else if (scenarioId === 'demand-surge') {
    const projectedCrowd = Math.min(100, stop.crowd + crowdAdd + (state.crowdBoost[stop.id] ?? 0))
    summary = `Crowd index at ${stop.name} jumped to ${projectedCrowd}% within 6 minutes. The next ${route} is expected to arrive already loaded, leaving ${passengersAffected} passengers exposed at the stop.`
  } else {
    summary = `Bus ${busLabel} was withdrawn at the depot before departure. The ${route} slot serving ${stop.name} is uncovered, creating a ${gapMin}-minute gap on a ${headwayMin}-minute headway.`
  }

  const disruption: Disruption = {
    id: `sim-${n}`,
    corridorId: corridor.id,
    route,
    stopId: stop.id,
    title: scenario.headline,
    cause,
    gapMin,
    headwayMin,
    passengersAffected,
    risk,
    confidence,
    status: 'active',
    minutesOpen: 0,
    etaMin,
    loadFactor: Math.round(loadFactor * 100) / 100,
    queue,
    reportCount,
    busId: targetBus?.id,
    summary,
    simulated: true,
    timeline: [
      {
        at: at(0),
        label: 'Simulation injected',
        detail: `${scenario.title} triggered from the Simulation Lab on ${corridor.code}.`,
      },
    ],
  }

  let recA: Recommendation
  let recB: Recommendation

  if (scenarioId === 'breakdown') {
    recA = {
      id: `sim-${n}-a`,
      disruptionId: disruption.id,
      corridorId: corridor.id,
      shortLabel: 'Reserve dispatch',
      action: `Dispatch a reserve coach to ${stop.name} to cover the ${route} gap`,
      rationale: `A spare coach is available at the nearest depot and can reach ${stop.name} faster than the next scheduled ${route}. Dispatching it restores service within ${11 + v} minutes instead of waiting out the full gap.`,
      impactPassengers: passengersAffected,
      waitSavedMin: 6.4 - v * 0.3,
      feasibility: 'feasible',
      etaMin: 11 + v,
      confidence: 88 - v,
      status: 'pending',
      createdAt: at(0),
      simulated: true,
      restoresBusId: targetBus?.id,
      steps: [
        `Assign the reserve coach for a recovery run to ${stop.name}`,
        `Transfer passengers from ${busLabel}`,
        'Send the stalled vehicle to the nearest workshop',
      ],
    }
    recB = {
      id: `sim-${n}-b`,
      disruptionId: disruption.id,
      corridorId: corridor.id,
      shortLabel: `Hold ${altRoute} 3 min`,
      action: `Hold the next ${altRoute} at ${stop.name} for 3 minutes to absorb the queue`,
      rationale: `The next ${altRoute} passes ${stop.name} with spare capacity. A short hold clears part of the queue while the reserve coach is on the way.`,
      impactPassengers: Math.round(passengersAffected * 0.42),
      waitSavedMin: 2.6,
      feasibility: 'approval',
      etaMin: 4,
      confidence: 76,
      status: 'pending',
      createdAt: at(0),
      simulated: true,
      steps: [
        `Request dispatcher approval for a 3-minute hold`,
        `Send the hold instruction to the next ${altRoute}`,
      ],
    }
  } else if (scenarioId === 'missed-service') {
    recA = {
      id: `sim-${n}-a`,
      disruptionId: disruption.id,
      corridorId: corridor.id,
      shortLabel: 'Reinstate trip',
      action: `Reinstate the cancelled ${route} trip with the nearest spare coach`,
      rationale: `The depot has an unassigned coach inside the corridor. Reinstating the trip closes most of the ${gapMin}-minute gap without affecting other routes.`,
      impactPassengers: passengersAffected,
      waitSavedMin: 6.1,
      feasibility: 'feasible',
      etaMin: 12,
      confidence: 88,
      status: 'pending',
      createdAt: at(0),
      simulated: true,
      steps: [
        `Assign a spare coach to the cancelled ${route} slot`,
        'Confirm crew duty time for the reinstated trip',
        `Broadcast reinstatement to ${stop.name}`,
      ],
    }
    recB = {
      id: `sim-${n}-b`,
      disruptionId: disruption.id,
      corridorId: corridor.id,
      shortLabel: `Short-turn ${route}`,
      action: `Short-turn the next ${route} at ${stop.name} to restore headway southbound`,
      rationale: `A short-turn removes the downstream leg and returns a bus to ${stop.name} sooner, cutting the gap roughly in half.`,
      impactPassengers: Math.round(passengersAffected * 0.55),
      waitSavedMin: 3.2,
      feasibility: 'approval',
      etaMin: 7,
      confidence: 79,
      status: 'pending',
      createdAt: at(0),
      simulated: true,
      steps: [
        `Ask the dispatcher to short-turn the next ${route} at ${stop.name}`,
        'Update the next-departure display at the stop',
      ],
    }
  } else if (scenarioId === 'demand-surge') {
    recA = {
      id: `sim-${n}-a`,
      disruptionId: disruption.id,
      corridorId: corridor.id,
      shortLabel: 'Demand shuttle',
      action: `Run an unscheduled shuttle from ${stop.name} to the next interchange`,
      rationale: `Crowd index at ${stop.name} is climbing past capacity. A short shuttle clears the stop without pulling capacity from the rest of ${corridor.code}.`,
      impactPassengers: passengersAffected,
      waitSavedMin: 2.9,
      feasibility: 'feasible',
      etaMin: 10,
      confidence: 80,
      status: 'pending',
      createdAt: at(0),
      simulated: true,
      relief: { stopId: stop.id, amount: crowdAdd },
      steps: [
        `Assign the nearest bus finishing its trip to a ${stop.name} shuttle`,
        'Run non-stop to the next interchange and return',
      ],
    }
    recB = {
      id: `sim-${n}-b`,
      disruptionId: disruption.id,
      corridorId: corridor.id,
      shortLabel: `Hold ${route} 4 min`,
      action: `Hold the next ${route} at ${stop.name} for 4 minutes to load the queue`,
      rationale: `The next ${route} is close to ${stop.name}. A 4-minute hold lets more riders board at a stop where demand is peaking.`,
      impactPassengers: Math.round(passengersAffected * 0.4),
      waitSavedMin: 1.8,
      feasibility: 'approval',
      etaMin: 4,
      confidence: 72,
      status: 'pending',
      createdAt: at(0),
      simulated: true,
      steps: ['Request dispatcher approval for a 4-minute hold', `Notify ${stop.name} platform staff`],
    }
  } else {
    recA = {
      id: `sim-${n}-a`,
      disruptionId: disruption.id,
      corridorId: corridor.id,
      shortLabel: 'Reassign spare coach',
      action: `Reassign a spare coach to the uncovered ${route} slot at ${stop.name}`,
      rationale: `A spare coach is available at the depot. Reassigning it restores the ${headwayMin}-minute headway and prevents the gap from widening through the peak.`,
      impactPassengers: passengersAffected,
      waitSavedMin: 5.2,
      feasibility: 'feasible',
      etaMin: 12,
      confidence: 85,
      status: 'pending',
      createdAt: at(0),
      simulated: true,
      restoresBusId: targetBus?.id,
      steps: [
        'Assign the spare coach to the uncovered slot',
        `Send the coach to ${stop.name} to take up the timetable`,
      ],
    }
    recB = {
      id: `sim-${n}-b`,
      disruptionId: disruption.id,
      corridorId: corridor.id,
      shortLabel: 'Merge trips',
      action: `Merge the next two ${route} departures into a single higher-capacity run`,
      rationale: `Two lightly loaded departures can be combined so the remaining vehicles stay evenly spaced instead of bunching.`,
      impactPassengers: Math.round(passengersAffected * 0.5),
      waitSavedMin: 2.2,
      feasibility: 'approval',
      etaMin: 8,
      confidence: 70,
      status: 'pending',
      createdAt: at(0),
      simulated: true,
      steps: ['Request approval to merge the two departures', 'Re-broadcast revised departure times'],
    }
  }

  const buses = targetBus
    ? state.buses.map((bus) =>
        bus.id === targetBus.id ? { ...bus, status: 'unavailable' as const, occupancy: 0 } : bus,
      )
    : state.buses

  const crowdBoost = crowdAdd
    ? { ...state.crowdBoost, [stop.id]: (state.crowdBoost[stop.id] ?? 0) + crowdAdd }
    : state.crowdBoost

  const waitAdded = Math.round((gapMin * 0.1 + headwayMin * 0.015) * RISK_META[risk].weight * 10) / 10
  const effects: string[] = []
  if (targetBus && needsBus) effects.push(`Bus ${targetBus.label} marked out of service on ${corridor.code}`)
  if (crowdAdd) effects.push(`Crowd index at ${stop.name} raised by ${crowdAdd} points`)
  effects.push(`New ${RISK_META[risk].label.toLowerCase()} disruption: ${route} at ${stop.name} (${gapMin} min gap)`)
  effects.push(`${passengersAffected} passengers estimated affected · average wait +${waitAdded.toFixed(1)} min`)
  effects.push('2 recovery options drafted for dispatcher review')

  const newAlerts: Alert[] = []
  if (state.settings.alertCritical && risk === 'critical') {
    newAlerts.push({
      id: `al-sim-${n}`,
      title: `${scenario.headline} — ${route} at ${stop.name}`,
      detail: `${gapMin}-minute gap · ${passengersAffected} passengers estimated affected`,
      severity: 'critical',
      at: at(0),
      read: false,
    })
  }
  if (state.settings.alertRecommendations) {
    newAlerts.push({
      id: `al-sim-${n}-rec`,
      title: `2 recovery options ready for ${route}`,
      detail: `${scenario.title} simulation on ${corridor.code} · ${stop.name}`,
      severity: 'info',
      at: at(0),
      read: false,
    })
  }

  return {
    ...state,
    disruptions: [disruption, ...state.disruptions],
    recommendations: [recA, recB, ...state.recommendations],
    buses,
    crowdBoost,
    alerts: [...newAlerts, ...state.alerts],
    simulations: [
      {
        id: `run-${n}`,
        scenarioId,
        title: `${scenario.title} at ${stop.name}`,
        at: at(0),
        corridorId: corridor.id,
        disruptionId: disruption.id,
        recommendationIds: [recA.id, recB.id],
        effects,
      },
      ...state.simulations,
    ],
    simCounter: n,
    clockOffset: state.clockOffset + 1,
  }
}

export function reducer(state: BusMindState, action: Action): BusMindState {
  switch (action.type) {
    case 'SET_VIEW':
      return { ...state, view: action.view }
    case 'SET_CORRIDOR': {
      const selected = state.selectedIncidentId
        ? state.disruptions.find((item) => item.id === state.selectedIncidentId)
        : undefined
      return {
        ...state,
        corridorId: action.corridorId,
        selectedIncidentId: selected && selected.corridorId === action.corridorId ? selected.id : null,
      }
    }
    case 'OPEN_INCIDENT':
      return { ...state, selectedIncidentId: action.id }
    case 'CLOSE_INCIDENT':
      return { ...state, selectedIncidentId: null }
    case 'ACCEPT_RECOMMENDATION':
      return acceptRecommendation(state, action.id)
    case 'COMPLETE_RECOMMENDATION': {
      const rec = state.recommendations.find((item) => item.id === action.id)
      if (!rec || rec.status !== 'accepted') return state
      const target = state.disruptions.find((item) => item.id === rec.disruptionId)
      const at = formatClock(DEMO_CLOCK_MIN + state.clockOffset + 1)
      const disruptions =
        target && target.status !== 'resolved'
          ? state.disruptions.map((item) =>
              item.id === target.id
                ? {
                    ...item,
                    status: 'resolved' as const,
                    queue: 0,
                    etaMin: 0,
                    timeline: [
                      ...item.timeline,
                      {
                        at,
                        label: 'Recovery plan completed',
                        detail: `${rec.shortLabel} marked complete by the operator; residual exposure cleared.`,
                      },
                      { at, label: 'Incident resolved', detail: 'Incident closed after the recovery plan was completed.' },
                    ],
                  }
                : item,
            )
          : state.disruptions
      const recommendations = state.recommendations.map((item) => {
        if (item.id === rec.id) return { ...item, completedAt: at }
        if (item.disruptionId === rec.disruptionId && item.status === 'pending') {
          return {
            ...item,
            status: 'dismissed' as const,
            dismissedReason: 'Incident closed when the recovery plan completed',
          }
        }
        return item
      })
      return {
        ...state,
        disruptions,
        recommendations,
        alerts: [
          {
            id: `al-complete-${state.clockOffset}-${rec.id}`,
            title: `Plan completed — ${rec.shortLabel}`,
            detail: 'Residual incident exposure cleared by the operator.',
            severity: 'info',
            at,
            read: false,
          },
          ...state.alerts,
        ],
        clockOffset: state.clockOffset + 1,
      }
    }
    case 'RUN_ALLOCATION': {
      const requested = Math.max(1, Math.min(4, Math.round(action.buses)))
      const corridor = getCorridor(state.corridorId)
      const n = state.simCounter + 1
      const at = formatClock(DEMO_CLOCK_MIN + state.clockOffset + 1)
      const existing = state.allocation[corridor.id] ?? 0
      const total = Math.min(6, existing + requested)
      const added = total - existing
      const run: SimulationRun = {
        id: `run-alloc-${n}`,
        scenarioId: 'extra-buses',
        title: `Allocation plan · ${added} extra bus${added === 1 ? '' : 'es'} on ${corridor.shortName}`,
        at,
        corridorId: corridor.id,
        disruptionId: '',
        recommendationIds: [],
        effects: [
          `${added} additional bus${added === 1 ? '' : 'es'} allocated to ${corridor.code} (simulated)`,
          `Average waiting time reduced by ${(added * 0.85).toFixed(1)} min (simulated)`,
          `Crowd index reduced by about ${added * 3} points at corridor stops (simulated)`,
          `Total simulated allocation on ${corridor.code}: ${total} extra bus${total === 1 ? '' : 'es'} · persists until demo reset`,
        ],
      }
      return {
        ...state,
        allocation: { ...state.allocation, [corridor.id]: total },
        simulations: [run, ...state.simulations],
        simCounter: n,
        clockOffset: state.clockOffset + 1,
      }
    }
    case 'DISMISS_RECOMMENDATION':
      return {
        ...state,
        recommendations: state.recommendations.map((item) =>
          item.id === action.id && item.status === 'pending'
            ? { ...item, status: 'dismissed' as const, dismissedReason: 'Dismissed by operator' }
            : item,
        ),
      }
    case 'RUN_SIMULATION':
      return applySimulation(state, action.scenarioId)
    case 'SET_REPORT_STATUS': {
      const report = state.reports.find((item) => item.id === action.id)
      if (!report) return state
      const at = formatClock(DEMO_CLOCK_MIN + state.clockOffset + 1)
      const linked =
        action.status === 'corroborated' && report.linkedDisruptionId
          ? state.disruptions.find((item) => item.id === report.linkedDisruptionId)
          : undefined
      return {
        ...state,
        reports: state.reports.map((item) => (item.id === action.id ? { ...item, status: action.status } : item)),
        disruptions: linked
          ? state.disruptions.map((item) =>
              item.id === linked.id
                ? {
                    ...item,
                    confidence: Math.min(99, item.confidence + 2),
                    reportCount: item.reportCount + 1,
                    timeline: [
                      ...item.timeline,
                      {
                        at,
                        label: 'Rider report corroborated',
                        detail: `${report.source} report from ${report.stopName} confirmed by the ops desk; detection confidence raised by 2 points.`,
                      },
                    ],
                  }
                : item,
            )
          : state.disruptions,
        clockOffset: state.clockOffset + 1,
      }
    }
    case 'MARK_ALERTS_READ':
      return { ...state, alerts: state.alerts.map((item) => ({ ...item, read: true })) }
    case 'MARK_ALERT_READ':
      return {
        ...state,
        alerts: state.alerts.map((item) => (item.id === action.id ? { ...item, read: true } : item)),
      }
    case 'SET_SETTING':
      return { ...state, settings: { ...state.settings, [action.key]: action.value } }
    case 'RESET_DEMO':
      return { ...createInitialState(), view: state.view, corridorId: state.corridorId }
    default:
      return state
  }
}

interface BusMindContextValue {
  state: BusMindState
  dispatch: Dispatch<Action>
}

const BusMindContext = createContext<BusMindContextValue | null>(null)

export function BusMindProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, createInitialState)
  return <BusMindContext.Provider value={{ state, dispatch }}>{children}</BusMindContext.Provider>
}

export function useBusMind() {
  const context = useContext(BusMindContext)
  if (!context) throw new Error('useBusMind must be used inside BusMindProvider')
  return context
}
