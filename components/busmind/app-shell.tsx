'use client'

import { useEffect } from 'react'
import { BusMindProvider, useBusMind } from '@/lib/busmind/store'
import { AnalyticsView } from './analytics-view'
import { DisruptionsView } from './disruptions-view'
import { IncidentSheet } from './incident-sheet'
import { OverviewView } from './overview-view'
import { RecommendationsView } from './recommendations-view'
import { ReportsView } from './reports-view'
import { SettingsView } from './settings-view'
import { DesktopSidebar } from './sidebar'
import { SimulationView } from './simulation-view'
import { Topbar } from './topbar'

function Shell() {
  const { state } = useBusMind()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [state.view])

  return (
    <div className="flex min-h-svh bg-background">
      <DesktopSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="main" className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div key={state.view} className="animate-in fade-in-0 duration-200">
            {state.view === 'overview' ? <OverviewView /> : null}
            {state.view === 'disruptions' ? <DisruptionsView /> : null}
            {state.view === 'recommendations' ? <RecommendationsView /> : null}
            {state.view === 'reports' ? <ReportsView /> : null}
            {state.view === 'analytics' ? <AnalyticsView /> : null}
            {state.view === 'simulation' ? <SimulationView /> : null}
            {state.view === 'settings' ? <SettingsView /> : null}
          </div>
        </main>
        <footer className="border-t border-border/60 px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            <span>BusMind – Recovery Radar · simulated transit operations demo</span>
            <span className="font-mono">No live BMTC data · sample seed 2026.12</span>
          </div>
        </footer>
      </div>
      <IncidentSheet />
    </div>
  )
}

export function BusMindApp() {
  return (
    <BusMindProvider>
      <Shell />
    </BusMindProvider>
  )
}
