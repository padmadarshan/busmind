'use client'

import {
  Bell,
  ChevronDown,
  LogOut,
  Menu as MenuIcon,
  MapPin,
  Route,
  Search,
  Siren,
  TriangleAlert,
  UserRound,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import type { SessionProfile } from '@/lib/auth/profile'
import { useNetwork } from '@/lib/busmind/network-context'
import { useBusMind } from '@/lib/busmind/store'
import { RISK_META } from '@/lib/busmind/utils'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { BrandMark, SidebarContent } from './sidebar'
import { RiskBadge, RouteChip } from './shared'

export function CorridorSelect({ className }: { className?: string }) {
  const { CORRIDORS, getCorridor } = useNetwork()
  const { state, dispatch } = useBusMind()
  const corridor = getCorridor(state.corridorId)

  return (
    <Select
      value={state.corridorId}
      onValueChange={(value) => {
        if (typeof value === 'string' && value !== state.corridorId) {
          dispatch({ type: 'SET_CORRIDOR', corridorId: value })
        }
      }}
    >
      <SelectTrigger
        className={cn('h-9 gap-2 border-border bg-card text-[13px]', className)}
        aria-label={`Current corridor: ${corridor.code} ${corridor.name}`}
      >
        <Route className="size-4 shrink-0 text-primary" aria-hidden />
        <SelectValue>
          {() => (
            <span className="flex min-w-0 items-center gap-2">
              <span className="font-mono text-[11px] font-semibold text-primary">{corridor.code}</span>
              <span className="truncate text-foreground">{corridor.name}</span>
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="start" className="min-w-[280px] sm:min-w-[360px]">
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

function SearchBox({ className }: { className?: string }) {
  const { CORRIDORS, getCorridor } = useNetwork()
  const { state, dispatch } = useBusMind()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return { incidents: [], stops: [] }

    const incidents = state.disruptions
      .filter((item) => {
        const stop = getCorridor(item.corridorId).stops.find((candidate) => candidate.id === item.stopId)
        return `${item.route} ${item.title} ${item.cause} ${stop?.name ?? ''}`.toLowerCase().includes(needle)
      })
      .slice(0, 4)

    const stops = CORRIDORS.flatMap((corridor) =>
      corridor.stops
        .filter((stop) => `${stop.name} ${stop.landmark ?? ''} ${corridor.shortName}`.toLowerCase().includes(needle))
        .map((stop) => ({ corridor, stop })),
    ).slice(0, 3)

    return { incidents, stops }
  }, [query, state.disruptions])

  const hasResults = results.incidents.length > 0 || results.stops.length > 0
  const showPanel = open && query.trim().length > 0

  function openIncident(id: string, corridorId: string) {
    dispatch({ type: 'SET_CORRIDOR', corridorId })
    dispatch({ type: 'OPEN_INCIDENT', id })
    dispatch({ type: 'SET_VIEW', view: 'disruptions' })
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  function jumpToStop(corridorId: string) {
    dispatch({ type: 'SET_CORRIDOR', corridorId })
    dispatch({ type: 'SET_VIEW', view: 'overview' })
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  return (
    <div
      className={cn('relative', className)}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setQuery('')
          setOpen(false)
          inputRef.current?.blur()
        }
      }}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        ref={inputRef}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search routes, stops, incidents"
        aria-label="Search routes, stops and incidents"
        aria-expanded={showPanel}
        className="h-9 border-border bg-card pl-9 text-[13px] placeholder:text-muted-foreground/80"
      />

      {showPanel ? (
        <div
          role="listbox"
          aria-label="Search results"
          className="absolute top-[calc(100%+6px)] right-0 left-0 z-50 overflow-hidden rounded-xl border border-border bg-popover p-1.5 shadow-2xl shadow-black/50"
        >
          {hasResults ? (
            <div className="flex flex-col">
              {results.incidents.length > 0 ? (
                <p className="px-2 pt-1.5 pb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Incidents
                </p>
              ) : null}
              {results.incidents.map((incident) => (
                <button
                  key={incident.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => openIncident(incident.id, incident.corridorId)}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors outline-none hover:bg-accent focus-visible:bg-accent"
                >
                  <RouteChip route={incident.route} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-foreground">{incident.title}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {getCorridor(incident.corridorId).stops.find((stop) => stop.id === incident.stopId)?.name}
                    </span>
                  </span>
                  <span
                    className={cn('size-2 shrink-0 rounded-full', RISK_META[incident.risk].dot)}
                    aria-label={`${RISK_META[incident.risk].label} risk`}
                  />
                </button>
              ))}

              {results.stops.length > 0 ? (
                <p className="px-2 pt-2 pb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Stops
                </p>
              ) : null}
              {results.stops.map(({ corridor, stop }) => (
                <button
                  key={`${corridor.id}-${stop.id}`}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => jumpToStop(corridor.id)}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors outline-none hover:bg-accent focus-visible:bg-accent"
                >
                  <MapPin className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-foreground">{stop.name}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {corridor.code} · {corridor.shortName}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="px-2.5 py-3 text-xs text-muted-foreground">
              No routes, stops or incidents match <span className="text-foreground">{`"${query.trim()}"`}</span>.
            </p>
          )}
        </div>
      ) : null}
    </div>
  )
}

function NotificationsMenu() {
  const { state, dispatch } = useBusMind()
  const unread = state.alerts.filter((alert) => !alert.read).length

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative size-9 rounded-lg text-muted-foreground hover:text-foreground"
            aria-label={`Notifications, ${unread} unread`}
          />
        }
      >
        <Bell aria-hidden />
        {unread > 0 ? (
          <span className="absolute top-2 right-2 size-2 rounded-full bg-critical ring-2 ring-background" aria-hidden />
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[320px] p-1.5 sm:w-[360px]">
        <DropdownMenuGroup>
          <div className="flex items-center justify-between px-2 pt-1.5 pb-2">
            <DropdownMenuLabel className="p-0 text-xs font-semibold tracking-tight text-foreground">
              Notifications
            </DropdownMenuLabel>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              {unread} unread · simulated
            </span>
          </div>
          <div className="max-h-[340px] overflow-y-auto scrollbar-thin">
            {state.alerts.slice(0, 8).map((alert) => (
              <DropdownMenuItem
                key={alert.id}
                onClick={() => dispatch({ type: 'MARK_ALERT_READ', id: alert.id })}
                className={cn(
                  'flex items-start gap-2.5 rounded-lg px-2 py-2.5',
                  !alert.read && 'bg-primary/[0.06]',
                )}
              >
                <span
                  className={cn(
                    'mt-1 grid size-6 shrink-0 place-items-center rounded-md',
                    alert.severity === 'critical' && 'bg-critical/15 text-critical',
                    alert.severity === 'warning' && 'bg-warning/15 text-warning',
                    alert.severity === 'info' && 'bg-info/15 text-info',
                  )}
                >
                  {alert.severity === 'info' ? (
                    <Siren className="size-3.5" aria-hidden />
                  ) : (
                    <TriangleAlert className="size-3.5" aria-hidden />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium leading-snug whitespace-normal text-foreground">
                    {alert.title}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed whitespace-normal text-muted-foreground">
                    {alert.detail}
                  </span>
                  <span className="mt-1 block font-mono text-[10px] text-muted-foreground/80">{alert.at}</span>
                </span>
                {!alert.read ? <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden /> : null}
              </DropdownMenuItem>
            ))}
          </div>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={unread === 0}
          onClick={() => dispatch({ type: 'MARK_ALERTS_READ' })}
          className="justify-center text-xs font-medium text-primary"
        >
          Mark all as read
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'OP'
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase()
}

function UserMenu({ profile }: { profile: SessionProfile }) {
  const router = useRouter()
  const { dispatch } = useBusMind()
  const name = profile.displayName || profile.email?.split('@')[0] || 'Operator'
  const email = profile.email ?? 'operator@busmindgov.in'

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace('/government-login')
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="h-9 gap-2 rounded-lg px-1.5 text-left hover:bg-accent sm:px-2"
            aria-label={`Account menu for ${name}`}
          />
        }
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/15 font-mono text-[10.5px] font-semibold text-primary ring-1 ring-primary/30">
          {initials(name)}
        </span>
        <span className="hidden min-w-0 flex-col leading-tight xl:flex">
          <span className="truncate text-xs font-medium text-foreground">{name}</span>
          <span className="truncate text-[10.5px] text-muted-foreground">Government operator</span>
        </span>
        <ChevronDown className="hidden size-3.5 text-muted-foreground xl:block" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1.5 text-xs text-muted-foreground">Signed in as</DropdownMenuLabel>
          <div className="px-2 pb-2">
            <p className="text-sm font-medium text-foreground">{name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{email}</p>
            <p className="mt-1 inline-flex rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-primary">
              Government access
            </p>
          </div>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => dispatch({ type: 'SET_VIEW', view: 'settings' })}
          className="px-2 py-2 text-xs"
        >
          Operations settings
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => dispatch({ type: 'RESET_DEMO' })}
          className="px-2 py-2 text-xs"
        >
          Reset demo data
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push('/passenger')} className="gap-2 px-2 py-2 text-xs">
          <UserRound className="size-3.5" aria-hidden />
          Open passenger portal
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={signOut} className="gap-2 px-2 py-2 text-xs">
          <LogOut className="size-3.5" aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function Topbar({ profile, reportCount = 0 }: { profile: SessionProfile; reportCount?: number }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <>
      <header className="glass-bar sticky top-0 z-30 border-b border-border/70">
        <div className="flex h-16 items-center gap-2.5 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="size-9 rounded-lg text-muted-foreground lg:hidden"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
          >
            <MenuIcon aria-hidden />
          </Button>

          <div className="lg:hidden">
            <BrandMark compact />
          </div>

          <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex">
            <CorridorSelect className="w-[260px] shrink-0 xl:w-[400px] 2xl:w-[430px]" />
            <SearchBox className="min-w-0 w-full max-w-[250px] xl:max-w-[240px] 2xl:max-w-[300px]" />
          </div>

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <span className="mr-1.5 hidden items-center gap-2 rounded-full glass px-2.5 py-1 font-mono text-[10.5px] text-muted-foreground 2xl:inline-flex">
              <span className="bm-live-dot text-success" aria-hidden />
              Demo feed · 15:10 IST
            </span>
            <NotificationsMenu />
            <UserMenu profile={profile} />
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-border/70 px-4 pt-2.5 pb-3 sm:px-6 md:flex-row md:items-center lg:hidden">
          <CorridorSelect className="w-full md:min-w-0 md:flex-1" />
          <SearchBox className="w-full md:max-w-[280px]" />
        </div>
      </header>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="glass-sidebar w-[288px] gap-0 border-sidebar-border p-0 sm:max-w-[288px]">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent onNavigate={() => setMobileNavOpen(false)} reportCount={reportCount} />
        </SheetContent>
      </Sheet>
    </>
  )
}
