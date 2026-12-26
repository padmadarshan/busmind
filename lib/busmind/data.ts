import type { Scenario, ScenarioId } from './types'
export const SERVICE_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]
export const HOUR_WEIGHT = [0.55, 0.8, 1.0, 0.95, 0.82, 0.72, 0.68, 0.72, 0.86, 0.96, 1.02, 1.1, 1.16, 1.0, 0.82, 0.68, 0.56]
export const CROWD_SHAPE = [38, 42, 45, 44, 49, 54, 58, 56, 61, 66, 70, 74]


export const SCENARIOS: Scenario[] = [
  {
    id: 'breakdown',
    title: 'Bus breakdown',
    tagline: 'A bus stops mid-route with a mechanical fault',
    description: 'Injects a stalled vehicle on the current corridor, takes it out of the active fleet, and drafts two recovery options.',
    headline: 'Bus breakdown — engine overheating',
    impacts: ['One bus marked out of service', 'Service gap grows on the next trips', 'Two recovery options generated'],
  },
  {
    id: 'missed-service',
    title: 'Missed service',
    tagline: 'A scheduled departure is cancelled at the depot',
    description: 'Removes a scheduled trip from the timetable and recalculates the headway gap, passenger impact, and recovery actions.',
    headline: 'Missed service — scheduled trip not dispatched',
    impacts: ['Headway gap widens immediately', 'Queue builds at the affected stop', 'Two recovery options generated'],
  },
  {
    id: 'demand-surge',
    title: 'Passenger demand spike',
    tagline: 'A sudden crowd builds at one stop',
    description: 'Raises crowd density at a stop on the current corridor and flags the capacity shortfall on the map and in analytics.',
    headline: 'Crowd surge — demand above capacity',
    impacts: ['Crowd index rises at the stop', 'Risk score recalculated', 'Two recovery options generated'],
  },
  {
    id: 'bus-unavailable',
    title: 'Bus unavailable',
    tagline: 'A vehicle is withdrawn from service at the depot',
    description: 'Withdraws a bus from the corridor fleet before departure and opens a coverage gap with suggested reassignments.',
    headline: 'Bus unavailable — vehicle withdrawn at depot',
    impacts: ['Fleet count for the corridor drops', 'Coverage gap on the next departure', 'Two recovery options generated'],
  },
]

export function getScenario(scenarioId: ScenarioId) {
  return SCENARIOS.find((scenario) => scenario.id === scenarioId) ?? SCENARIOS[0]
}
