'use client'

import dynamic from 'next/dynamic'
import { cn } from '@/lib/utils'

const PassengerMapCanvas = dynamic(
  () => import('./passenger-map-canvas').then((mod) => mod.PassengerMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#e7efe8]">
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Loading map</span>
      </div>
    ),
  },
)

export function PassengerMap({
  corridorId,
  highlightedStopId,
  onSelectStop,
  className,
}: {
  corridorId: string
  highlightedStopId?: string | null
  onSelectStop?: (stopId: string) => void
  className?: string
}) {
  return (
    <div className={cn('relative h-[280px] w-full overflow-hidden rounded-2xl border border-primary/10 bg-[#e7efe8] sm:h-[320px]', className)}>
      <PassengerMapCanvas corridorId={corridorId} highlightedStopId={highlightedStopId} onSelectStop={onSelectStop} />
    </div>
  )
}
