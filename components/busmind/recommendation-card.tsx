'use client'

import { CheckCircle2, Play, Sparkles, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useNetwork } from '@/lib/busmind/network-context'
import { useBusMind } from '@/lib/busmind/store'
import type { Recommendation } from '@/lib/busmind/types'
import { formatNumber } from '@/lib/busmind/utils'
import { cn } from '@/lib/utils'
import { FeasibilityBadge, RouteChip } from './shared'

export function RecommendationCard({ rec, className }: { rec: Recommendation; className?: string }) {
  const { getCorridor } = useNetwork()
  const { state, dispatch } = useBusMind()
  const [previewOpen, setPreviewOpen] = useState(false)

  const incident = state.disruptions.find((item) => item.id === rec.disruptionId)
  const corridor = getCorridor(rec.corridorId)
  const stop = incident ? corridor.stops.find((item) => item.id === incident.stopId) : undefined
  const canAct = rec.status === 'pending' && Boolean(incident && incident.status !== 'resolved')

  function apply(closePreview = false) {
    dispatch({ type: 'ACCEPT_RECOMMENDATION', id: rec.id })
    if (closePreview) setPreviewOpen(false)
    toast.success(`${rec.shortLabel} applied`, {
      description: `${formatNumber(rec.impactPassengers)} passengers restored · average wait down ${rec.waitSavedMin.toFixed(1)} min`,
    })
  }

  function complete() {
    dispatch({ type: 'COMPLETE_RECOMMENDATION', id: rec.id })
    toast.success(`${rec.shortLabel} marked complete`, {
      description: 'The linked incident is now resolved and residual exposure is cleared.',
    })
  }

  function dismiss() {
    dispatch({ type: 'DISMISS_RECOMMENDATION', id: rec.id })
    toast(`Plan dismissed — ${rec.shortLabel}`, {
      description: 'The incident stays open and the option is removed from the queue.',
    })
  }

  return (
    <article
      className={cn(
        'flex flex-col rounded-xl glass p-4 transition-colors duration-150 hover:border-primary/35 sm:p-5',
        rec.status === 'accepted' && 'border-success/30',
        rec.status === 'dismissed' && 'opacity-70',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
            <Sparkles className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {incident ? <RouteChip route={incident.route} /> : null}
              {stop ? <span className="text-[11px] text-muted-foreground">{stop.name}</span> : null}
              {rec.simulated ? (
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary/90">Sim plan</span>
              ) : null}
            </div>
            <h3 className="mt-1.5 text-[15px] font-medium leading-snug text-foreground text-pretty">{rec.action}</h3>
          </div>
        </div>
        <FeasibilityBadge feasibility={rec.feasibility} />
      </div>

      <p className="mt-3 text-sm leading-relaxed text-muted-foreground text-pretty">{rec.rationale}</p>

      <dl className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border">
        <div className="glass-inset px-3 py-2.5">
          <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Passengers protected</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold tabular text-foreground">
            {formatNumber(rec.impactPassengers)}
          </dd>
        </div>
        <div className="glass-inset px-3 py-2.5">
          <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Avg wait saved</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold tabular text-foreground">
            −{rec.waitSavedMin.toFixed(1)} min
          </dd>
        </div>
        <div className="glass-inset px-3 py-2.5">
          <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Response ETA</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold tabular text-foreground">{rec.etaMin} min</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
        <span className="text-[11px] text-muted-foreground">
          Model confidence <span className="font-mono text-foreground">{rec.confidence}%</span> · drafted {rec.createdAt}
        </span>

        {canAct ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <Button size="sm" onClick={() => apply()}>
              <CheckCircle2 aria-hidden />
              Accept
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPreviewOpen(true)}>
              <Play aria-hidden />
              Simulate
            </Button>
            <Button size="sm" variant="ghost" onClick={dismiss}>
              <X aria-hidden />
              Dismiss
            </Button>
          </div>
        ) : rec.status === 'accepted' ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-[11px] font-medium text-success">
              <CheckCircle2 className="size-3.5" aria-hidden />
              {rec.completedAt ? `Completed ${rec.completedAt}` : `Applied at ${rec.acceptedAt}`}
            </span>
            {incident && incident.status !== 'resolved' ? (
              <Button size="sm" variant="outline" onClick={complete}>
                <CheckCircle2 aria-hidden />
                Complete
              </Button>
            ) : null}
          </div>
        ) : rec.status === 'dismissed' ? (
          <span className="text-[11px] text-muted-foreground">{rec.dismissedReason ?? 'Dismissed by operator'}</span>
        ) : (
          <span className="text-[11px] text-muted-foreground">Incident closed — no action needed</span>
        )}
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="leading-snug">Simulation preview</DialogTitle>
            <DialogDescription>
              Projected outcome if dispatch applies this plan on {corridor.code} · {corridor.name}. Model output from
              simulated data.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border border-border glass-inset px-3.5 py-3">
            <p className="text-sm font-medium leading-snug text-foreground text-pretty">{rec.action}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {rec.etaMin} min response time ·{' '}
              {rec.feasibility === 'feasible'
                ? 'no approval gate'
                : rec.feasibility === 'approval'
                  ? 'dispatcher approval required'
                  : 'constrained by vehicle availability'}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-2">
            <div className="rounded-lg glass px-3 py-2.5">
              <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Passengers protected</dt>
              <dd className="mt-0.5 font-mono text-base font-semibold tabular text-foreground">
                {formatNumber(rec.impactPassengers)}
              </dd>
            </div>
            <div className="rounded-lg glass px-3 py-2.5">
              <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Avg wait saved</dt>
              <dd className="mt-0.5 font-mono text-base font-semibold tabular text-success">
                −{rec.waitSavedMin.toFixed(1)} min
              </dd>
            </div>
            <div className="rounded-lg glass px-3 py-2.5">
              <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Model confidence</dt>
              <dd className="mt-0.5 font-mono text-base font-semibold tabular text-foreground">{rec.confidence}%</dd>
            </div>
            <div className="rounded-lg glass px-3 py-2.5">
              <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Response ETA</dt>
              <dd className="mt-0.5 font-mono text-base font-semibold tabular text-foreground">{rec.etaMin} min</dd>
            </div>
          </dl>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Dispatch steps</p>
            <ol className="mt-2 flex flex-col gap-1.5">
              {rec.steps.map((step, index) => (
                <li key={step} className="flex gap-2.5 text-xs leading-relaxed text-foreground/90">
                  <span className="font-mono text-[11px] text-primary">{String(index + 1).padStart(2, '0')}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              Close preview
            </Button>
            <Button onClick={() => apply(true)}>
              <CheckCircle2 aria-hidden />
              Apply plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  )
}
