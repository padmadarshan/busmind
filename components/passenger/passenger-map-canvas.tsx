'use client'

import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useEffect, useMemo } from 'react'
import { CircleMarker, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { useNetwork } from '@/lib/busmind/network-context'
import { crowdTone, interpolatePath } from '@/lib/busmind/utils'

const BUS_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6v6"/><path d="M16 6v6"/><path d="M2 12h20"/><path d="M18 18h2a1 1 0 0 0 1-1v-3a2 2 0 0 0-.6-1.4L18 10l-1.8-4.2A2 2 0 0 0 14.4 4.5H9.6a2 2 0 0 0-1.8 1.3L6 10l-2.4 2.6A2 2 0 0 0 3 14v3a1 1 0 0 0 1 1h2"/><circle cx="7.5" cy="18" r="2"/><circle cx="16.5" cy="18" r="2"/></svg>'

function busIcon(route: string) {
  return L.divIcon({
    className: 'bm-div-icon',
    html: `<div class="bm-bus">${BUS_SVG}<span>${route.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`)}</span></div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

function MapFocus({ corridorId, path }: { corridorId: string; path: [number, number][] }) {
  const map = useMap()

  useEffect(() => {
    const bounds = L.latLngBounds(path.map(([lat, lng]) => L.latLng(lat, lng)))
    map.fitBounds(bounds, { padding: [36, 36], animate: true })
    const timer = window.setTimeout(() => map.invalidateSize(), 60)
    return () => window.clearTimeout(timer)
  }, [corridorId, map, path])

  return null
}

export function PassengerMapCanvas({
  corridorId,
  highlightedStopId,
  onSelectStop,
}: {
  corridorId: string
  highlightedStopId?: string | null
  onSelectStop?: (stopId: string) => void
}) {
  const { getCorridor, snapshot } = useNetwork()
  const corridor = getCorridor(corridorId)
  const buses = useMemo(
    () => snapshot.buses.filter((bus) => bus.corridorId === corridor.id && bus.status !== 'unavailable'),
    [corridor.id, snapshot],
  )

  const center = useMemo<[number, number]>(() => {
    const lat = corridor.stops.reduce((total, stop) => total + stop.lat, 0) / corridor.stops.length
    const lng = corridor.stops.reduce((total, stop) => total + stop.lng, 0) / corridor.stops.length
    return [lat, lng]
  }, [corridor])

  return (
    <div className="relative h-full w-full">
      <MapContainer center={center} zoom={12} scrollWheelZoom={false} className="bm-map-light h-full w-full">
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        <MapFocus corridorId={corridor.id} path={corridor.path} />

        <Polyline
          positions={corridor.path}
          interactive={false}
          pathOptions={{ color: '#0d6b50', weight: 14, opacity: 0.12, lineCap: 'round', lineJoin: 'round' }}
        />
        <Polyline
          positions={corridor.path}
          interactive={false}
          pathOptions={{ color: '#0d6b50', weight: 4, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }}
        />

        {corridor.stops.map((stop) => {
          const highlighted = highlightedStopId === stop.id
          const tone = crowdTone(stop.crowd)
          return (
            <CircleMarker
              key={stop.id}
              center={[stop.lat, stop.lng]}
              radius={highlighted ? 9 : 6}
              pathOptions={{
                color: highlighted ? '#0d6b50' : '#ffffff',
                weight: highlighted ? 4 : 3,
                fillColor: highlighted ? '#24a879' : '#0d6b50',
                fillOpacity: 1,
              }}
              eventHandlers={onSelectStop ? { click: () => onSelectStop(stop.id) } : undefined}
            >
              <Tooltip direction="top" offset={[0, -10]} className="bm-tooltip">
                <span className="block font-semibold text-foreground">{stop.name}</span>
                <span className="block">
                  Crowd {stop.crowd}% · {tone.label} · {stop.dailyBoardings.toLocaleString('en-IN')} daily boardings
                </span>
              </Tooltip>
            </CircleMarker>
          )
        })}

        {buses.map((bus) => {
          const position = interpolatePath(corridor.path, bus.progress)
          return (
            <Marker
              key={bus.id}
              position={position}
              icon={busIcon(bus.route)}
              zIndexOffset={400}
              interactive={false}
            />
          )
        })}
      </MapContainer>

      <div className="pointer-events-none absolute top-3 right-3 z-[500] flex flex-col items-end gap-1.5">
        <span className="rounded-full border border-primary/20 bg-white/85 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-primary backdrop-blur">
          {corridor.code} · {corridor.shortName}
        </span>
        <span className="rounded-full border border-primary/15 bg-white/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground backdrop-blur">
          Simulated map
        </span>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-3 z-[500] hidden items-center gap-3 rounded-xl border border-primary/12 bg-white/85 px-3 py-2 text-[11px] text-muted-foreground backdrop-blur sm:flex">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-primary" aria-hidden />
          {corridor.routes.length} routes
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-2 border-white bg-primary shadow-sm" aria-hidden />
          {corridor.stops.length} stops
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="font-mono text-[9.5px] font-semibold text-primary">BUS</span>
          {buses.length} on road
        </span>
      </div>
    </div>
  )
}
