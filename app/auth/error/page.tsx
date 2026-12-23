import Link from 'next/link'
import { ArrowLeft, LinkIcon } from 'lucide-react'
import { BrandLogo } from '@/components/shared/brand'

export const metadata = {
  title: 'Sign-in link problem — BusMind',
}

export default function AuthErrorPage() {
  return (
    <div className="theme-passenger relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="bm-aurora -top-20 -left-20 size-[360px] bg-[#9be3c8]" />
        <span className="bm-aurora bottom-[-120px] right-[-80px] size-[360px] bg-[#c7ebdc]" />
      </div>
      <div className="relative w-full max-w-md">
        <Link href="/" className="mb-5 inline-flex rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <BrandLogo tagline="Bengaluru transit" />
        </Link>
        <div className="glass-strong rounded-[28px] p-7 text-center sm:p-8">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/20">
            <LinkIcon className="size-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-foreground">That sign-in link did not work</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The link may have expired or already been used. Request a fresh confirmation email by signing in again, or
            return to the home page.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              href="/passenger-login"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground emerald-glow transition-all hover:-translate-y-0.5 hover:bg-primary/90"
            >
              Passenger sign in
            </Link>
            <Link
              href="/"
              className="glass glass-hover inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
