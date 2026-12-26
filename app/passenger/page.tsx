import { loadNetwork } from '@/lib/busmind/network-server'
import { NetworkProvider } from '@/lib/busmind/network-context'
import { NetworkUnavailable } from '@/components/shared/network-unavailable'
import type { Metadata } from 'next'
import { PassengerShell } from '@/components/passenger/passenger-shell'
import { getSessionProfile } from '@/lib/auth/profile'
import { REPORT_COLUMNS, type PassengerReportRow } from '@/lib/reports/types'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Passenger portal — BusMind',
  description:
    'Check upcoming buses, occupancy, routes and nearby stops on Bengaluru corridors, and report issues to transport operators.',
}

export default async function PassengerPage() {
  const profile = await getSessionProfile()

  let initialReports: PassengerReportRow[] = []
  if (profile) {
    const supabase = await createClient()
    const { data } = await supabase
      .from('passenger_reports')
      .select(REPORT_COLUMNS)
      .eq('user_id', profile.userId)
      .order('created_at', { ascending: false })
      .limit(50)
    initialReports = (data as PassengerReportRow[] | null) ?? []
  }

  const snapshot = await loadNetwork()
  if (!snapshot) return <NetworkUnavailable />
  return <NetworkProvider snapshot={snapshot}><PassengerShell profile={profile} initialReports={initialReports} /></NetworkProvider>
}
