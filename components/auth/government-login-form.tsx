'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Loader2, LockKeyhole, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authErrorMessage } from '@/lib/auth/errors'
import { createClient } from '@/lib/supabase/client'

const DEMO_EMAIL = 'ops@busmindgov.in'
const DEMO_PASSWORD = 'BusMind@2026!'

export function GovernmentLoginForm({ denied }: { denied?: boolean }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(
    denied ? 'That account does not have operator access to the government console.' : '',
  )

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setError('')

    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !password) {
      setError('Enter your operator email and password.')
      return
    }

    setPending(true)
    const supabase = createClient()

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      })

      if (signInError || !data.user) {
        setError(authErrorMessage(signInError, 'We could not sign you in right now. Please try again.'))
        setPending(false)
        return
      }

      const { data: roleRow, error: roleError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', data.user.id)
        .maybeSingle()

      if (roleError || roleRow?.role !== 'government') {
        await supabase.auth.signOut()
        setError('This account is not authorized for the government console. Use an authorized operator account.')
        setPending(false)
        return
      }

      router.replace('/government')
      router.refresh()
    } catch {
      setError('Something went wrong while contacting the sign-in service. Please try again.')
      setPending(false)
    }
  }

  function fillDemoCredentials() {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    setError('')
  }

  return (
    <div>
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
        <LockKeyhole className="size-3.5" aria-hidden />
        Restricted access
      </div>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
        Operator console sign in
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        For authorized transport operations staff. Accounts are provisioned by the BusMind team — there is no public
        sign-up for the government portal.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="operator-email">Operator email</Label>
          <Input
            id="operator-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@transport-authority.gov.in"
            autoComplete="email"
            required
            className="glass-input h-11 rounded-xl px-3.5"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="operator-password">Password</Label>
          <Input
            id="operator-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Your password"
            autoComplete="current-password"
            required
            className="glass-input h-11 rounded-xl px-3.5"
          />
        </div>

        {error ? (
          <p role="alert" className="flex items-start gap-2 rounded-xl border border-critical/25 bg-critical/10 px-3.5 py-3 text-xs leading-relaxed text-critical">
            <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={pending} className="h-11 rounded-xl text-sm font-semibold">
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Sign in to operator console
        </Button>
      </form>

      <div className="glass-inset mt-6 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Demo access</p>
          <span className="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-primary">
            Hackathon build
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          A seeded operator account is provided for this demonstration. Replace it with provisioned government accounts
          before any real deployment.
        </p>
        <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
          <div className="glass-inset rounded-lg px-3 py-2">
            <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Email</dt>
            <dd className="mt-0.5 font-mono text-foreground">{DEMO_EMAIL}</dd>
          </div>
          <div className="glass-inset rounded-lg px-3 py-2">
            <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Password</dt>
            <dd className="mt-0.5 font-mono text-foreground">{DEMO_PASSWORD}</dd>
          </div>
        </dl>
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={fillDemoCredentials}>
          Fill demo operator credentials
        </Button>
      </div>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        Looking for the passenger portal?{' '}
        <Link href="/passenger-login" className="font-medium text-primary underline-offset-4 hover:underline">
          Passenger sign in
        </Link>
        <span className="mx-1.5 text-border">·</span>
        <Link href="/" className="font-medium text-primary underline-offset-4 hover:underline">
          Back to home
        </Link>
      </p>

      <Link
        href="/passenger"
        className="mt-4 flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        Not an operator? Browse as a passenger guest
        <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  )
}
