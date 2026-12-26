'use client'

import Link from 'next/link'
import {
  ArrowRight,
  CheckCircle2,
  CircleOff,
  Clock3,
  FlaskConical,
  Loader2,
  MessageSquareWarning,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { SessionProfile } from '@/lib/auth/profile'
import { useNetwork } from '@/lib/busmind/network-context'
import { ISSUE_TYPE_META, reportReference, type IssueType } from '@/lib/reports/types'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

const ISSUE_OPTIONS: { type: IssueType; icon: typeof Users }[] = [
  { type: 'overcrowding', icon: Users },
  { type: 'delay', icon: Clock3 },
  { type: 'skipped-stop', icon: CircleOff },
  { type: 'other', icon: MessageSquareWarning },
]

const MIN_DESCRIPTION = 10
const MAX_DESCRIPTION = 600

export function ReportIssueView({
  profile,
  defaultCorridorId,
  onSubmitted,
  onViewReports,
}: {
  profile: SessionProfile | null
  defaultCorridorId: string
  onSubmitted: () => Promise<void> | void
  onViewReports: () => void
}) {
  const { CORRIDORS, getCorridor } = useNetwork()
  const initialCorridor = getCorridor(defaultCorridorId)
  const [issueType, setIssueType] = useState<IssueType | null>(null)
  const [corridorId, setCorridorId] = useState(initialCorridor.id)
  const [stopId, setStopId] = useState(initialCorridor.stops[0]?.id ?? '')
  const [route, setRoute] = useState('any')
  const [description, setDescription] = useState('')
  const [guestName, setGuestName] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ id: string | null; guest: boolean } | null>(null)

  const corridor = getCorridor(corridorId)
  const stop = corridor.stops.find((item) => item.id === stopId)
  const reporterName = profile
    ? profile.displayName || profile.email?.split('@')[0] || 'Passenger'
    : guestName.trim().slice(0, 60) || 'Guest'

  function resetForm() {
    setIssueType(null)
    setDescription('')
    setResult(null)
    setError('')
  }

  function changeCorridor(nextId: string) {
    const next = getCorridor(nextId)
    setCorridorId(next.id)
    setStopId(next.stops[0]?.id ?? '')
    setRoute('any')
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setError('')

    if (!issueType) {
      setError('Choose the type of issue you want to report.')
      return
    }
    if (!stop) {
      setError('Select the stop where you saw the issue.')
      return
    }
    const text = description.trim()
    if (text.length < MIN_DESCRIPTION) {
      setError(`Please describe the issue in at least ${MIN_DESCRIPTION} characters so operators can act on it.`)
      return
    }
    if (text.length > MAX_DESCRIPTION) {
      setError(`Please keep the description under ${MAX_DESCRIPTION} characters.`)
      return
    }

    setPending(true)
    const supabase = createClient()

    try {
      // Read the live session so an expired auth cookie falls back to a guest submission.
      const {
        data: { user },
      } = await supabase.auth.getUser()

      const base = {
        corridor_id: corridor.id,
        stop_id: stop.id,
        stop_name: stop.name,
        route: route === 'any' ? '' : route,
        issue_type: issueType,
        description: text,
        reporter_name: user
          ? profile?.displayName || user.email?.split('@')[0] || 'Passenger'
          : guestName.trim().slice(0, 60) || 'Guest',
      }

      if (user) {
        const { data, error: insertError } = await supabase
          .from('passenger_reports')
          .insert({ ...base, user_id: user.id })
          .select('id')
          .single()
        if (insertError) throw insertError
        await onSubmitted()
        setResult({ id: (data as { id: string }).id, guest: false })
      } else {
        const { error: insertError } = await supabase.from('passenger_reports').insert(base)
        if (insertError) throw insertError
        setResult({ id: null, guest: true })
      }

      toast.success('Report sent to the operations desk', {
        description: 'Operators can now see it in the government console.',
      })
    } catch {
      setError('We could not send your report right now. Please check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  if (result) {
    return (
      <div className="mx-auto w-full max-w-2xl">
        <div className="glass-strong rounded-[28px] p-6 text-center sm:p-9">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/20">
            <CheckCircle2 className="size-7" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground text-balance">
            Report sent to the operations desk
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {result.guest
              ? 'Your report is now in the operator inbox and can be linked to incidents on this corridor. Sign in before your next report to follow status updates here.'
              : 'Your report is now in the operator inbox. You can follow every status change and operator note in My Reports.'}
          </p>

          {result.id ? (
            <p className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/65 px-3.5 py-1.5 font-mono text-xs text-foreground">
              Reference
              <span className="font-semibold text-primary">{reportReference(result.id)}</span>
            </p>
          ) : null}

          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            {result.guest ? (
              <Link
                href="/passenger-login"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground emerald-glow transition-all hover:-translate-y-0.5 hover:bg-primary/90"
              >
                Sign in to track reports
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <Button className="h-11 rounded-xl px-5 emerald-glow" onClick={onViewReports}>
                View my reports
                <ArrowRight aria-hidden />
              </Button>
            )}
            <Button variant="outline" className="h-11 rounded-xl px-5" onClick={resetForm}>
              Submit another report
            </Button>
          </div>

          <p className="mt-5 text-[11px] leading-relaxed text-muted-foreground">
            Reports are reviewed by operators in the government console. BusMind is a demonstration build with simulated
            transit data.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">Report an issue</p>
          <h1 className="mt-1.5 text-[26px] leading-tight font-semibold tracking-tight text-foreground text-balance sm:text-[32px]">
            Tell operators what you saw
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground text-pretty">
            Overcrowded bus, a long delay or a skipped stop — your report goes straight to the operations desk and can
            be linked to live incidents on the same corridor.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/15 bg-white/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          <FlaskConical className="size-3" aria-hidden />
          Shared with operator console
        </span>
      </header>

      <div className="grid gap-4 lg:grid-cols-12">
        <form onSubmit={handleSubmit} noValidate className="glass rounded-[24px] p-5 sm:p-6 lg:col-span-8">
          <fieldset>
            <legend className="text-sm font-semibold text-foreground">What happened?</legend>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Issue type">
              {ISSUE_OPTIONS.map((option) => {
                const Icon = option.icon
                const active = issueType === option.type
                return (
                  <button
                    key={option.type}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setIssueType(option.type)}
                    className={cn(
                      'flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active
                        ? 'border-primary/45 bg-white/85 shadow-[0_16px_34px_-24px_rgba(13,107,80,0.6)]'
                        : 'glass-inset hover:border-primary/25 hover:bg-white/60',
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-9 shrink-0 place-items-center rounded-xl border',
                        active ? 'border-primary/30 bg-primary text-primary-foreground' : 'border-primary/15 bg-white/70 text-primary',
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">{ISSUE_TYPE_META[option.type].label}</span>
                      <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                        {ISSUE_TYPE_META[option.type].short}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="report-corridor">Corridor</Label>
              <Select value={corridorId} onValueChange={(value) => typeof value === 'string' && changeCorridor(value)}>
                <SelectTrigger id="report-corridor" className="glass-input h-11 w-full rounded-xl px-3.5 text-sm">
                  <SelectValue>
                    {() => (
                      <span className="truncate">
                        {corridor.code} · {corridor.name}
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {CORRIDORS.map((item) => (
                    <SelectItem key={item.id} value={item.id} className="py-2">
                      <span className="flex flex-col">
                        <span className="text-sm">
                          {item.code} · {item.shortName}
                        </span>
                        <span className="text-[11px] text-muted-foreground">{item.name}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="report-stop">Stop</Label>
              <Select value={stopId} onValueChange={(value) => typeof value === 'string' && setStopId(value)}>
                <SelectTrigger id="report-stop" className="glass-input h-11 w-full rounded-xl px-3.5 text-sm">
                  <SelectValue>{() => corridor.stops.find((item) => item.id === stopId)?.name ?? 'Select a stop'}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {corridor.stops.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="report-route">Bus or route (optional)</Label>
              <Select value={route} onValueChange={(value) => typeof value === 'string' && setRoute(value)}>
                <SelectTrigger id="report-route" className="glass-input h-11 w-full rounded-xl px-3.5 text-sm">
                  <SelectValue>{() => (route === 'any' ? 'Not sure / any route' : route)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Not sure / any route</SelectItem>
                  {corridor.routes.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {!profile ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="report-name">Your name (optional)</Label>
                <Input
                  id="report-name"
                  value={guestName}
                  onChange={(event) => setGuestName(event.target.value)}
                  placeholder="Leave blank to submit as Guest"
                  maxLength={60}
                  className="glass-input h-11 rounded-xl px-3.5"
                />
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-foreground">Reporting as</span>
                <div className="glass-input flex h-11 items-center gap-2 rounded-xl px-3.5 text-sm text-foreground">
                  <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden />
                  <span className="truncate">{reporterName}</span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="report-description">Describe the issue</Label>
              <span
                className={cn(
                  'font-mono text-[11px] tabular',
                  description.length > MAX_DESCRIPTION ? 'text-critical' : 'text-muted-foreground',
                )}
              >
                {description.length}/{MAX_DESCRIPTION}
              </span>
            </div>
            <Textarea
              id="report-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="For example: 401-AK did not stop at Yelahanka around 15:05 — the bus was full and about 40 people were left waiting."
              maxLength={MAX_DESCRIPTION}
              rows={5}
              className="glass-input min-h-[120px] resize-y rounded-xl px-3.5 py-3 text-sm"
            />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Please don&apos;t include personal details of other people. Operators use this description plus the stop
              and route to act on your report.
            </p>
          </div>

          {error ? (
            <p role="alert" className="mt-4 rounded-xl border border-critical/25 bg-critical/10 px-3.5 py-3 text-xs leading-relaxed text-critical">
              {error}
            </p>
          ) : null}

          <div className="mt-5 flex flex-col items-start gap-3 border-t border-primary/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Submitting as <span className="font-medium text-foreground">{reporterName}</span>
              {!profile ? ' · guest reports cannot be tracked here until you sign in' : ''}
            </p>
            <Button type="submit" disabled={pending} className="h-11 w-full rounded-xl px-5 text-sm font-semibold emerald-glow sm:w-auto">
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send aria-hidden />}
              Send report to operators
            </Button>
          </div>
        </form>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <section className="glass rounded-[24px] p-5">
            <h2 className="text-base font-semibold tracking-tight text-foreground">What happens next</h2>
            <ol className="mt-4 flex flex-col gap-4">
              {[
                {
                  title: 'Report reaches the operator inbox',
                  body: 'It appears immediately in the government console alongside detected incidents on this corridor.',
                },
                {
                  title: 'An operator acknowledges it',
                  body: 'They can mark it acknowledged or in progress and add a short operator update.',
                },
                {
                  title: 'You see the update',
                  body: 'Signed-in passengers see every status change and operator note in My Reports.',
                },
              ].map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 font-mono text-[11px] font-semibold text-primary">
                    {index + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-foreground">{step.title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{step.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {!profile ? (
            <section className="rounded-[24px] bg-[#153f33] p-5 text-white shadow-[0_22px_44px_-26px_rgba(13,43,34,0.8)]">
              <h2 className="text-base font-semibold tracking-tight">Want to follow your report?</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#b9d6c9]">
                Guests can submit reports, but only signed-in passengers can see status updates in My Reports.
              </p>
              <Link
                href="/passenger-login"
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#36b88a] px-3.5 text-xs font-semibold text-[#062117] transition-colors hover:bg-[#45c796]"
              >
                Sign in or create an account
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </section>
          ) : (
            <section className="glass-inset rounded-[24px] p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <ShieldCheck className="size-4 text-primary" aria-hidden />
                Your report is tied to your account
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Only you and authorized operators can read it. Track its progress any time from My Reports.
              </p>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
