'use client'

import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useEffect, useMemo } from 'react'
import { Circle, CircleMarker, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { useNetwork } from '@/lib/busmind/network-context'
import { stopCrowd } from '@/lib/busmind/analytics'
import { useBusMind } from '@/lib/busmind/store'
import type { Bus, Disruption } from '@/lib/busmind/types'
import { RISK_META, crowdTone, formatNumber, interpolatePath } from '@/lib/busmind/utils'

const BUS_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6v6"/><path d="M16 6v6"/><path d="M2 12h20"/><path d="M18 18h2a1 1 0 0 0 1-1v-3a2 2 0 0 0-.6-1.4L18 10l-1.8-4.2A2 2 0 0 0 14.4 4.5H9.6a2 2 0 0 0-1.8 1.3L6 10l-2.4 2.6A2 2 0 0 0 3 14v3a1 1 0 0 0 1 1h2"/><circle cx="7.5" cy="18" r="2"/><circle cx="16.5" cy="18" r="2"/></svg>'

const ALERT_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>'

function busIcon(bus: Bus) {
  return L.divIcon({
    className: 'bm-div-icon',
    html: `<div class="bm-bus" data-status="${bus.status}">${BUS_SVG}<span>${bus.route.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`)}</span></div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

function incidentIcon(risk: Disruption['risk']) {
  const meta = RISK_META[risk]
  return L.divIcon({
    className: 'bm-div-icon',
    html: `<div class="bm-incident"><span class="bm-incident-ring" style="background:${meta.hex}"></span><span class="bm-incident-core" style="background:${meta.hex}">${ALERT_SVG}</span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  })
}

function MapFocus({ corridorId, path }: { corridorId: string; path: [number, number][] }) {
  const map = useMap()

  useEffect(() => {
    const bounds = L.latLngBounds(path.map(([lat, lng]) => L.latLng(lat, lng)))
    map.fitBounds(bounds, { padding: [42, 42], animate: true })
    const timer = window.setTimeout(() => map.invalidateSize(), 60)
    return () => window.clearTimeout(timer)
  }, [corridorId, map, path])

  return null
}

export function CorridorMapCanvas({ corridorId }: { corridorId: string }) {
  const { getCorridor } = useNetwork()
  const { state, dispatch } = useBusMind()
  const corridor = getCorridor(corridorId)
  const { settings } = state

  const center = useMemo<[number, number]>(() => {
    const lat = corridor.stops.reduce((total, stop) => total + stop.lat, 0) / corridor.stops.length
    const lng = corridor.stops.reduce((total, stop) => total + stop.lng, 0) / corridor.stops.length
    return [lat, lng]
  }, [corridor])

  const incidents = state.disruptions.filter(
    (item) => item.corridorId === corridor.id && item.status !== 'resolved',
  )
  const buses = state.buses.filter((bus) => bus.corridorId === corridor.id)
  const duplicateCount: Record<string, number> = {}

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom={false}
        className="bm-map h-full w-full"
        attributionControl
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        <MapFocus corridorId={corridor.id} path={corridor.path} />

        {settings.mapCrowd
          ? corridor.stops.map((stop) => {
              const crowd = stopCrowd(state, stop)
              const tone = crowdTone(crowd)
              return (
                <Circle
                  key={`crowd-${stop.id}`}
                  center={[stop.lat, stop.lng]}
                  radius={42 + crowd * 2.2}
                  interactive={false}
                  pathOptions={{
                    color: tone.hex,
                    fillColor: tone.hex,
                    fillOpacity: 0.14,
                    opacity: 0.42,
                    weight: 1,
                  }}
                />
              )
            })
          : null}

        <Polyline
          positions={corridor.path}
          interactive={false}
          pathOptions={{ color: '#36b88a', weight: 14, opacity: 0.13, lineCap: 'round', lineJoin: 'round' }}
        />
        <Polyline
          positions={corridor.path}
          interactive={false}
          pathOptions={{ color: '#36b88a', weight: 3.5, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }}
        />

        {settings.mapStops
          ? corridor.stops.map((stop) => {
              const crowd = stopCrowd(state, stop)
              const tone = crowdTone(crowd)
              return (
                <CircleMarker
                  key={stop.id}
                  center={[stop.lat, stop.lng]}
                  radius={5}
                  pathOptions={{ color: '#12201a', weight: 2, fillColor: '#e9f6ef', fillOpacity: 1 }}
                >
                  <Tooltip direction="top" offset={[0, -8]} className="bm-tooltip">
                    <span className="block font-semibold">{stop.name}</span>
                    <span className="block text-muted-foreground">
                      Crowd {crowd}% · {tone.label} · {formatNumber(stop.dailyBoardings)} daily boardings
                    </span>
                  </Tooltip>
                </CircleMarker>
              )
            })
          : null}

        {settings.mapBuses
          ? buses.map((bus) => {
              const position = interpolatePath(corridor.path, bus.progress)
              return (
                <Marker
                  key={bus.id}
                  position={position}
                  icon={busIcon(bus)}
                  zIndexOffset={400}
                  interactive={false}
                />
              )
            })
          : null}

        {settings.mapDisruptions
          ? incidents.map((incident) => {
              const stop = corridor.stops.find((item) => item.id === incident.stopId)
              if (!stop) return null
              const seen = duplicateCount[incident.stopId] ?? 0
              duplicateCount[incident.stopId] = seen + 1
              const offset = seen * 0.0014
              return (
                <Marker
                  key={incident.id}
                  position={[stop.lat + offset, stop.lng - offset]}
                  icon={incidentIcon(incident.risk)}
                  zIndexOffset={600}
                  eventHandlers={{ click: () => dispatch({ type: 'OPEN_INCIDENT', id: incident.id }) }}
                >
                  <Tooltip direction="top" offset={[0, -16]} className="bm-tooltip">
                    <span className="block font-semibold">
                      {incident.route} · {RISK_META[incident.risk].label}
                    </span>
                    <span className="block text-muted-foreground">
                      {incident.title} · {incident.passengersAffected} passengers
                    </span>
                  </Tooltip>
                </Marker>
              )
            })
          : null}
      </MapContainer>

      <div className="pointer-events-none absolute top-3 right-3 z-[500] flex flex-col items-end gap-1.5">
        <span className="rounded-full border border-border glass-strong px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-primary backdrop-blur">
          {corridor.code} · {corridor.shortName}
        </span>
        <span className="rounded-full border border-border bg-background/85 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground backdrop-blur">
          Simulated feed
        </span>
      </div>

      <div className="pointer-events-none absolute bottom-5 left-3 z-[500] hidden rounded-lg border border-border glass-strong px-3 py-2.5 backdrop-blur sm:block">
        <ul className="flex flex-col gap-1.5 text-[11px] text-muted-foreground">
          <li className="flex items-center gap-2">
            <span className="h-[3px] w-5 rounded-full bg-primary" aria-hidden />
            Corridor route
          </li>
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-full border-2 border-background bg-[#e9f6ef]" aria-hidden />
            Bus stop · hover for crowd
          </li>
          <li className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-primary/70 bg-[var(--map-pill-bg)] px-1.5 font-mono text-[9px] text-foreground" aria-hidden>
              <span className="size-1.5 rounded-full bg-primary" />
              401-BJ
            </span>
            Bus on route
          </li>
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-full border border-critical bg-critical/30" aria-hidden />
            Disruption · click for details
          </li>
        </ul>
      </div>
    </div>
  )
}
