'use client'

import { useEffect } from 'react'
import { Toaster } from 'sonner'
import useSWR from 'swr'
import type { SessionProfile } from '@/lib/auth/profile'
import { REPORT_COLUMNS, type PassengerReportRow } from '@/lib/reports/types'
import { createClient } from '@/lib/supabase/client'
import { BusMindProvider, useBusMind } from '@/lib/busmind/store'
import { AnalyticsView } from './analytics-view'
import { CrowdView } from './crowd-view'
import { DisruptionsView } from './disruptions-view'
import { FleetView } from './fleet-view'
import { GovReportsView } from './gov-reports-view'
import { IncidentSheet } from './incident-sheet'
import { OverviewView } from './overview-view'
import { RecommendationsView } from './recommendations-view'
import { SettingsView } from './settings-view'
import { DesktopSidebar } from './sidebar'
import { SimulationView } from './simulation-view'
import { Topbar } from './topbar'

function Shell({
  profile,
  initialReports,
}: {
  profile: SessionProfile
  initialReports: PassengerReportRow[]
}) {
  const { state, dispatch } = useBusMind()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [state.view])

  const {
    data: reports = initialReports,
    mutate,
    isValidating,
  } = useSWR<PassengerReportRow[]>(
    ['gov-passenger-reports'],
    async () => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('passenger_reports')
        .select(REPORT_COLUMNS)
        .order('created_at', { ascending: false })
        .limit(100)
      if (error) throw error
      return (data ?? []) as PassengerReportRow[]
    },
    { fallbackData: initialReports, refreshInterval: 20000, revalidateOnFocus: true },
  )

  const awaitingReview = reports.filter((report) => report.status === 'submitted').length
  const openIssues = reports.filter((report) =>
    ['submitted', 'acknowledged', 'in_progress'].includes(report.status),
  ).length

  return (
    <div className="theme-gov relative min-h-svh overflow-hidden">
      <div className="flex min-h-svh">
        <DesktopSidebar reportCount={awaitingReview} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar profile={profile} reportCount={awaitingReview} />
          <main id="main" className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div key={state.view} className="animate-in fade-in-0 duration-200">
              {state.view === 'overview' ? (
                <OverviewView
                  reportedIssues={openIssues}
                  onOpenReports={() => dispatch({ type: 'SET_VIEW', view: 'reports' })}
                />
              ) : null}
              {state.view === 'disruptions' ? <DisruptionsView /> : null}
              {state.view === 'crowd' ? <CrowdView /> : null}
              {state.view === 'fleet' ? <FleetView /> : null}
              {state.view === 'recommendations' ? <RecommendationsView /> : null}
              {state.view === 'reports' ? (
                <GovReportsView reports={reports} refreshing={isValidating} onRefresh={() => mutate()} />
              ) : null}
              {state.view === 'analytics' ? <AnalyticsView /> : null}
              {state.view === 'simulation' ? <SimulationView /> : null}
              {state.view === 'settings' ? <SettingsView /> : null}
            </div>
          </main>
          <footer className="border-t border-border/60 px-4 py-4 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              <span>BusMind Recovery Radar · operator console for simulated Bengaluru corridors</span>
              <span className="font-mono">Simulated changes apply in this session only · passenger reports stored securely</span>
            </div>
          </footer>
        </div>
        <IncidentSheet />
      </div>

      <Toaster
        position="bottom-right"
        theme="dark"
        toastOptions={{
          style: {
            background: 'rgba(24, 36, 31, 0.96)',
            border: '1px solid rgba(54, 184, 138, 0.25)',
            color: '#e9eee9',
            borderRadius: '14px',
          },
        }}
      />
    </div>
  )
}

export function BusMindApp({
  profile,
  initialReports,
}: {
  profile: SessionProfile
  initialReports: PassengerReportRow[]
}) {
  return (
    <BusMindProvider>
      <Shell profile={profile} initialReports={initialReports} />
    </BusMindProvider>
  )
}
