'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Loader2, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { registerPassenger } from '@/app/passenger-login/actions'
import { authErrorMessage } from '@/lib/auth/errors'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

type Mode = 'signin' | 'signup'

export function PassengerLoginForm() {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('signin')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  function switchMode(next: Mode) {
    setMode(next)
    setError('')
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setError('')

    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !password) {
      setError('Enter your email and password to continue.')
      return
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Choose a password with at least 8 characters.')
      return
    }

    setPending(true)
    const supabase = createClient()

    try {
      if (mode === 'signin') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        })
        if (signInError) {
          setError(authErrorMessage(signInError, 'We could not sign you in right now. Please try again.'))
          setPending(false)
          return
        }
        router.replace('/passenger')
        router.refresh()
        return
      }

      const result = await registerPassenger({
        displayName: displayName.trim(),
        email: trimmedEmail,
        password,
      })

      if (!result.ok) {
        setError(result.error)
        setPending(false)
        return
      }

      router.replace('/passenger')
      router.refresh()
    } catch {
      setError('Something went wrong while contacting the sign-in service. Please try again.')
      setPending(false)
    }
  }

  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">Passenger access</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
        Welcome to BusMind
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Sign in to follow your reports and operator updates, or create a passenger account in a few seconds.
      </p>

      <div role="tablist" aria-label="Passenger access mode" className="glass-inset mt-6 grid grid-cols-2 gap-1 rounded-xl p-1">
        {(['signin', 'signup'] as Mode[]).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={mode === item}
            onClick={() => switchMode(item)}
            className={cn(
              'h-9 rounded-lg text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
              mode === item
                ? 'bg-white text-primary shadow-[0_10px_24px_-16px_rgba(13,107,80,0.55)]'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
        {mode === 'signup' ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="passenger-name">Display name</Label>
            <div className="glass-input flex items-center gap-2 rounded-xl px-3">
              <UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <Input
                id="passenger-name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="How operators should address you"
                autoComplete="name"
                maxLength={60}
                className="h-11 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
              />
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="passenger-email">Email</Label>
          <Input
            id="passenger-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
            className="glass-input h-11 rounded-xl px-3.5"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="passenger-password">Password</Label>
          <Input
            id="passenger-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            required
            minLength={mode === 'signup' ? 8 : undefined}
            className="glass-input h-11 rounded-xl px-3.5"
          />
        </div>

        {error ? (
          <p role="alert" className="rounded-xl border border-critical/25 bg-critical/10 px-3.5 py-3 text-xs leading-relaxed text-critical">
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={pending} className="h-11 rounded-xl text-sm font-semibold emerald-glow">
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {mode === 'signin' ? 'Sign in to passenger portal' : 'Create passenger account'}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        <span className="h-px flex-1 bg-primary/10" aria-hidden />
        or
        <span className="h-px flex-1 bg-primary/10" aria-hidden />
      </div>

      <Link
        href="/passenger"
        className="glass glass-hover flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-foreground"
      >
        Continue as guest
        <ArrowRight className="size-4 text-primary" aria-hidden />
      </Link>
      <p className="mt-2 text-center text-xs leading-relaxed text-muted-foreground">
        Guests can browse buses and submit reports. Sign in to track report status and operator updates.
      </p>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        Transport operator?{' '}
        <Link href="/government-login" className="font-medium text-primary underline-offset-4 hover:underline">
          Government sign in
        </Link>
      </p>
    </div>
  )
}
