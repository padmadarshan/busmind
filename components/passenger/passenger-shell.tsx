'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  BusFront,
  ChevronDown,
  ClipboardList,
  FlaskConical,
  Home,
  LogOut,
  MessageSquarePlus,
  Radar,
  Route as RouteIcon,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'
import useSWR from 'swr'
import { Toaster } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { BrandLogo } from '@/components/shared/brand'
import type { SessionProfile } from '@/lib/auth/profile'
import { useNetwork } from '@/lib/busmind/network-context'
import { REPORT_COLUMNS, type PassengerReportRow } from '@/lib/reports/types'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { FindBusesView } from './find-buses-view'
import { HomeView } from './home-view'
import { MyReportsView } from './my-reports-view'
import { ReportIssueView } from './report-issue-view'
import { RoutesStopsView } from './routes-stops-view'

export type PassengerView = 'home' | 'find' | 'routes' | 'report' | 'reports'

const NAV: { id: PassengerView; label: string; shortLabel: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home },
  { id: 'find', label: 'Find Buses', shortLabel: 'Buses', icon: Search },
  { id: 'routes', label: 'Routes & Stops', shortLabel: 'Routes', icon: RouteIcon },
  { id: 'report', label: 'Report an Issue', shortLabel: 'Report', icon: MessageSquarePlus },
  { id: 'reports', label: 'My Reports', shortLabel: 'Reports', icon: ClipboardList },
]

const VIEW_META: Record<PassengerView, { eyebrow: string; title: string }> = {
  home: { eyebrow: 'Passenger home', title: 'Your Bengaluru commute' },
  find: { eyebrow: 'Find buses', title: 'Find the next bus for you' },
  routes: { eyebrow: 'Routes & stops', title: 'Routes and stops on your corridor' },
  report: { eyebrow: 'Report an issue', title: 'Tell operators what you saw' },
  reports: { eyebrow: 'My reports', title: 'Your reports and operator updates' },
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'BM'
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase()
}

function CorridorPicker({ corridorId, onChange }: { corridorId: string; onChange: (id: string) => void }) {
  const { CORRIDORS, getCorridor } = useNetwork()
  const corridor = getCorridor(corridorId)
  return (
    <Select
      value={corridorId}
      onValueChange={(value) => {
        if (typeof value === 'string' && value !== corridorId) onChange(value)
      }}
    >
      <SelectTrigger
        className="glass-input h-10 w-full gap-2 rounded-xl px-3 text-[13px] md:w-[300px] xl:w-[340px]"
        aria-label={`Corridor: ${corridor.code} ${corridor.name}`}
      >
        <RouteIcon className="size-4 shrink-0 text-primary" aria-hidden />
        <SelectValue>
          {() => (
            <span className="flex min-w-0 items-center gap-2">
              <span className="font-mono text-[11px] font-semibold text-primary">{corridor.code}</span>
              <span className="truncate text-foreground">{corridor.name}</span>
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="start" className="min-w-[300px] sm:min-w-[360px]">
        {CORRIDORS.map((item) => (
          <SelectItem key={item.id} value={item.id} className="py-2">
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-primary">{item.code}</span>
                <span className="truncate text-sm text-foreground">{item.name}</span>
              </span>
              <span className="text-[11px] text-muted-foreground">
                {item.shortName} · {item.routes.join(' · ')}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function PassengerShell({
  profile,
  initialReports,
}: {
  profile: SessionProfile | null
  initialReports: PassengerReportRow[]
}) {
  const { CORRIDORS } = useNetwork()
  const router = useRouter()
  const [view, setView] = useState<PassengerView>('home')
  const [corridorId, setCorridorId] = useState(CORRIDORS[0].id)
  const [findQuery, setFindQuery] = useState('')
  const [selectedRouteHint, setSelectedRouteHint] = useState<string | null>(null)

  const {
    data: reports = initialReports,
    mutate,
    isValidating,
  } = useSWR<PassengerReportRow[]>(
    profile ? ['passenger-reports', profile.userId] : null,
    async () => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('passenger_reports')
        .select(REPORT_COLUMNS)
        .eq('user_id', profile?.userId ?? '')
        .order('created_at', { ascending: false })
        .limit(50)
      if (error) throw error
      return (data ?? []) as PassengerReportRow[]
    },
    { fallbackData: initialReports, refreshInterval: 20000, revalidateOnFocus: true },
  )

  const displayName = profile?.displayName || profile?.email?.split('@')[0] || 'traveller'
  const isGuest = !profile
  const openReports = profile
    ? reports.filter((report) => ['submitted', 'acknowledged', 'in_progress'].includes(report.status)).length
    : 0

  function navigate(next: PassengerView) {
    setView(next)
    window.scrollTo(0, 0)
  }

  function openFind(query: string) {
    setFindQuery(query)
    setSelectedRouteHint(null)
    navigate('find')
  }

  function openRoute(route: string, nextCorridorId?: string) {
    if (nextCorridorId) setCorridorId(nextCorridorId)
    setSelectedRouteHint(route)
    navigate('routes')
  }

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace('/passenger-login')
    router.refresh()
  }

  const meta = VIEW_META[view]

  return (
    <div className="theme-passenger relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="bm-aurora -top-28 -left-24 size-[380px] bg-[#9be3c8]" />
        <span className="bm-aurora top-24 right-[-140px] size-[360px] bg-[#c7ebdc]" />
        <span className="bm-aurora bottom-[-140px] left-1/4 size-[380px] bg-[#bfe6d4]" />
      </div>

      <div className="relative flex">
        <aside className="glass-sidebar sticky top-0 hidden h-svh w-[270px] shrink-0 flex-col border-r border-sidebar-border lg:flex">
          <div className="px-5 pt-5 pb-4">
            <Link href="/" aria-label="BusMind home" className="inline-flex rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <BrandLogo tagline="Passenger portal" />
            </Link>
          </div>

          <nav aria-label="Passenger navigation" className="flex flex-1 flex-col gap-1 px-3">
            {NAV.map((item) => {
              const Icon = item.icon
              const active = view === item.id
              const count = item.id === 'reports' ? reports.length : 0
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'bg-gradient-to-r from-primary/15 to-[#24a879]/10 text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] ring-1 ring-primary/15'
                      : 'text-foreground/70 hover:bg-white/55 hover:text-foreground',
                  )}
                >
                  {active ? (
                    <span className="absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary" aria-hidden />
                  ) : null}
                  <Icon className={cn('size-4 shrink-0', active ? 'text-primary' : 'text-muted-foreground group-hover:text-primary')} aria-hidden />
                  <span className="flex-1 truncate">{item.label}</span>
                  {count > 0 ? (
                    <span
                      className={cn(
                        'inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1.5 font-mono text-[10.5px] font-semibold tabular',
                        active ? 'bg-primary/15 text-primary' : 'bg-white/65 text-muted-foreground',
                      )}
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </nav>

          <div className="p-4">
            {profile ? (
              <div className="glass-inset rounded-2xl p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                    {initials(displayName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">{displayName}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{profile.email}</p>
                  </div>
                </div>
                <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">
                  {openReports > 0
                    ? `${openReports} report${openReports === 1 ? '' : 's'} still being handled by operators.`
                    : 'All your reports are up to date.'}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#153f33] p-4 text-white shadow-[0_20px_40px_-24px_rgba(13,43,34,0.8)]">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <ClipboardList className="size-4 text-[#8fe0c2]" aria-hidden />
                  Track your reports
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#b9d6c9]">
                  Sign in to follow operator updates on issues you report. Guests can still browse and report.
                </p>
                <Link
                  href="/passenger-login"
                  className="mt-3 inline-flex h-8 items-center justify-center rounded-lg bg-[#36b88a] px-3 text-xs font-semibold text-[#062117] transition-colors hover:bg-[#45c796]"
                >
                  Sign in or register
                </Link>
              </div>
            )}
            <p className="mt-3 flex items-start gap-1.5 px-1 text-[10.5px] leading-relaxed text-muted-foreground">
              <FlaskConical className="mt-0.5 size-3 shrink-0" aria-hidden />
              BMTC GTFS stops & routes · simulated operations. Reports are stored securely for this demo.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="glass-bar sticky top-0 z-30 border-b border-border/60">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
              <Link href="/" className="shrink-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden" aria-label="BusMind home">
                <BrandLogo tagline="Passenger" markClassName="size-8" wordClassName="text-[14px]" taglineClassName="text-[8px]" />
              </Link>
              <div className="hidden min-w-0 lg:block">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">{meta.eyebrow}</p>
                <p className="truncate text-sm font-semibold text-foreground">{meta.title}</p>
              </div>

              <div className="ml-auto flex min-w-0 items-center gap-2">
                <div className="hidden min-w-0 md:block">
                  <CorridorPicker corridorId={corridorId} onChange={setCorridorId} />
                </div>
                <span className="hidden items-center gap-1.5 rounded-full border border-primary/15 bg-white/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground xl:inline-flex">
                  <FlaskConical className="size-3" aria-hidden />
                  Simulated
                </span>
                {profile ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <button
                          type="button"
                          className="glass-input flex h-10 items-center gap-2 rounded-xl px-2 pr-3 text-left outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring"
                          aria-label={`Account menu for ${displayName}`}
                        />
                      }
                    >
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-[10.5px] font-semibold text-primary-foreground">
                        {initials(displayName)}
                      </span>
                      <span className="hidden min-w-0 leading-tight sm:flex sm:flex-col">
                        <span className="truncate text-xs font-medium text-foreground">{displayName}</span>
                        <span className="truncate text-[10px] text-muted-foreground">Passenger</span>
                      </span>
                      <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60 p-1.5">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="px-2 py-1.5 text-xs text-muted-foreground">Signed in as</DropdownMenuLabel>
                        <div className="px-2 pb-2">
                          <p className="text-sm font-medium text-foreground">{displayName}</p>
                          <p className="truncate text-[11px] text-muted-foreground">{profile.email}</p>
                        </div>
                      </DropdownMenuGroup>
                      <DropdownMenuSeparator />
                      {profile.role === 'government' ? (
                        <DropdownMenuItem
                          onClick={() => router.push('/government')}
                          className="gap-2 px-2 py-2 text-xs"
                        >
                          <ShieldCheck className="size-3.5" aria-hidden />
                          Open operator console
                        </DropdownMenuItem>
                      ) : null}
                      <DropdownMenuItem onClick={() => navigate('reports')} className="gap-2 px-2 py-2 text-xs">
                        <ClipboardList className="size-3.5" aria-hidden />
                        My reports
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={signOut} className="gap-2 px-2 py-2 text-xs">
                        <LogOut className="size-3.5" aria-hidden />
                        Sign out
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="hidden items-center rounded-full border border-primary/15 bg-white/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:inline-flex">
                      Guest
                    </span>
                    <Link
                      href="/passenger-login"
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground emerald-glow transition-all hover:-translate-y-0.5 hover:bg-primary/90"
                    >
                      Sign in
                    </Link>
                  </div>
                )}
              </div>
            </div>
            <div className="border-t border-border/50 px-4 pt-2.5 pb-3 sm:px-6 md:hidden">
              <CorridorPicker corridorId={corridorId} onChange={setCorridorId} />
            </div>
          </header>

          <main id="main" className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">
            <div key={view} className="animate-in fade-in-0 duration-200">
              {view === 'home' ? (
                <HomeView
                  displayName={displayName}
                  isGuest={isGuest}
                  corridorId={corridorId}
                  onSearch={openFind}
                  onOpenRoute={openRoute}
                  onNavigate={navigate}
                />
              ) : null}
              {view === 'find' ? <FindBusesView initialQuery={findQuery} onOpenRoute={openRoute} corridorId={corridorId} /> : null}
              {view === 'routes' ? (
                <RoutesStopsView corridorId={corridorId} initialRoute={selectedRouteHint} onOpenFind={openFind} />
              ) : null}
              {view === 'report' ? (
                <ReportIssueView
                  profile={profile}
                  defaultCorridorId={corridorId}
                  onSubmitted={async () => {
                    await mutate()
                  }}
                  onViewReports={() => navigate('reports')}
                />
              ) : null}
              {view === 'reports' ? (
                <MyReportsView
                  profile={profile}
                  reports={reports}
                  refreshing={isValidating}
                  onRefresh={() => mutate()}
                  onGoReport={() => navigate('report')}
                />
              ) : null}
            </div>
          </main>

          <footer className="hidden border-t border-primary/10 px-8 py-4 text-[11px] text-muted-foreground lg:block">
            <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-2">
              <span>BusMind passenger portal · BMTC GTFS stops · simulated operations</span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Radar className="size-3.5" aria-hidden />
                Shared with the operator console
              </span>
            </div>
          </footer>
        </div>
      </div>

      <nav
        aria-label="Passenger navigation mobile"
        className="glass-strong fixed bottom-3 left-3 right-3 z-40 grid grid-cols-5 gap-1 rounded-2xl p-1.5 shadow-[0_24px_48px_-20px_rgba(13,107,80,0.45)] lg:hidden"
      >
        {NAV.map((item) => {
          const Icon = item.icon
          const active = view === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active ? 'bg-white text-primary shadow-[0_8px_20px_-12px_rgba(13,107,80,0.5)]' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
              {item.shortLabel}
            </button>
          )
        })}
      </nav>

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'rgba(255,255,255,0.94)',
            border: '1px solid rgba(13,107,80,0.16)',
            color: '#253b35',
            borderRadius: '14px',
            boxShadow: '0 24px 48px -24px rgba(13,107,80,0.4)',
          },
        }}
      />
    </div>
  )
}
