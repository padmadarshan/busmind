import Link from 'next/link'
import { ArrowLeft, Radar, ShieldCheck } from 'lucide-react'
import { GovernmentLoginForm } from '@/components/auth/government-login-form'
import { BrandLogo } from '@/components/shared/brand'

export const metadata = {
  title: 'Operator console sign in — BusMind',
  description: 'Authorized government and transport operator sign in for the BusMind operations console.',
}

export default async function GovernmentLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>
}) {
  const params = await searchParams
  const denied = params.denied === '1'

  return (
    <div className="theme-gov relative flex min-h-svh flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="bm-aurora -top-24 left-1/4 size-[420px] bg-[#1f7a5d]" />
        <span className="bm-aurora top-1/2 right-[-140px] size-[380px] bg-[#195743]" />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-3">
          <Link href="/" aria-label="BusMind home" className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <BrandLogo tagline="Recovery Radar · Operator" />
          </Link>
          <Link
            href="/"
            className="glass glass-hover inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Back to home
          </Link>
        </header>

        <main className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
          <section className="hidden flex-col gap-5 lg:flex">
            <span className="grid size-12 place-items-center rounded-2xl border border-primary/25 bg-primary/10 text-primary">
              <Radar className="size-5.5" aria-hidden />
            </span>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">Government &amp; transport operators</p>
            <h2 className="max-w-md text-[34px] leading-[1.12] font-semibold tracking-tight text-foreground text-balance">
              The corridor radar for people who keep Bengaluru moving.
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground text-pretty">
              Sign in to monitor disruptions, manage the fleet, read crowd levels and act on passenger reports. Every
              update you publish is visible to riders in the passenger portal.
            </p>
            <ul className="mt-1 flex max-w-md flex-col gap-3">
              {[
                'Live disruption detection with recovery recommendations',
                'Crowd monitoring and demand-supply mismatch alerts',
                'Fleet status, passenger report inbox and simulation lab',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground/90">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section className="glass-strong mx-auto w-full max-w-md rounded-[28px] p-6 sm:p-8 lg:mx-0">
            <GovernmentLoginForm denied={denied} />
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 py-4 text-[11px] text-muted-foreground">
          <span>BusMind Recovery Radar · simulated operations data</span>
          <span className="font-mono">Authorized accounts only</span>
        </footer>
      </div>
    </div>
  )
}
