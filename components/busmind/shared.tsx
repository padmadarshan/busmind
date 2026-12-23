import { FlaskConical } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { Feasibility, IncidentStatus, ReportStatus, RiskLevel } from '@/lib/busmind/types'
import {
  FEASIBILITY_META,
  INCIDENT_STATUS_META,
  REPORT_STATUS_META,
  RISK_META,
} from '@/lib/busmind/utils'

const pillBase =
  'inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full border px-2 text-[11px] font-medium leading-none whitespace-nowrap'

export function RiskBadge({ risk, className }: { risk: RiskLevel; className?: string }) {
  const meta = RISK_META[risk]
  return (
    <span className={cn(pillBase, meta.bg, meta.text, meta.border, className)}>
      <span className={cn('size-1.5 rounded-full', meta.dot)} aria-hidden />
      {meta.label}
    </span>
  )
}

export function IncidentStatusBadge({ status, className }: { status: IncidentStatus; className?: string }) {
  const meta = INCIDENT_STATUS_META[status]
  return <span className={cn(pillBase, meta.bg, meta.text, meta.border, className)}>{meta.label}</span>
}

export function FeasibilityBadge({ feasibility, className }: { feasibility: Feasibility; className?: string }) {
  const meta = FEASIBILITY_META[feasibility]
  return <span className={cn(pillBase, meta.bg, meta.text, meta.border, className)}>{meta.label}</span>
}

export function ReportStatusBadge({ status, className }: { status: ReportStatus; className?: string }) {
  const meta = REPORT_STATUS_META[status]
  return <span className={cn(pillBase, meta.bg, meta.text, meta.border, className)}>{meta.label}</span>
}

export function SimulatedBadge({ className, label = 'Simulated data' }: { className?: string; label?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground',
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden />
      {label}
    </span>
  )
}

export function RouteChip({ route, className }: { route: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 items-center rounded-md border border-primary/25 bg-primary/10 px-1.5 font-mono text-[11px] font-semibold tracking-tight text-primary',
        className,
      )}
    >
      {route}
    </span>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
      <div className="min-w-0">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary/90">{eyebrow}</p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-balance sm:text-[28px] sm:leading-tight">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cn('flex flex-col rounded-xl border border-border bg-card', className)}>
      <div className="flex items-start justify-between gap-3 border-b border-border/70 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-sm font-medium tracking-tight text-foreground">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </div>
      <div className={cn('flex-1 p-4 sm:p-5', bodyClassName)}>{children}</div>
    </section>
  )
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-12 text-center">
      <div className="grid size-10 place-items-center rounded-full border border-border bg-muted/50 text-muted-foreground">
        {icon}
      </div>
      <h3 className="mt-3 text-sm font-medium text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{description}</p>
    </div>
  )
}
