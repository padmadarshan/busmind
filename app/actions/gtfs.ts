'use server'

import { getSessionProfile } from '@/lib/auth/profile'
import type { GtfsDatasetSummary, GtfsDirectoryResult } from '@/lib/gtfs/types'
import { createClient } from '@/lib/supabase/server'

export type GtfsDirectoryResponse =
  | { ok: true; result: GtfsDirectoryResult }
  | { ok: false; error: string }

export type GtfsSummaryResponse =
  | { ok: true; summary: GtfsDatasetSummary }
  | { ok: false; error: string }

/**
 * Public directory search over the BMTC GTFS tables in Supabase. Delegates to
 * the SQL function search_gtfs_directory, which runs with the caller's RLS
 * context (read-only on the public reference tables).
 */
export async function searchGtfsDirectory(query: string): Promise<GtfsDirectoryResponse> {
  const needle = typeof query === 'string' ? query.trim().slice(0, 60) : ''
  if (needle.length < 2) {
    return { ok: true, result: { routes: [], stops: [] } }
  }

  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('search_gtfs_directory', { p_query: needle })
    if (error) {
      return { ok: false, error: 'Could not search the BMTC directory right now.' }
    }

    const rows = (data ?? []) as {
      kind: string
      id: string
      code: string | null
      title: string
      subtitle: string | null
      lat: number | null
      lng: number | null
    }[]

    const result: GtfsDirectoryResult = { routes: [], stops: [] }
    for (const row of rows) {
      if (row.kind === 'route') {
        result.routes.push({
          id: row.id,
          code: row.code ?? '',
          title: row.title,
          subtitle: row.subtitle ?? 'BMTC route',
        })
      } else if (row.kind === 'stop' && row.lat !== null && row.lng !== null) {
        result.stops.push({
          id: row.id,
          code: row.code ?? '',
          title: row.title,
          lat: row.lat,
          lng: row.lng,
        })
      }
    }
    return { ok: true, result }
  } catch {
    return { ok: false, error: 'Could not search the BMTC directory right now.' }
  }
}

/**
 * Dataset summary for the operator settings screen. The summary view is
 * readable, but exposing dataset metadata is limited to government accounts.
 */
export async function getGtfsDatasetSummary(): Promise<GtfsSummaryResponse> {
  const profile = await getSessionProfile()
  if (!profile || profile.role !== 'government') {
    return { ok: false, error: 'Operator access is required to view the dataset summary.' }
  }

  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('gtfs_dataset_summary')
      .select(
        'agency_name, feed_publisher_name, feed_version, feed_start_date, feed_end_date, feed_lang, source, imported_at, stops, routes, trips, stop_times, shape_points, demo_corridors, demo_stops',
      )
      .maybeSingle()

    if (error || !data) {
      return { ok: false, error: 'Could not load the GTFS dataset summary right now.' }
    }

    return {
      ok: true,
      summary: {
        agencyName: data.agency_name,
        publisher: data.feed_publisher_name,
        feedVersion: data.feed_version,
        feedStartDate: data.feed_start_date,
        feedEndDate: data.feed_end_date,
        feedLang: data.feed_lang,
        source: data.source,
        importedAt: data.imported_at,
        stops: Number(data.stops),
        routes: Number(data.routes),
        trips: Number(data.trips),
        stopTimes: Number(data.stop_times),
        shapePoints: Number(data.shape_points),
        demoCorridors: Number(data.demo_corridors),
        demoStops: Number(data.demo_stops),
      },
    }
  } catch {
    return { ok: false, error: 'Could not load the GTFS dataset summary right now.' }
  }
}
