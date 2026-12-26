'use client'

import { ListFilter, SearchX, Siren } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { corridorDisruptions } from '@/lib/busmind/analytics'
import { useNetwork } from '@/lib/busmind/network-context'
import { useBusMind } from '@/lib/busmind/store'
import type { Disruption, RiskLevel } from '@/lib/busmind/types'
import { RISK_META, RISK_ORDER } from '@/lib/busmind/utils'
import { cn } from '@/lib/utils'
import { IncidentCard } from './incident-card'
import { EmptyState, PageHeader, SimulatedBadge } from './shared'

type RiskFilter = 'all' | RiskLevel
type StatusFilter = 'open' | 'active' | 'monitoring' | 'resolved' | 'all'
type SortKey = 'risk' | 'gap' | 'pax' | 'confidence'

const STATUS_LABELS: Record<StatusFilter, string> = {
  open: 'Open incidents',
  active: 'Active only',
  monitoring: 'Monitoring',
  resolved: 'Resolved',
  all: 'All statuses',
}

const SORT_LABELS: Record<SortKey, string> = {
  risk: 'Highest risk first',
  gap: 'Largest service gap',
  pax: 'Most passengers affected',
  confidence: 'Highest confidence',
}

function sortIncidents(items: Disruption[], sortKey: SortKey) {
  const list = [...items]
  if (sortKey === 'gap') return list.sort((a, b) => b.gapMin - a.gapMin)
  if (sortKey === 'pax') return list.sort((a, b) => b.passengersAffected - a.passengersAffected)
  if (sortKey === 'confidence') return list.sort((a, b) => b.confidence - a.confidence)
  return list.sort(
    (a, b) =>
      RISK_META[b.risk].weight - RISK_META[a.risk].weight || b.passengersAffected - a.passengersAffected,
  )
}

export function DisruptionsView() {
  const { getCorridor } = useNetwork()
  const { state, dispatch } = useBusMind()
  const corridor = getCorridor(state.corridorId)
  const all = corridorDisruptions(state)

  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('open')
  const [sortKey, setSortKey] = useState<SortKey>('risk')

  const counts = useMemo(() => {
    const base: Record<RiskLevel | 'all', number> = { all: 0, critical: 0, high: 0, medium: 0, low: 0 }
    for (const item of all) {
      if (statusFilter === 'open' && item.status === 'resolved') continue
      if (statusFilter === 'active' && item.status !== 'active') continue
      if (statusFilter === 'monitoring' && item.status !== 'monitoring') continue
      if (statusFilter === 'resolved' && item.status !== 'resolved') continue
      base.all += 1
      base[item.risk] += 1
    }
    return base
  }, [all, statusFilter])

  const filtered = useMemo(() => {
    const items = all.filter((item) => {
      if (riskFilter !== 'all' && item.risk !== riskFilter) return false
      if (statusFilter === 'open' && item.status === 'resolved') return false
      if (statusFilter === 'active' && item.status !== 'active') return false
      if (statusFilter === 'monitoring' && item.status !== 'monitoring') return false
      if (statusFilter === 'resolved' && item.status !== 'resolved') return false
      return true
    })
    return sortIncidents(items, sortKey)
  }, [all, riskFilter, sortKey, statusFilter])

  const filtersActive = riskFilter !== 'all' || statusFilter !== 'open' || sortKey !== 'risk'

  function resetFilters() {
    setRiskFilter('all')
    setStatusFilter('open')
    setSortKey('risk')
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Live disruptions · ${corridor.code}`}
        title="Active disruptions on this corridor"
        description={`Every detected and simulated incident on ${corridor.name}. Open a card for the incident timeline, recovery options and linked rider reports.`}
        actions={<SimulatedBadge />}
      />

      <section
        aria-label="Incident filters"
        className="flex flex-col gap-3 rounded-xl glass p-3.5 sm:p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by risk level">
            <span className="mr-1 hidden items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground sm:inline-flex">
              <ListFilter className="size-3.5" aria-hidden />
              Risk
            </span>
            {(['all', ...RISK_ORDER] as RiskFilter[]).map((risk) => {
              const active = riskFilter === risk
              return (
                <button
                  key={risk}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRiskFilter(risk)}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'border-primary/50 bg-primary/15 text-foreground'
                      : 'border-border glass-inset text-muted-foreground hover:border-border hover:text-foreground',
                  )}
                >
                  {risk !== 'all' ? (
                    <span className={cn('size-1.5 rounded-full', RISK_META[risk].dot)} aria-hidden />
                  ) : null}
                  {risk === 'all' ? 'All risks' : RISK_META[risk].label}
                  <span className="font-mono text-[10.5px] tabular text-muted-foreground">{counts[risk]}</span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                if (typeof value === 'string') setStatusFilter(value as StatusFilter)
              }}
            >
              <SelectTrigger className="h-8 w-[148px] border-border glass-inset text-xs" aria-label="Filter by status">
                <SelectValue>{() => STATUS_LABELS[statusFilter]}</SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                {(Object.keys(STATUS_LABELS) as StatusFilter[]).map((status) => (
                  <SelectItem key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sortKey}
              onValueChange={(value) => {
                if (typeof value === 'string') setSortKey(value as SortKey)
              }}
            >
              <SelectTrigger className="h-8 w-[184px] border-border glass-inset text-xs" aria-label="Sort incidents">
                <SelectValue>{() => SORT_LABELS[sortKey]}</SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {SORT_LABELS[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
          <span aria-live="polite">
            Showing <span className="font-mono font-medium text-foreground">{filtered.length}</span> of{' '}
            <span className="font-mono font-medium text-foreground">{all.length}</span> incidents on {corridor.code}
          </span>
          {filtersActive ? (
            <Button variant="ghost" size="xs" onClick={resetFilters}>
              Reset filters
            </Button>
          ) : (
            <span>Default view shows open incidents, highest risk first</span>
          )}
        </div>
      </section>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((incident) => (
            <IncidentCard
              key={incident.id}
              incident={incident}
              onOpen={(id) => dispatch({ type: 'OPEN_INCIDENT', id })}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<SearchX className="size-5" aria-hidden />}
          title="No incidents match these filters"
          description="Try a different risk level or status, or reset the filters to see every incident on this corridor."
        />
      )}

      <div className="flex items-start gap-2 rounded-xl border border-dashed border-border px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
        <Siren className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        Incidents are detected from simulated headway monitoring, vehicle telemetry and rider reports. No live BMTC
        feed is connected to this dashboard.
      </div>
    </div>
  )
}
