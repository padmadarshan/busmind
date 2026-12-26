import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  BusFront,
  ChartColumn,
  CheckCircle2,
  FlaskConical,
  Gauge,
  MessageSquareText,
  Radar,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { BrandLogo } from '@/components/shared/brand'
import { getSessionProfile } from '@/lib/auth/profile'
import { loadNetwork } from '@/lib/busmind/network-server'

const passengerFeatures = [
  'Live-style arrivals with occupancy for every route',
  'Search buses by number, route or destination',
  'Report overcrowding, delays or skipped stops in seconds',
  'Follow the operator’s status updates on your reports',
]

const operatorFeatures = [
  'Live disruption radar with AI-style recovery plans',
  'Crowd monitoring and demand-supply mismatch alerts',
  'Fleet management across every monitored corridor',
  'Passenger report inbox and extra-bus simulation lab',
]

const syncSteps = [
  {
    icon: MessageSquareText,
    step: 'Step 1 · Rider signal',
    title: 'A passenger reports an issue',
    body: 'Overcrowding, a delay or a skipped stop is submitted from the passenger portal — as a guest or from a signed-in account.',
  },
  {
    icon: Radar,
    step: 'Step 2 · Operator action',
    title: 'Operations triages and acts',
    body: 'The report lands in the government console beside detected incidents on the same corridor. Operators acknowledge it, add a note and move it forward.',
  },
  {
    icon: BellRing,
    step: 'Step 3 · Shared status',
    title: 'The passenger sees the update',
    body: 'Every status change and operator note appears in the passenger’s “My reports”, closing the loop between the two portals.',
  },
]

export default async function LandingPage() {
  const profile = await getSessionProfile()
  const network = await loadNetwork()
  const CORRIDORS = network?.corridors ?? []
  const stops = network ? CORRIDORS.reduce((n, c) => n + c.stops.length, 0) : null
  const routes = network ? CORRIDORS.reduce((n, c) => n + c.routes.length, 0) : null
  const buses = network?.buses.length ?? null
  const dashboardHref = profile?.role === 'government' ? '/government' : '/passenger'
  const dashboardLabel = profile?.role === 'government' ? 'Open operator console' : 'Open passenger dashboard'

  return (
    <div className="theme-passenger relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="bm-aurora -top-32 -left-24 size-[420px] bg-[#8fe0c2]" />
        <span className="bm-aurora top-24 right-[-140px] size-[380px] bg-[#bfe8d6]" />
        <span className="bm-aurora top-[980px] left-[-120px] size-[360px] bg-[#cfeedd]" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="sticky top-4 z-40 mt-4">
          <div className="glass flex items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:px-5">
            <Link href="/" aria-label="BusMind home" className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <BrandLogo tagline="Passenger · Operator" taglineClassName="hidden sm:block" />
            </Link>
            <nav aria-label="Landing" className="hidden items-center gap-1 md:flex">
              <a
                href="#passengers"
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                For passengers
              </a>
              <a
                href="#operators"
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                For operators
              </a>
              <a
                href="#how-it-works"
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                How it works
              </a>
            </nav>
            <div className="flex items-center gap-2">
              {profile ? (
                <Link
                  href={dashboardHref}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-medium text-primary-foreground emerald-glow transition-all hover:-translate-y-0.5 hover:bg-primary/90"
                >
                  {dashboardLabel}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              ) : (
                <>
                  <Link
                    href="/passenger-login"
                    className="hidden h-9 items-center rounded-xl px-3 text-sm font-medium text-foreground/80 transition-colors hover:bg-accent hover:text-foreground sm:inline-flex"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/government-login"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-medium whitespace-nowrap text-primary-foreground emerald-glow transition-all hover:-translate-y-0.5 hover:bg-primary/90"
                  >
                    Operator console
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        <section className="grid items-center gap-10 pt-12 pb-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:pt-16 lg:pb-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/55 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary backdrop-blur">
              <span className="bm-live-dot text-[#24a879]" aria-hidden />
              Bengaluru · shared transit data
            </p>
            <h1 className="mt-5 text-[40px] leading-[1.05] font-semibold tracking-tight text-foreground text-balance sm:text-[52px] lg:text-[58px]">
              One bus network, <span className="text-emerald-gradient">two clear views.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-[17px]">
              BusMind gives riders a calm view of what is coming next, and gives transport operators the radar they need
              to spot disruptions, move buses and close the loop on passenger reports — on the same shared data.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/passenger"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground emerald-glow transition-all hover:-translate-y-0.5 hover:bg-primary/90"
              >
                <BusFront className="size-4" aria-hidden />
                Continue as guest
              </Link>
              <Link
                href="/government-login"
                className="glass glass-hover inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-foreground"
              >
                <ShieldCheck className="size-4 text-primary" aria-hidden />
                Operator sign in
              </Link>
            </div>

            <dl className="mt-9 grid max-w-lg grid-cols-3 gap-3">
              {[
                { label: 'Corridors', value: network ? CORRIDORS.length : null },
                { label: 'Stops mapped', value: stops },
                { label: 'Buses tracked', value: buses },
              ].map((item) => (
                <div key={item.label} className="glass-inset rounded-xl px-4 py-3">
                  <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    {item.label}
                  </dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold tabular text-foreground">{item.value ?? 'Unavailable'}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <FlaskConical className="size-3.5 shrink-0" aria-hidden />
              BMTC GTFS stops & routes · {routes} demo routes with simulated operations · no live BMTC feed
            </p>
          </div>

          <div className="relative">
            <div className="glass-strong relative overflow-hidden rounded-[28px] p-2.5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[22px]">
                <Image
                  src="/images/hero-bus.png"
                  alt="A modern emerald green and ivory city bus on a tree-lined Bengaluru avenue beside a glass bus shelter"
                  fill
                  priority
                  sizes="(min-width: 1024px) 560px, 92vw"
                  className="object-cover"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-[#0d3a2c]/45 via-transparent to-transparent"
                />
                <div className="glass-strong absolute top-3 left-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs">
                  <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
                    <BusFront className="size-3.5" aria-hidden />
                  </span>
                  <span className="leading-tight">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                      Next 401-AK
                    </span>
                    <span className="block font-semibold text-foreground">4 min · Yelahanka</span>
                  </span>
                </div>
                <div className="glass-strong absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-3">
                  <span className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <span className="grid size-7 place-items-center rounded-lg bg-[#e0f2ea] text-primary">
                      <Gauge className="size-3.5" aria-hidden />
                    </span>
                    Yelahanka stand crowd
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#f5a524]/15 px-2.5 py-1 text-[11px] font-semibold text-[#9a6a12]">
                    <span className="size-1.5 rounded-full bg-[#c98c1e]" aria-hidden />
                    Busy · 88%
                  </span>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -right-2 hidden items-center gap-2.5 rounded-2xl bg-[#171d1b] px-4 py-3 text-[#e9eee9] shadow-[0_24px_50px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10 sm:flex">
              <span className="grid size-8 place-items-center rounded-lg bg-[#36b88a]/15 text-[#36b88a]">
                <Radar className="size-4" aria-hidden />
              </span>
              <span className="text-xs leading-tight">
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#9db4a9]">
                  Operator console
                </span>
                <span className="block font-semibold">Recovery plan ready</span>
              </span>
            </div>
          </div>
        </section>

        <section id="passengers" aria-label="Choose a portal" className="scroll-mt-28">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">Two portals, one BusMind</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-foreground text-balance sm:text-[34px]">
              Pick the door that fits you
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Riders and operators see the same corridors, the same buses and the same reports — framed for what each
              person needs to do next.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <article className="glass glass-hover flex flex-col rounded-[26px] p-6 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/20">
                  <BusFront className="size-5" aria-hidden />
                </span>
                <span className="rounded-full border border-primary/15 bg-white/60 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                  Passenger portal
                </span>
              </div>
              <h3 className="mt-5 text-2xl font-semibold tracking-tight text-foreground text-balance">
                Know before you go.
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground text-pretty">
                A light, friendly dashboard for your daily commute: upcoming buses, how full they are, nearby stops and
                a direct line to the people running the corridor.
              </p>
              <ul className="mt-5 flex flex-col gap-2.5">
                {passengerFeatures.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground/90">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:items-center">
                <Link
                  href="/passenger"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground emerald-glow transition-all hover:-translate-y-0.5 hover:bg-primary/90"
                >
                  Continue as guest
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  href="/passenger-login"
                  className="glass glass-hover inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-foreground"
                >
                  Sign in or create account
                </Link>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Guest access lets you browse buses and submit reports. Sign in to track your reports and operator
                updates.
              </p>
            </article>

            <article className="relative flex flex-col overflow-hidden rounded-[26px] bg-[#171d1b] p-6 text-[#e9eee9] shadow-[0_30px_60px_-28px_rgba(13,43,34,0.8)] ring-1 ring-white/10 sm:p-8">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(420px_300px_at_10%_-10%,rgba(54,184,138,0.24),transparent_65%),radial-gradient(360px_260px_at_95%_10%,rgba(54,184,138,0.12),transparent_60%)]"
              />
              <div className="relative flex items-center justify-between gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-[#36b88a]/15 text-[#36b88a] ring-1 ring-[#36b88a]/25">
                  <Radar className="size-5" aria-hidden />
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8fe0c2]">
                  Government &amp; operators
                </span>
              </div>
              <h3 className="relative mt-5 text-2xl font-semibold tracking-tight text-balance text-white">
                Run the corridor with confidence.
              </h3>
              <p className="relative mt-2.5 text-sm leading-relaxed text-pretty text-[#b6c9c0]">
                A focused operations console for transport teams: see disruptions as they form, understand the crowd,
                and dispatch the right recovery plan — with every passenger report in view.
              </p>
              <ul className="relative mt-5 flex flex-col gap-2.5">
                {operatorFeatures.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm leading-relaxed text-[#dcebe4]">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#36b88a]" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="relative mt-7 flex flex-col gap-2 sm:flex-row sm:items-center">
                <Link
                  href="/government-login"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#36b88a] px-5 text-sm font-semibold text-[#062117] shadow-[0_14px_34px_-14px_rgba(54,184,138,0.75)] transition-all hover:-translate-y-0.5 hover:bg-[#45c796]"
                >
                  Operator sign in
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] px-5 text-sm font-semibold text-[#e9eee9] transition-colors hover:bg-white/[0.1]"
                >
                  See the shared workflow
                </a>
              </div>
              <p className="relative mt-3 text-xs text-[#9db4a9]">
                Authorized operator accounts only · no public government registration.
              </p>
            </article>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-28 pt-16 pb-14 sm:pt-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">Closed-loop transit care</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-foreground text-balance sm:text-[34px]">
              How one network stays in sync
            </h2>
          </div>
          <ol className="mt-10 grid gap-4 lg:grid-cols-3">
            {syncSteps.map((item, index) => {
              const Icon = item.icon
              return (
                <li key={item.title} className="glass glass-hover relative rounded-2xl p-6">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-primary/12 text-primary ring-1 ring-primary/20">
                      <Icon className="size-4.5" aria-hidden />
                    </span>
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold tracking-tight text-foreground">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">{item.body}</p>
                  {index < syncSteps.length - 1 ? (
                    <ArrowUpRight
                      className="absolute -right-2.5 top-1/2 hidden size-5 -translate-y-1/2 text-primary/50 lg:block"
                      aria-hidden
                    />
                  ) : null}
                </li>
              )
            })}
          </ol>

          <div className="glass mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/60 text-primary ring-1 ring-primary/15">
                <ShieldCheck className="size-4.5" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">Built for a believable hackathon demo</p>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                  Buses, arrivals, crowd levels and disruptions come from a curated simulated dataset. Passenger
                  accounts, operator roles and submitted reports are real and stored securely, but nothing here claims
                  a live BMTC connection.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <span className="glass-inset inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-medium text-muted-foreground">
                <Users className="size-3.5" aria-hidden />
                Riders + operators
              </span>
              <span className="glass-inset inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-medium text-muted-foreground">
                <ChartColumn className="size-3.5" aria-hidden />
                Shared reports
              </span>
            </div>
          </div>
        </section>

        <footer className="flex flex-col items-start justify-between gap-3 border-t border-primary/10 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <BrandLogo tagline="Bengaluru transit" markClassName="size-8" wordClassName="text-sm" taglineClassName="text-[8.5px]" />
          <p className="max-w-md leading-relaxed">
            BusMind demonstration build · BMTC GTFS stop and route data, simulated operations · no live BMTC integration.
            Passenger reports are stored so both portals stay in sync.
          </p>
        </footer>
      </div>
    </div>
  )
}
