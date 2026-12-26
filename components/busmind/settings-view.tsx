'use client'

import { BellRing, Database, Layers, RotateCcw, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useNetwork } from '@/lib/busmind/network-context'
import { useBusMind } from '@/lib/busmind/store'
import type { Settings } from '@/lib/busmind/types'
import { EmailOutboxPanel } from './email-outbox-panel'
import { GtfsDatasetPanel } from './gtfs-dataset-panel'
import { PageHeader, Panel, SimulatedBadge } from './shared'

function ToggleRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
}: {
  id: string
  label: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <label htmlFor={id} className="cursor-pointer text-sm font-medium leading-snug text-foreground">
          {label}
        </label>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground text-pretty">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} className="mt-0.5" />
    </div>
  )
}

export function SettingsView() {
  const { CORRIDORS, getCorridor } = useNetwork()
  const { state, dispatch } = useBusMind()
  const corridor = getCorridor(state.corridorId)
  const { settings } = state

  function setSetting(key: keyof Settings) {
    return (value: boolean) => dispatch({ type: 'SET_SETTING', key, value })
  }

  function resetDemo() {
    dispatch({ type: 'RESET_DEMO' })
    toast('Demo data reset', {
      description: 'Incidents, recovery history, alerts and map layers are back to the seeded defaults.',
    })
  }

  const totalStops = CORRIDORS.reduce((total, item) => total + item.stops.length, 0)
  const totalRoutes = CORRIDORS.reduce((total, item) => total + item.routes.length, 0)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings"
        title="Operations settings"
        description="Tune map layers, alert behaviour and how recovery plans close incidents. Preferences apply to this browser session; resetting or reloading restores the seeded demo state."
        actions={<SimulatedBadge />}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel
          title="Map layers"
          description="Controls which layers render on the live corridor map"
          action={<Layers className="size-4 text-muted-foreground" aria-hidden />}
          bodyClassName="divide-y divide-border/70 px-4 py-4 sm:px-5"
        >
          <ToggleRow
            id="setting-map-buses"
            label="Bus positions"
            description="Show route pills for each tracked vehicle on the selected corridor, coloured by running status."
            checked={settings.mapBuses}
            onCheckedChange={setSetting('mapBuses')}
          />
          <ToggleRow
            id="setting-map-crowd"
            label="Crowd density"
            description="Overlay stop-level crowd circles that scale with the live crowd index and switch colour past 60% and 80%."
            checked={settings.mapCrowd}
            onCheckedChange={setSetting('mapCrowd')}
          />
          <ToggleRow
            id="setting-map-incidents"
            label="Disruption markers"
            description="Show pulsing incident markers for open disruptions. Clicking a marker opens the incident details."
            checked={settings.mapDisruptions}
            onCheckedChange={setSetting('mapDisruptions')}
          />
          <ToggleRow
            id="setting-map-stops"
            label="Bus stops and tooltips"
            description="Show every stop along the corridor. Hover a stop to see its crowd index and daily boardings."
            checked={settings.mapStops}
            onCheckedChange={setSetting('mapStops')}
          />
        </Panel>

        <div className="flex flex-col gap-4">
          <Panel
            title="Alerts"
            description="New alerts appear in the bell menu in the top bar"
            action={<BellRing className="size-4 text-muted-foreground" aria-hidden />}
            bodyClassName="divide-y divide-border/70 px-4 py-4 sm:px-5"
          >
            <ToggleRow
              id="setting-alert-critical"
              label="Critical incident alerts"
              description="Raise a notification when a simulation creates a critical-risk disruption, including the service gap and passengers affected."
              checked={settings.alertCritical}
              onCheckedChange={setSetting('alertCritical')}
            />
            <ToggleRow
              id="setting-alert-recommendations"
              label="Recovery plan alerts"
              description="Raise a notification whenever a simulation drafts new recovery options for dispatch."
              checked={settings.alertRecommendations}
              onCheckedChange={setSetting('alertRecommendations')}
            />
          </Panel>

          <Panel
            title="Incident handling"
            description="How applying a recovery plan affects its incident"
            action={<SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden />}
            bodyClassName="px-4 py-4 sm:px-5"
          >
            <ToggleRow
              id="setting-auto-resolve"
              label="Auto-resolve incident when a plan is applied"
              description="When off, applying a plan downgrades the incident to monitoring with residual passengers and keeps alternate plans open."
              checked={settings.autoResolveLinked}
              onCheckedChange={setSetting('autoResolveLinked')}
            />
            <p className="mt-4 flex items-start gap-2 rounded-lg border border-border glass-inset px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
              {settings.autoResolveLinked
                ? 'Current behaviour: applying one plan closes the incident, marks sibling plans as dismissed, restores reserved buses and clears linked crowd surges.'
                : 'Current behaviour: applying a plan reduces the gap and passenger count, moves the incident to monitoring, and leaves alternate plans pending until the incident fully closes.'}
            </p>
          </Panel>
        </div>

        <Panel
          title="Data & demo"
          description="What this workspace is running on"
          className="lg:col-span-2"
          action={<Database className="size-4 text-muted-foreground" aria-hidden />}
          bodyClassName="flex flex-col gap-4 px-4 py-4 sm:px-5"
        >
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
            <div className="glass-inset px-3.5 py-3">
              <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Data source</dt>
              <dd className="mt-1 text-xs font-medium text-foreground">BMTC GTFS + simulated operations</dd>
              <dd className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">Database-backed demo baseline</dd>
            </div>
            <div className="glass-inset px-3.5 py-3">
              <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Network model</dt>
              <dd className="mt-1 text-xs font-medium text-foreground">
                {CORRIDORS.length} corridors · {totalStops} stops
              </dd>
              <dd className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">{totalRoutes} demo routes</dd>
            </div>
            <div className="glass-inset px-3.5 py-3">
              <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Recovery model</dt>
              <dd className="mt-1 text-xs font-medium text-foreground">Recovery Radar</dd>
              <dd className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">rules + weighted scoring</dd>
            </div>
            <div className="glass-inset px-3.5 py-3">
              <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Simulation target</dt>
              <dd className="mt-1 text-xs font-medium text-foreground">
                {corridor.code} · {corridor.shortName}
              </dd>
              <dd className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">
                {state.simulations.length} run{state.simulations.length === 1 ? '' : 's'} this session
              </dd>
            </div>
          </dl>

          <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
            BusMind is not connected to any live BMTC or Karnataka State Transport feed. Stop names, coordinates and route
            codes come from the BMTC GTFS demo dataset stored in Supabase; incidents, passenger estimates, bus positions and recovery suggestions use simulated data. Real passenger submissions are stored separately. Changing the corridor selector in the top bar changes
            which corridor the simulation runs against.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={resetDemo}>
              <RotateCcw aria-hidden />
              Reset demo data
            </Button>
            <span className="text-[11px] text-muted-foreground">
              Restores the seeded incidents, recovery history, alerts and map layer defaults.
            </span>
          </div>
        </Panel>

        <GtfsDatasetPanel />

        <EmailOutboxPanel />
      </div>
    </div>
  )
}
