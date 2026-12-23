import { CORRIDORS, getCorridor, seedBuses, seedDisruptions } from '@/lib/busmind/data'
import type { Bus, Corridor, RiskLevel, Stop } from '@/lib/busmind/types'
import { clockAgo, crowdTone } from '@/lib/busmind/utils'

export const PASSENGER_DEMO_CLOCK = '15:10 IST'

const ROUTE_HEADWAY: Record<string, number> = {
  '401-BJ': 15,
  '401-AK': 12,
  '289-A': 20,
  '280': 10,
  '281': 14,
  '280-K': 15,
  '250': 12,
  '250-AC': 12,
  '250-A': 18,
}

export function routeHeadway(route: string) {
  return ROUTE_HEADWAY[route] ?? 15
}

export type OccupancyTone = 'low' | 'medium' | 'high'

export function occupancyBand(occupancy: number) {
  if (occupancy >= 85) {
    return {
      tone: 'high' as OccupancyTone,
      label: 'Nearly full',
      text: 'text-critical',
      bar: 'bg-critical',
      chip: 'border-critical/25 bg-critical/10 text-critical',
      hex: '#e6706b',
    }
  }
  if (occupancy >= 65) {
    return {
      tone: 'medium' as OccupancyTone,
      label: 'Filling up',
      text: 'text-warning',
      bar: 'bg-warning',
      chip: 'border-warning/25 bg-warning/10 text-warning',
      hex: '#c48f2c',
    }
  }
  return {
    tone: 'low' as OccupancyTone,
    label: 'Seats available',
    text: 'text-success',
    bar: 'bg-success',
    chip: 'border-success/25 bg-success/10 text-success',
    hex: '#0d6b50',
  }
}

export interface Arrival {
  bus: Bus
  etaMin: number
  occupancy: number
}

export function busEtaMin(bus: Bus) {
  return Math.max(2, Math.round((1 - bus.progress) * 24 + (bus.status === 'delayed' ? 6 : 0)))
}

export function routeArrivals(corridor: Corridor, route: string): Arrival[] {
  return seedBuses()
    .filter((bus) => bus.corridorId === corridor.id && bus.route === route && bus.status !== 'unavailable')
    .map((bus) => ({ bus, etaMin: busEtaMin(bus), occupancy: bus.occupancy }))
    .sort((a, b) => a.etaMin - b.etaMin)
}

export interface RouteRecord {
  id: string
  route: string
  corridor: Corridor
  from: string
  to: string
  stops: Stop[]
  buses: Bus[]
  arrivals: Arrival[]
  alternatives: { route: string; headwayMin: number }[]
}

function corridorTermini(corridor: Corridor) {
  const parts = corridor.name.split('→').map((part) => part.trim())
  return { from: parts[0] ?? corridor.name, to: parts[parts.length - 1] ?? corridor.name }
}

export function buildRouteRecords(): RouteRecord[] {
  const buses = seedBuses()
  return CORRIDORS.flatMap((corridor) => {
    const termini = corridorTermini(corridor)
    return corridor.routes.map((route) => ({
      id: `${corridor.id}:${route}`,
      route,
      corridor,
      from: termini.from,
      to: termini.to,
      stops: corridor.stops,
      buses: buses.filter((bus) => bus.corridorId === corridor.id && bus.route === route),
      arrivals: routeArrivals(corridor, route),
      alternatives: corridor.routes
        .filter((other) => other !== route)
        .map((other) => ({ route: other, headwayMin: routeHeadway(other) })),
    }))
  })
}

export function searchRouteRecords(query: string): RouteRecord[] {
  const needle = query.trim().toLowerCase()
  const records = buildRouteRecords()
  if (!needle) return records
  return records.filter((record) => {
    const haystack = [
      record.route,
      record.corridor.code,
      record.corridor.name,
      record.corridor.shortName,
      record.from,
      record.to,
      ...record.stops.map((stop) => `${stop.name} ${stop.landmark ?? ''}`),
    ]
      .join(' ')
      .toLowerCase()
    return needle.split(/\s+/).every((token) => haystack.includes(token))
  })
}

export interface PassengerAlert {
  id: string
  route: string
  stopName: string
  title: string
  detail: string
  risk: RiskLevel
  at: string
}

export function passengerAlerts(corridorId: string): PassengerAlert[] {
  const corridor = getCorridor(corridorId)
  return seedDisruptions()
    .filter((item) => item.corridorId === corridorId && item.status !== 'resolved')
    .map((item) => ({
      id: item.id,
      route: item.route,
      stopName: corridor.stops.find((stop) => stop.id === item.stopId)?.name ?? 'Corridor stop',
      title: item.title,
      detail:
        item.status === 'monitoring'
          ? `Being monitored · expect small delays near ${corridor.stops.find((stop) => stop.id === item.stopId)?.name ?? 'the stop'}.`
          : `Expect a gap of about ${item.gapMin} minutes. Consider an alternative route.`,
      risk: item.risk,
      at: clockAgo(item.minutesOpen),
    }))
    .sort((a, b) => riskWeight(b.risk) - riskWeight(a.risk))
}

function riskWeight(risk: RiskLevel) {
  return risk === 'critical' ? 4 : risk === 'high' ? 3 : risk === 'medium' ? 2 : 1
}

export interface NearbyStop {
  stop: Stop
  stopIndex: number
  distanceKm: number
  walkMin: number
  crowd: number
  crowdLabel: string
  crowdToneText: string
  crowdToneBar: string
  nextRoute: string
  nextEtaMin: number | null
}

export function nearbyStops(corridor: Corridor, limit = 4): NearbyStop[] {
  const buses = seedBuses()
  const totalStops = corridor.stops.length

  return corridor.stops.slice(0, limit).map((stop, index) => {
    const distanceKm = Math.round((0.3 + index * 0.35) * 10) / 10
    const crowd = stop.crowd
    const tone = crowdTone(crowd)
    const stopProgress = totalStops > 1 ? index / (totalStops - 1) : 0

    // ETA for buses that have not yet passed this stop; buses already past
    // it wrap around to their next trip on the route.
    const candidates = buses
      .filter((bus) => bus.corridorId === corridor.id && bus.status !== 'unavailable')
      .map((bus) => {
        let delta = stopProgress - bus.progress
        if (delta < -0.02) delta += 1
        const eta = Math.max(2, Math.round(delta * 26 + (bus.status === 'delayed' ? 3 : 0)))
        return { route: bus.route, eta }
      })
      .sort((a, b) => a.eta - b.eta)

    const next = candidates[0]

    return {
      stop,
      stopIndex: index,
      distanceKm,
      walkMin: Math.max(2, Math.round(distanceKm * 12)),
      crowd,
      crowdLabel: crowd >= 80 ? 'High crowd' : crowd >= 60 ? 'Medium crowd' : 'Low crowd',
      crowdToneText: tone.text,
      crowdToneBar: tone.bar,
      nextRoute: next?.route ?? corridor.routes[0],
      nextEtaMin: next?.eta ?? null,
    }
  })
}

export function routeBadgeTone(routeIndex: number) {
  const tones = [
    'border-primary/25 bg-primary/10 text-primary',
    'border-[#1c6f8f]/25 bg-[#1c6f8f]/10 text-[#1c6f8f]',
    'border-warning/25 bg-warning/10 text-warning',
  ]
  return tones[routeIndex % tones.length]
}
