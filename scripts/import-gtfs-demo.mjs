#!/usr/bin/env node
/**
 * Imports the BusMind demo dataset from an extracted BMTC GTFS feed into Supabase.
 *
 * Source feed: https://github.com/Vonter/bmtc-gtfs (feed_version 20261109)
 * Usage:       node scripts/import-gtfs-demo.mjs /path/to/extracted/gtfs
 * Requires:    NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the env
 *              and the schema from supabase/migrations/202612230001_gtfs_demo_backend.sql.
 *
 * Loads the full BMTC stops and routes directory, all trips / stop_times / shapes
 * for the nine demo-corridor routes, and the curated three-corridor demo network.
 * Idempotent: rows are upserted by primary key.
 */
import { createReadStream } from 'node:fs'
import path from 'node:path'
import { createInterface } from 'node:readline'
import { createClient } from '@supabase/supabase-js'

const gtfsDir = process.argv[2]
if (!gtfsDir) {
  console.error('Pass the extracted GTFS directory: node scripts/import-gtfs-demo.mjs ./bengaluru')
  process.exit(1)
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!supabaseUrl || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}
const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })

/** Minimal CSV reader for GTFS files (handles quoted fields and commas). */
function parseCsvLine(line) {
  const out = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1 }
      else if (ch === '"') quoted = false
      else cur += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { out.push(cur); cur = '' }
    else cur += ch
  }
  out.push(cur)
  return out
}

async function* readRows(fileName) {
  const rl = createInterface({ input: createReadStream(path.join(gtfsDir, fileName)), crlfDelay: Infinity })
  let header = null
  for await (const line of rl) {
    if (!line) continue
    if (!header) { header = parseCsvLine(line).map((h) => h.replace(/^\uFEFF/, '')); continue }
    const values = parseCsvLine(line)
    const row = {}
    for (let i = 0; i < header.length; i += 1) row[header[i]] = values[i] ?? ''
    yield row
  }
}

const CORRIDORS = [
  {
    id: 'c-01', code: 'C-01', shortName: 'North Trunk', baseWaitMin: 8.2,
    name: 'REVA University → Yelahanka → Jalahalli Cross',
    routes: ['401-BJ', '401-AK', '289-A'],
    gtfsRouteIds: ['BMTC:da229b0b21e9', 'BMTC:5b7a7841e3b9', 'BMTC:d17e055ecae5'],
    descLead: 'trunk corridor following BMTC route 401-BJ from Reva College Gate via Kogilu and Yelahanka to Jalahalli Cross (Jalahalli Metro). Stops and coordinates come from the BMTC GTFS demo dataset.',
    stops: [
      ['reva', 'gFVvTT55', 46, 6400, 'University gate'],
      ['kattigenahalli', 'Gs30CHup', 62, 3100, null],
      ['kogilu-cross', 'wa8xosW8', 66, 4600, null],
      ['yelahanka', 'EPhhVFRK', 88, 9800, 'Yelahanka Old Town · bus stand'],
      ['yelahanka-sat', 'nJpENPmH', 71, 4200, null],
      ['attur', 'pBJ9JjHW', 54, 2700, null],
      ['jalahalli-east', 'ZF2An7L1', 45, 2600, null],
      ['gangamma-circle', 'KV6kM6n3', 58, 3900, null],
      ['jalahalli-cross', 'RLdK3IkY', 79, 7600, 'Interchange · C-03 · Metro'],
    ],
  },
  {
    id: 'c-02', code: 'C-02', shortName: 'Feeder East', baseWaitMin: 9.6,
    name: 'Yelahanka → Kogilu → Jakkur',
    routes: ['280', '281', '280-K'],
    gtfsRouteIds: ['BMTC:ba613d1fc0d9', 'BMTC:d8502b7d7748', 'BMTC:331da635c078'],
    descLead: 'feeder corridor linking Yelahanka with Kogilu and Jakkur on BMTC routes 280, 281 and 280-K. Stops and coordinates come from the BMTC GTFS demo dataset.',
    stops: [
      ['c02-yelahanka', '9YsjCWAf', 74, 9800, 'Transfer to C-01'],
      ['c02-kogilu', 'Jc4GAWNc', 82, 5100, null],
      ['c02-allalasandra', 'uTwVB6LB', 58, 2900, null],
      ['c02-jakkur', 'LOSdKZOF', 64, 3700, 'Jakkur Aerodrome'],
      ['c02-gkvk', 'mrcijgXo', 41, 1600, 'GKVK campus'],
    ],
  },
  {
    id: 'c-03', code: 'C-03', shortName: 'Industrial Link', baseWaitMin: 10.4,
    name: 'Jalahalli Cross → Peenya → Yeshwanthpur',
    routes: ['250', '250-AC', '250-A'],
    gtfsRouteIds: ['BMTC:ba30fd97b412', 'BMTC:95c57d791cc6', 'BMTC:76e318ec2791'],
    descLead: 'industrial link along BMTC route 250-AC from Jalahalli Cross via Peenya to Yeshwanthapura Bus Station. Stops and coordinates come from the BMTC GTFS demo dataset.',
    stops: [
      ['c03-jalahalli-cross', 'alA77yJt', 69, 7600, 'Transfer to C-01 · Metro'],
      ['c03-peenya-industry', 'GhEbwrtJ', 74, 5200, 'Peenya Industry Metro'],
      ['c03-peenya', 'MYlZH3dS', 86, 8700, 'Peenya industrial belt'],
      ['c03-goraguntepalya', 'LVxjjAkV', 48, 2300, null],
      ['c03-yeshwanthpur', 'NM2mMltk', 77, 9200, 'Yeshwanthapura bus station'],
    ],
  },
]

function makeSchedule(base) {
  return [0.99, 0.93, 0.9, 0.96, 1.05, 1.09, 1.02, 1.0, 1.04, 1.11, 1.2, 1.24, 1.17, 1.07, 1.0, 0.96, 1.01].map((v) => Math.round(v * base * 10) / 10)
}
function haversine(a, b) {
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b[0] - a[0])
  const dLon = rad(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}

async function put(table, rows, conflict, batch) {
  if (!rows.length) return
  for (let i = 0; i < rows.length; i += batch) {
    const { error } = await admin.from(table).upsert(rows.slice(i, i + batch), { onConflict: conflict })
    if (error) throw new Error(`${table} upsert failed at row ${i}: ${error.message}`)
  }
  console.log(`${table}: ${rows.length} rows`)
}

const feedRow = await (async () => { for await (const r of readRows('feed_info.txt')) return r })()
const agencyRow = await (async () => { for await (const r of readRows('agency.txt')) return r })()
const stopsById = new Map()
for await (const r of readRows('stops.txt')) {
  stopsById.set(r.stop_id, { stop_id: r.stop_id, stop_code: r.stop_code || null, stop_name: r.stop_name, stop_lat: Number(r.stop_lat), stop_lon: Number(r.stop_lon) })
}

const routes = []
for await (const r of readRows('routes.txt')) {
  routes.push({ route_id: r.route_id, agency_id: r.agency_id || null, route_short_name: r.route_short_name, route_long_name: r.route_long_name, route_desc: r.route_desc || null, route_type: r.route_type ? Number(r.route_type) : null })
}

const allRouteIds = new Set(CORRIDORS.flatMap((c) => c.gtfsRouteIds))
const trips = []
const shapeIds = new Set()
for await (const r of readRows('trips.txt')) {
  if (!allRouteIds.has(r.route_id)) continue
  trips.push({ trip_id: r.trip_id, route_id: r.route_id, service_id: r.service_id || null, trip_headsign: r.trip_headsign || null, direction_id: r.direction_id ? Number(r.direction_id) : null, shape_id: r.shape_id || null })
  if (r.shape_id) shapeIds.add(r.shape_id)
}
const tripIds = new Set(trips.map((t) => t.trip_id))

const stopTimes = []
for await (const r of readRows('stop_times.txt')) {
  if (!tripIds.has(r.trip_id)) continue
  stopTimes.push({ trip_id: r.trip_id, stop_id: r.stop_id, stop_sequence: Number(r.stop_sequence), arrival_time: r.arrival_time || null, departure_time: r.departure_time || null })
}
const shapes = []
for await (const r of readRows('shapes.txt')) {
  if (!shapeIds.has(r.shape_id)) continue
  shapes.push({ shape_id: r.shape_id, shape_pt_sequence: Number(r.shape_pt_sequence), shape_pt_lat: Number(r.shape_pt_lat), shape_pt_lon: Number(r.shape_pt_lon), shape_dist_traveled: r.shape_dist_traveled ? Number(r.shape_dist_traveled) : null })
}

const demoCorridors = []
const demoStops = []
const demoRoutes = []
for (const c of CORRIDORS) {
  const coords = []
  c.stops.forEach(([id, gtfsId, crowd, boardings, landmark], index) => {
    const s = stopsById.get(gtfsId)
    if (!s) throw new Error(`Curated stop ${id} (${gtfsId}) is missing from stops.txt`)
    coords.push([s.stop_lat, s.stop_lon])
    demoStops.push({ id, corridor_id: c.id, stop_order: index + 1, name: s.stop_name, lat: s.stop_lat, lng: s.stop_lon, crowd, daily_boardings: boardings, landmark, gtfs_stop_id: gtfsId, gtfs_stop_code: s.stop_code || null })
  })
  const distance = coords.reduce((sum, point, i) => (i === 0 ? 0 : sum + haversine(coords[i - 1], point)), 0)
  demoCorridors.push({ id: c.id, code: c.code, name: c.name, short_name: c.shortName, description: `${distance.toFixed(1)} km ${c.descLead}`, base_wait_min: c.baseWaitMin, routes: c.routes, schedule: makeSchedule(c.baseWaitMin), path: coords.map(([a, b]) => [Number(a.toFixed(5)), Number(b.toFixed(5))]), gtfs_route_ids: c.gtfsRouteIds })
  c.routes.forEach((code, index) => demoRoutes.push({ corridor_id: c.id, route_code: code, gtfs_route_id: c.gtfsRouteIds[index], route_order: index + 1 }))
}

await put('gtfs_feed', [{ id: 1, agency_name: agencyRow.agency_name, feed_publisher_name: feedRow.feed_publisher_name, feed_version: feedRow.feed_version, feed_start_date: feedRow.feed_start_date, feed_end_date: feedRow.feed_end_date, feed_lang: feedRow.feed_lang, source: 'https://github.com/Vonter/bmtc-gtfs' }], 'id', 1)
await put('gtfs_routes', routes, 'route_id', 1000)
await put('gtfs_stops', [...stopsById.values()], 'stop_id', 1000)
await put('demo_corridors', demoCorridors, 'id', 10)
await put('demo_stops', demoStops, 'id', 100)
await put('demo_routes', demoRoutes, 'corridor_id,route_code', 100)
await put('gtfs_trips', trips, 'trip_id', 500)
await put('gtfs_stop_times', stopTimes, 'trip_id,stop_sequence', 500)
await put('gtfs_shapes', shapes, 'shape_id,shape_pt_sequence', 500)
console.log('GTFS demo dataset import complete.')
