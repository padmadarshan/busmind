import type { Alert, Bus, Corridor, Disruption, PassengerReport, Recommendation, RecoveryRecord } from './types'

export interface NetworkSnapshot {
  corridors: Corridor[]
  buses: Bus[]
  disruptions: Disruption[]
  recommendations: Recommendation[]
  reports: PassengerReport[]
  alerts: Alert[]
  recoveryHistory: RecoveryRecord[]
  headways: Record<string, number>
  dataset: { totalStops: number; totalRoutes: number }
}

export function findCorridor(corridors: Corridor[], id: string): Corridor {
  const corridor = corridors.find(item => item.id === id) ?? corridors[0]
  if (!corridor) throw new Error('No demo corridors have been configured.')
  return corridor
}
