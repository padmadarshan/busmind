'use client'

import dynamic from 'next/dynamic'
import { cn } from '@/lib/utils'

const CorridorMapCanvas = dynamic(
  () => import('./corridor-map-canvas').then((mod) => mod.CorridorMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-background">
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          Loading corridor map
        </span>
      </div>
    ),
  },
)

export function CorridorMap({ corridorId, className }: { corridorId: string; className?: string }) {
  return (
    <div className={cn('relative h-[400px] w-full overflow-hidden rounded-xl border border-border bg-background sm:h-[440px] lg:h-[500px]', className)}>
      <CorridorMapCanvas corridorId={corridorId} />
    </div>
  )
}
