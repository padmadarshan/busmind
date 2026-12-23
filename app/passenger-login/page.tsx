import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, BellRing, BusFront, Gauge, MessageSquareText } from 'lucide-react'
import { PassengerLoginForm } from '@/components/auth/passenger-login-form'
import { BrandLogo } from '@/components/shared/brand'

export const metadata = {
  title: 'Passenger sign in — BusMind',
  description: 'Sign in, create a passenger account or continue as a guest to browse Bengaluru buses with BusMind.',
}

export default function PassengerLoginPage() {
  return (
    <div className="theme-passenger relative flex min-h-svh flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="bm-aurora -top-24 -left-24 size-[380px] bg-[#9be3c8]" />
        <span className="bm-aurora top-10 right-[-120px] size-[360px] bg-[#c7ebdc]" />
        <span className="bm-aurora bottom-[-140px] left-1/3 size-[360px] bg-[#bfe6d4]" />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-3">
          <Link href="/" aria-label="BusMind home" className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <BrandLogo tagline="Passenger portal" />
          </Link>
          <Link
            href="/"
            className="glass glass-hover inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Back to home
          </Link>
        </header>

        <main className="grid flex-1 items-center gap-6 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:py-10">
          <section className="relative hidden overflow-hidden rounded-[28px] bg-[#173d32] text-white shadow-[0_34px_70px_-34px_rgba(13,43,34,0.85)] lg:flex lg:min-h-[600px] lg:flex-col">
            <Image
              src="/images/hero-bus.png"
              alt="Emerald green city bus on a tree-lined Bengaluru avenue"
              fill
              sizes="560px"
              className="object-cover"
              priority
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,51,39,0.28)_0%,rgba(11,51,39,0.55)_46%,rgba(9,40,31,0.94)_100%)]"
            />
            <div className="relative mt-auto flex flex-col gap-4 p-7">
              <p className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#d9f4e8] backdrop-blur">
                <span className="bm-live-dot text-[#8fe0c2]" aria-hidden />
                Your corridor, at a glance
              </p>
              <h2 className="max-w-md text-[30px] leading-tight font-semibold tracking-tight text-balance">
                Calm commutes start with knowing what&apos;s next.
              </h2>
              <div className="mt-1 grid gap-2.5 sm:grid-cols-2">
                <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-3 backdrop-blur-md">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#36b88a]/20 text-[#8fe0c2]">
                    <BusFront className="size-4" aria-hidden />
                  </span>
                  <span className="text-xs leading-tight">
                    <span className="block font-semibold">Next 401-AK · 4 min</span>
                    <span className="block text-[11px] text-[#bfd9cd]">Yelahanka · 92% full</span>
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-3 backdrop-blur-md">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#36b88a]/20 text-[#8fe0c2]">
                    <Gauge className="size-4" aria-hidden />
                  </span>
                  <span className="text-xs leading-tight">
                    <span className="block font-semibold">Yelahanka stand</span>
                    <span className="block text-[11px] text-[#bfd9cd]">Busy · 88% crowd index</span>
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-3 backdrop-blur-md">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#36b88a]/20 text-[#8fe0c2]">
                    <MessageSquareText className="size-4" aria-hidden />
                  </span>
                  <span className="text-xs leading-tight">
                    <span className="block font-semibold">Report an issue</span>
                    <span className="block text-[11px] text-[#bfd9cd]">Sent straight to operators</span>
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-3 backdrop-blur-md">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#36b88a]/20 text-[#8fe0c2]">
                    <BellRing className="size-4" aria-hidden />
                  </span>
                  <span className="text-xs leading-tight">
                    <span className="block font-semibold">Operator update</span>
                    <span className="block text-[11px] text-[#bfd9cd]">“Crew assigned, bus in 12 min”</span>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="glass-strong mx-auto w-full max-w-md rounded-[28px] p-6 sm:p-8 lg:mx-0">
            <PassengerLoginForm />
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 py-4 text-[11px] text-muted-foreground">
          <span>BusMind passenger portal · BMTC GTFS stops · simulated operations</span>
          <span className="font-mono">Bengaluru corridors · 3 routes sets</span>
        </footer>
      </div>
    </div>
  )
}
