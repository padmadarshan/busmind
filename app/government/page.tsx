import { loadNetwork } from '@/lib/busmind/network-server'
import { NetworkProvider } from '@/lib/busmind/network-context'
import { NetworkUnavailable } from '@/components/shared/network-unavailable'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { BusMindApp } from '@/components/busmind/app-shell'
import { getSessionProfile } from '@/lib/auth/profile'
import { REPORT_COLUMNS, type PassengerReportRow } from '@/lib/reports/types'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Operator console — BusMind Recovery Radar',
  description:
    'Government and transport operator console for disruption monitoring, crowd and fleet management, recovery recommendations and passenger reports.',
}

export default async function GovernmentPage() {
  const profile = await getSessionProfile()
  if (!profile || profile.role !== 'government') {
    redirect('/government-login')
  }

  const supabase = await createClient()
  const { data } = await supabase
    .from('passenger_reports')
    .select(REPORT_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(100)

  const initialReports = (data as PassengerReportRow[] | null) ?? []

  const snapshot = await loadNetwork()
  if (!snapshot) return <NetworkUnavailable />
  return <NetworkProvider snapshot={snapshot}><BusMindApp profile={profile} initialReports={initialReports} /></NetworkProvider>
}
