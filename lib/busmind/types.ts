export type RiskLevel = 'critical' | 'high' | 'medium' | 'low'
export type IncidentStatus = 'active' | 'monitoring' | 'resolved'
export type Feasibility = 'feasible' | 'approval' | 'constrained'
export type RecommendationStatus = 'pending' | 'accepted' | 'dismissed'
export type BusStatus = 'on-route' | 'delayed' | 'unavailable'
export type ReportType = 'overcrowding' | 'missed-bus' | 'breakdown' | 'delay'
export type ReportStatus = 'new' | 'corroborated' | 'dismissed'
export type ScenarioId = 'breakdown' | 'missed-service' | 'demand-surge' | 'bus-unavailable' | 'extra-buses'

export type ViewId =
  | 'overview'
  | 'disruptions'
  | 'crowd'
  | 'fleet'
  | 'recommendations'
  | 'reports'
  | 'analytics'
  | 'simulation'
  | 'settings'

export interface Stop {
  id: string
  name: string
  lat: number
  lng: number
  crowd: number
  dailyBoardings: number
  landmark?: string
}

export interface Corridor {
  id: string
  code: string
  name: string
  shortName: string
  description: string
  baseWaitMin: number
  routes: string[]
  schedule: number[]
  stops: Stop[]
  path: [number, number][]
}

export interface Bus {
  id: string
  corridorId: string
  route: string
  label: string
  progress: number
  occupancy: number
  status: BusStatus
  nextStopId: string
}

export interface TimelineEvent {
  at: string
  label: string
  detail?: string
}

export interface Disruption {
  id: string
  corridorId: string
  route: string
  stopId: string
  title: string
  cause: string
  gapMin: number
  headwayMin: number
  passengersAffected: number
  risk: RiskLevel
  confidence: number
  status: IncidentStatus
  minutesOpen: number
  etaMin: number
  loadFactor: number
  queue: number
  reportCount: number
  busId?: string
  summary: string
  timeline: TimelineEvent[]
  simulated?: boolean
}

export interface Recommendation {
  id: string
  disruptionId: string
  corridorId: string
  shortLabel: string
  action: string
  rationale: string
  impactPassengers: number
  waitSavedMin: number
  feasibility: Feasibility
  etaMin: number
  confidence: number
  steps: string[]
  status: RecommendationStatus
  createdAt: string
  acceptedAt?: string
  completedAt?: string
  dismissedReason?: string
  simulated?: boolean
  restoresBusId?: string
  relief?: { stopId: string; amount: number }
}

export interface PassengerReport {
  id: string
  corridorId: string
  stopName: string
  route: string
  type: ReportType
  message: string
  minutesAgo: number
  upvotes: number
  status: ReportStatus
  source: string
  reporter: string
  linkedDisruptionId?: string
}

export interface Alert {
  id: string
  title: string
  detail: string
  severity: 'critical' | 'warning' | 'info'
  at: string
  read: boolean
}

export interface SimulationRun {
  id: string
  scenarioId: ScenarioId
  title: string
  at: string
  corridorId: string
  disruptionId: string
  recommendationIds: string[]
  effects: string[]
}

export interface RecoveryRecord {
  id: string
  corridorId: string
  label: string
  minutesSaved: number
  passengersRestored: number
  at: string
}

export interface Settings {
  mapBuses: boolean
  mapCrowd: boolean
  mapDisruptions: boolean
  mapStops: boolean
  alertCritical: boolean
  alertRecommendations: boolean
  autoResolveLinked: boolean
}

export interface Scenario {
  id: ScenarioId
  title: string
  tagline: string
  description: string
  headline: string
  impacts: string[]
}

export interface BusMindState {
  corridors: Corridor[]
  view: ViewId
  corridorId: string
  disruptions: Disruption[]
  recommendations: Recommendation[]
  reports: PassengerReport[]
  buses: Bus[]
  crowdBoost: Record<string, number>
  simulations: SimulationRun[]
  recoveryHistory: RecoveryRecord[]
  alerts: Alert[]
  settings: Settings
  selectedIncidentId: string | null
  simCounter: number
  clockOffset: number
  allocation: Record<string, number>
}
