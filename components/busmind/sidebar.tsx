'use client'

import {
  ChartColumn,
  FlaskConical,
  LayoutDashboard,
  MessageSquareWarning,
  Radar,
  Settings as SettingsIcon,
  Siren,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { computeMetrics, pendingRecommendations } from '@/lib/busmind/analytics'
import { useBusMind } from '@/lib/busmind/store'
import type { ViewId } from '@/lib/busmind/types'
import { cn } from '@/lib/utils'

interface NavItem {
  id: ViewId
  label: string
  shortLabel: string
  icon: LucideIcon
  count?: number
  countTone?: 'critical' | 'primary' | 'muted'
}

export const NAV_GROUPS: { label: string; items: Omit<NavItem, 'count' | 'countTone'>[] }[] = [
  {
    label: 'Operations',
    items: [
      { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
      { id: 'disruptions', label: 'Live Disruptions', shortLabel: 'Disruptions', icon: Siren },
      { id: 'recommendations', label: 'Recovery Recommendations', shortLabel: 'Recovery', icon: Sparkles },
      { id: 'reports', label: 'Passenger Reports', shortLabel: 'Reports', icon: MessageSquareWarning },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { id: 'analytics', label: 'Corridor Analytics', shortLabel: 'Analytics', icon: ChartColumn },
      { id: 'simulation', label: 'Simulation Lab', shortLabel: 'Simulation', icon: FlaskConical },
    ],
  },
  {
    label: 'System',
    items: [{ id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: SettingsIcon }],
  },
]

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-primary/15 text-primary ring-1 ring-primary/35">
        <span className="bm-logo-sweep" aria-hidden />
        <Radar className="relative size-[18px]" aria-hidden />
      </span>
      {compact ? null : (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-tight text-foreground">BusMind</span>
          <span className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.2em] text-muted-foreground">
            Recovery Radar
          </span>
        </span>
      )}
    </div>
  )
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { state, dispatch } = useBusMind()
  const metrics = computeMetrics(state)
  const pending = pendingRecommendations(state)
  const newReports = state.reports.filter(
    (report) => report.corridorId === state.corridorId && report.status === 'new',
  ).length
  const corridorRuns = state.simulations.filter((run) => run.corridorId === state.corridorId).length

  const counts: Partial<Record<ViewId, { value: number; tone: NonNullable<NavItem['countTone']> }>> = {
    disruptions: { value: metrics.activeCount, tone: 'critical' },
    recommendations: { value: pending.length, tone: 'primary' },
    reports: { value: newReports, tone: 'primary' },
    simulation: { value: corridorRuns, tone: 'muted' },
  }

  function go(view: ViewId) {
    dispatch({ type: 'SET_VIEW', view })
    onNavigate?.()
  }

  return (
    <div className="flex h-full flex-col gap-6 px-3 py-5">
      <button
        type="button"
        onClick={() => go('overview')}
        className="mx-1.5 flex items-center rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="BusMind home"
      >
        <BrandMark />
      </button>

      <nav aria-label="Primary" className="flex flex-1 flex-col gap-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 pb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground/75">
              {group.label}
            </p>
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const active = state.view === item.id
                const count = counts[item.id]
                const Icon = item.icon
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => go(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        active
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                          : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                      )}
                    >
                      {active ? (
                        <span
                          className="absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary"
                          aria-hidden
                        />
                      ) : null}
                      <Icon
                        className={cn('size-4 shrink-0', active ? 'text-primary' : 'text-muted-foreground group-hover:text-sidebar-foreground')}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {count && count.value > 0 ? (
                        <span
                          className={cn(
                            'inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1.5 font-mono text-[10.5px] font-semibold tabular',
                            count.tone === 'critical' && 'bg-critical/15 text-critical',
                            count.tone === 'primary' && 'bg-primary/15 text-primary',
                            count.tone === 'muted' && 'bg-sidebar-accent text-muted-foreground',
                          )}
                        >
                          {count.value}
                        </span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mx-1 rounded-xl border border-sidebar-border bg-background/45 p-3">
        <div className="flex items-center gap-2">
          <span className="bm-live-dot text-success" aria-hidden />
          <span className="text-xs font-medium text-foreground">Demo environment</span>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          Simulated Bengaluru corridor network. Not connected to live BMTC or Karnataka transit feeds.
        </p>
        <p className="mt-2 font-mono text-[10px] text-muted-foreground/80">Recovery model v2.4 · seed 2026.12</p>
      </div>
    </div>
  )
}

export function DesktopSidebar() {
  return (
    <aside className="sticky top-0 hidden h-svh w-[284px] shrink-0 border-r border-sidebar-border bg-sidebar lg:block">
      <SidebarContent />
    </aside>
  )
}
