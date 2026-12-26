import assert from 'node:assert/strict'
import fs from 'node:fs'
import { registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

// Node 24 can run the independent TypeScript domain modules without React or Next.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('@/')) {
      return next(pathToFileURL(path.resolve(specifier.slice(2) + '.ts')).href, context)
    }
    if (specifier.startsWith('./') && context.parentURL?.includes('/lib/') && !path.extname(specifier)) {
      return next(specifier + '.ts', context)
    }
    return next(specifier, context)
  },
})

const { createInitialState, reducer } = await import('../lib/busmind/reducer.ts')
const { computeMetrics, buildWaitingSeries, buildCrowdSeries } = await import('../lib/busmind/analytics.ts')
const { buildRouteRecords, searchRouteRecords, routeArrivals } = await import('../lib/passenger/data.ts')
const file = process.argv[2]
assert(file, 'Supply a shared network snapshot JSON file')
const snapshot = JSON.parse(fs.readFileSync(file, 'utf8'))
const records = buildRouteRecords(snapshot)
assert.equal(records.length, snapshot.corridors.reduce((sum, corridor) => sum + corridor.routes.length, 0))
for (const bus of snapshot.buses) {
  const record = records.find(record => record.route === bus.route && record.corridor.id === bus.corridorId)
  assert(record, 'Every bus belongs to an existing route')
  assert(record.stops.some(stop => stop.id === bus.nextStopId))
  assert(searchRouteRecords(snapshot, bus.label).some(x => x.id === record.id))
  const arrivals = routeArrivals(snapshot, record.corridor, record.route)
  assert.equal(arrivals.some(arrival => arrival.bus.id === bus.id), bus.status !== 'unavailable')
}
const initial = createInitialState(snapshot)
for (const corridor of snapshot.corridors) {
  const state = reducer(initial, { type: 'SET_CORRIDOR', corridorId: corridor.id })
  assert(Number.isFinite(computeMetrics(state).avgWait))
  assert(buildWaitingSeries(state).every(point => Number.isFinite(point.actual)))
  assert(buildCrowdSeries(state).every(point => point.crowd >= 0 && point.crowd <= 100))
  for (const scenarioId of ['breakdown', 'missed-service', 'demand-surge', 'bus-unavailable']) {
    const sim = reducer(state, { type: 'RUN_SIMULATION', scenarioId })
    assert.equal(sim.simulations.length, 1)
    assert.equal(sim.disruptions.length, initial.disruptions.length + 1)
    assert.equal(sim.recommendations.length, initial.recommendations.length + 2)
    const recovered = reducer(sim, { type: 'ACCEPT_RECOMMENDATION', id: sim.recommendations[0].id })
    assert.equal(recovered.recommendations[0].status, 'accepted')
    assert(Number.isFinite(computeMetrics(recovered).avgWait))
  }
  const allocated = reducer(state, { type: 'RUN_ALLOCATION', buses: 2 })
  assert(computeMetrics(allocated).avgWait <= computeMetrics(state).avgWait)
}
console.log('PASS: database route search, arrivals, metrics, 12 simulation/recovery cases and allocation.')
