import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { NetworkSnapshot } from './network'
import type { Corridor, Stop } from './types'

// SQL uses snake_case columns. Domain objects use camelCase.
function camelRow<T>(row: Record<string, unknown>): T {
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [
    key.replace(/_([a-z])/g, (_, char: string) => char.toUpperCase()),
    value === null ? undefined : value,
  ])) as T
}

export async function loadNetwork(): Promise<NetworkSnapshot | null> {
  try {
    const supabase = await createClient()
    const [corridors, stops, routes, buses, disruptions, recommendations, reports, alerts, history, dataset] =
      await Promise.all([
        supabase.from('demo_corridors').select('id,code,name,short_name,description,base_wait_min,schedule,path').order('code'),
        supabase.from('demo_stops').select('id,corridor_id,name,lat,lng,crowd,daily_boardings,landmark').order('stop_order'),
        supabase.from('demo_routes').select('corridor_id,route_code,headway_min').order('route_order'),
        supabase.from('demo_buses').select('*').order('id'),
        supabase.from('demo_disruptions').select('*').order('id'),
        supabase.from('demo_recommendations').select('*').order('id'),
        supabase.from('demo_signals').select('*').order('id'),
        supabase.from('demo_alerts').select('*').order('id'),
        supabase.from('demo_recovery_history').select('*').order('id'),
        supabase.from('gtfs_dataset_summary').select('stops,routes').maybeSingle(),
      ])
    if ([corridors, stops, routes, buses, disruptions, recommendations, reports, alerts, history, dataset].some(result => result.error)) return null
    const network = (corridors.data ?? []).map(row => ({
      ...camelRow<Omit<Corridor, 'routes' | 'stops'>>(row),
      routes: (routes.data ?? []).filter(route => route.corridor_id === row.id).map(route => route.route_code),
      stops: (stops.data ?? []).filter(stop => stop.corridor_id === row.id).map(stop => camelRow<Stop>(stop)),
    }))
    if (!network.length || network.some(c => !c.routes.length || !c.stops.length)) return null
    return {
      corridors: network,
      buses: (buses.data ?? []).map(row => camelRow<NetworkSnapshot['buses'][number]>(row)),
      disruptions: (disruptions.data ?? []).map(row => camelRow<NetworkSnapshot['disruptions'][number]>(row)),
      recommendations: (recommendations.data ?? []).map(row => camelRow<NetworkSnapshot['recommendations'][number]>(row)),
      reports: (reports.data ?? []).map(row => camelRow<NetworkSnapshot['reports'][number]>(row)),
      alerts: (alerts.data ?? []).map(row => camelRow<NetworkSnapshot['alerts'][number]>(row)),
      recoveryHistory: (history.data ?? []).map(row => camelRow<NetworkSnapshot['recoveryHistory'][number]>(row)),
      headways: Object.fromEntries((routes.data ?? []).map(row => [row.route_code, row.headway_min])),
      dataset: { totalStops: Number(dataset.data?.stops ?? 0), totalRoutes: Number(dataset.data?.routes ?? 0) },
    }
  } catch {
    return null
  }
}
