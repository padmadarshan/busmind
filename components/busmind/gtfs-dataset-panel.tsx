'use client'

import { Database, ExternalLink, RefreshCw, TriangleAlert } from 'lucide-react'
import useSWR from 'swr'
import { getGtfsDatasetSummary } from '@/app/actions/gtfs'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Panel } from './shared'

function formatDate(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const numberFormat = new Intl.NumberFormat('en-IN')

export function GtfsDatasetPanel() {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    'operator-gtfs-dataset',
    async () => {
      const result = await getGtfsDatasetSummary()
      if (!result.ok) throw new Error(result.error)
      return result.summary
    },
    { revalidateOnFocus: true },
  )

  const stats = data
    ? [
        { label: 'BMTC stops', value: data.stops, hint: 'full directory' },
        { label: 'BMTC routes', value: data.routes, hint: 'full directory' },
        { label: 'Demo trips', value: data.trips, hint: 'corridor routes' },
        { label: 'Stop times', value: data.stopTimes, hint: 'imported' },
        { label: 'Shape points', value: data.shapePoints, hint: 'route geometry' },
        { label: 'Demo stops', value: data.demoStops, hint: `${data.demoCorridors} corridors` },
      ]
    : []

  return (
    <Panel
      title="GTFS demo dataset"
      description="Transit data stored in Supabase — imported from the BMTC GTFS feed"
      className="min-w-0 lg:col-span-2"
      action={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {data ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-success sm:inline-flex">
              <span className="size-1.5 rounded-full bg-success" aria-hidden />
              Supabase · live tables
            </span>
          ) : null}
          <Button variant="outline" size="sm" onClick={() => mutate()} disabled={isValidating}>
            <RefreshCw className={cn(isValidating && 'animate-spin')} aria-hidden />
            Refresh
          </Button>
        </div>
      }
      bodyClassName="p-4 sm:p-5"
    >
      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-live="polite">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="glass-inset h-[84px] animate-pulse rounded-xl" />
          ))}
          <span className="sr-only">Loading dataset summary</span>
        </div>
      ) : error ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-critical/25 bg-critical/10 px-4 py-3.5 text-xs leading-relaxed text-critical sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex items-start gap-2">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {error instanceof Error ? error.message : 'Could not load the GTFS dataset summary.'}
          </span>
          <Button variant="outline" size="sm" onClick={() => mutate()}>
            <RefreshCw aria-hidden />
            Try again
          </Button>
        </div>
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label} className="glass-inset rounded-xl px-4 py-3">
                <p className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  {stat.label}
                </p>
                <p className="mt-1.5 font-mono text-2xl leading-none font-semibold tabular text-foreground">
                  {numberFormat.format(stat.value)}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground">{stat.hint}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Feed version</dt>
                <dd className="mt-0.5 font-mono text-[11px] font-medium text-foreground">{data.feedVersion ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Valid period</dt>
                <dd className="mt-0.5 text-[11px] font-medium text-foreground">
                  {formatDate(data.feedStartDate)} → {formatDate(data.feedEndDate)}
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Agency</dt>
                <dd className="mt-0.5 text-[11px] font-medium text-foreground">{data.agencyName}</dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Imported</dt>
                <dd className="mt-0.5 font-mono text-[11px] font-medium text-foreground">{formatDate(data.importedAt)}</dd>
              </div>
            </dl>
            {data.source ? (
              <a
                href={data.source}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg border border-border bg-white/[0.04] px-3 py-2 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                <Database className="size-3.5" aria-hidden />
                {data.publisher ? `${data.publisher} / bmtc-gtfs` : 'Feed source'}
                <ExternalLink className="size-3" aria-hidden />
              </a>
            ) : null}
          </div>

          <p className="mt-4 text-xs leading-relaxed text-muted-foreground text-pretty">
            Stops, routes, trip schedules and shapes come from the BMTC GTFS feed and live in Supabase tables
            (<code className="font-mono text-[11px] text-foreground/80">gtfs_stops</code>,{' '}
            <code className="font-mono text-[11px] text-foreground/80">gtfs_routes</code>,{' '}
            <code className="font-mono text-[11px] text-foreground/80">gtfs_trips</code>,{' '}
            <code className="font-mono text-[11px] text-foreground/80">gtfs_stop_times</code>,{' '}
            <code className="font-mono text-[11px] text-foreground/80">gtfs_shapes</code>). The three demo corridors are
            curated from the same feed. Bus positions, delays, crowding and incidents remain simulated — nothing here is
            a live BMTC feed.
          </p>
        </>
      ) : null}
    </Panel>
  )
}
