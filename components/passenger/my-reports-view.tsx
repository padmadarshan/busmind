'use client'

import Link from 'next/link'
import {
  ArrowRight,
  CircleOff,
  Clock3,
  Inbox,
  MapPin,
  MessageSquarePlus,
  MessageSquareWarning,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { SessionProfile } from '@/lib/auth/profile'
import { useNetwork } from '@/lib/busmind/network-context'
import {
  ISSUE_TYPE_META,
  REPORT_STATUS_META,
  STATUS_FLOW,
  formatReportWhen,
  reportReference,
  type IssueType,
  type PassengerReportRow,
} from '@/lib/reports/types'
import { cn } from '@/lib/utils'

const ISSUE_ICONS: Record<IssueType, typeof Users> = {
  overcrowding: Users,
  delay: Clock3,
  'skipped-stop': CircleOff,
  other: MessageSquareWarning,
}

const STEP_LABELS = ['Submitted', 'Acknowledged', 'In progress', 'Resolved']

export function MyReportsView({
  profile,
  reports,
  refreshing,
  onRefresh,
  onGoReport,
}: {
  profile: SessionProfile | null
  reports: PassengerReportRow[]
  refreshing: boolean
  onRefresh: () => Promise<unknown> | void
  onGoReport: () => void
}) {
  const { getCorridor } = useNetwork()
  if (!profile) {
    return (
      <div className="mx-auto grid w-full max-w-4xl gap-4 lg:grid-cols-2">
        <section className="glass-strong flex flex-col justify-center rounded-[28px] p-6 sm:p-8">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/20">
            <ShieldCheck className="size-5.5" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground text-balance">
            Sign in to track your reports
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">
            Reports you submit as a guest still reach the operations desk and appear in the government console. To see
            their status, reference number and operator updates here, sign in to a passenger account.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link
              href="/passenger-login"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground emerald-glow transition-all hover:-translate-y-0.5 hover:bg-primary/90"
            >
              Sign in or create account
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Button variant="outline" className="h-11 rounded-xl px-5" onClick={onGoReport}>
              <MessageSquarePlus aria-hidden />
              Submit a report as guest
            </Button>
          </div>
        </section>

        <section className="glass rounded-[28px] p-6 sm:p-8">
          <h2 className="text-base font-semibold tracking-tight text-foreground">What happens to your report</h2>
          <ol className="mt-5 flex flex-col gap-4">
            {[
              ['Submitted', 'Your report lands in the operator inbox immediately.'],
              ['Acknowledged', 'An operator reviews it and confirms they have seen it.'],
              ['In progress', 'Operations is acting on the issue — for example dispatching a bus.'],
              ['Resolved', 'The operator closes the report with a short note for you.'],
            ].map(([title, body], index) => (
              <li key={title} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 font-mono text-[11px] font-semibold text-primary">
                  {index + 1}
                </span>
                <span>
                  <span className="block text-sm font-medium text-foreground">{title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    )
  }

  const sorted = [...reports].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )
  const openCount = sorted.filter((report) => ['submitted', 'acknowledged', 'in_progress'].includes(report.status)).length
  const closedCount = sorted.length - openCount

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">My reports</p>
          <h1 className="mt-1.5 text-[26px] leading-tight font-semibold tracking-tight text-foreground text-balance sm:text-[32px]">
            Your reports and operator updates
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground text-pretty">
            Every issue you submit is visible to transport operators. Status changes and operator notes appear here as
            soon as they are published.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" className="h-11 rounded-xl" onClick={() => onRefresh()} disabled={refreshing}>
            <RefreshCw className={cn(refreshing && 'animate-spin')} aria-hidden />
            Refresh
          </Button>
          <Button className="h-11 rounded-xl px-5 emerald-glow" onClick={onGoReport}>
            <MessageSquarePlus aria-hidden />
            Report an issue
          </Button>
        </div>
      </header>

      <section aria-label="Report summary" className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total reports', value: sorted.length },
          { label: 'Being handled', value: openCount },
          { label: 'Closed', value: closedCount },
        ].map((tile) => (
          <div key={tile.label} className="glass rounded-2xl p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{tile.label}</p>
            <p className="mt-2 font-mono text-2xl leading-none font-semibold tabular text-foreground">{tile.value}</p>
          </div>
        ))}
      </section>

      {sorted.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {sorted.map((report) => {
            const statusMeta = REPORT_STATUS_META[report.status]
            const issueMeta = ISSUE_TYPE_META[report.issue_type]
            const IssueIcon = ISSUE_ICONS[report.issue_type]
            const corridor = getCorridor(report.corridor_id)
            const dismissed = report.status === 'dismissed'
            const step = statusMeta.step
            return (
              <li key={report.id} className="glass rounded-[24px] p-5 sm:p-6">
                <article>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
                        <IssueIcon className="size-4.5" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold tracking-tight text-foreground">{issueMeta.label}</h2>
                          <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                            Ref {reportReference(report.id)}
                          </span>
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          <span className="font-mono text-primary">{corridor.code}</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3" aria-hidden />
                            {report.stop_name}
                          </span>
                          {report.route ? <span>Route {report.route}</span> : <span>Route not specified</span>}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold',
                        statusMeta.bg,
                        statusMeta.text,
                        statusMeta.border,
                      )}
                    >
                      <span className="size-1.5 rounded-full bg-current" aria-hidden />
                      {statusMeta.label}
                    </span>
                  </div>

                  <p className="mt-4 rounded-2xl border border-primary/10 bg-white/45 px-4 py-3.5 text-sm leading-relaxed text-foreground/90 text-pretty">
                    {`“${report.description}”`}
                  </p>

                  {!dismissed ? (
                    <div className="mt-5">
                      <ol className="grid grid-cols-4 gap-1.5" aria-label={`Status progress: ${statusMeta.label}`}>
                        {STATUS_FLOW.map((flowStatus, index) => {
                          const done = index <= step
                          const isCurrent = index === step
                          return (
                            <li key={flowStatus} className="flex flex-col gap-1.5">
                              <span
                                className={cn(
                                  'h-1.5 rounded-full transition-colors',
                                  done ? (isCurrent ? 'bg-primary' : 'bg-primary/55') : 'bg-primary/10',
                                )}
                                aria-hidden
                              />
                              <span
                                className={cn(
                                  'text-[10.5px] font-medium',
                                  isCurrent ? 'text-primary' : done ? 'text-foreground/80' : 'text-muted-foreground/75',
                                )}
                              >
                                {STEP_LABELS[index]}
                              </span>
                            </li>
                          )
                        })}
                      </ol>
                    </div>
                  ) : null}

                  <div
                    className={cn(
                      'mt-4 rounded-2xl border px-4 py-3.5',
                      report.operator_note
                        ? 'border-primary/20 bg-white/60'
                        : 'border-dashed border-primary/15 bg-white/30',
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
                        Operator update
                      </p>
                      <p className="font-mono text-[10.5px] text-muted-foreground">
                        Submitted {formatReportWhen(report.created_at)}
                      </p>
                    </div>
                    {report.operator_note ? (
                      <>
                        <p className="mt-1.5 text-sm leading-relaxed text-foreground/90 text-pretty">{report.operator_note}</p>
                        <p className="mt-1.5 text-[11px] text-muted-foreground">
                          {statusMeta.label} · updated {formatReportWhen(report.updated_at)}
                        </p>
                      </>
                    ) : (
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {statusMeta.description} No written note from the operations desk yet.
                      </p>
                    )}
                  </div>
                </article>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="glass flex flex-col items-center rounded-[24px] px-6 py-12 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <Inbox className="size-5" aria-hidden />
          </span>
          <h2 className="mt-3 text-base font-semibold text-foreground">You haven&apos;t reported anything yet</h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
            Seen an overcrowded bus, a long delay or a skipped stop? Send it to the operations desk and follow the
            response here.
          </p>
          <Button className="mt-4 h-11 rounded-xl px-5 emerald-glow" onClick={onGoReport}>
            <MessageSquarePlus aria-hidden />
            Report an issue
          </Button>
        </div>
      )}
    </div>
  )
}
