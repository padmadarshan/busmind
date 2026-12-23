import { Radar } from 'lucide-react'
import { cn } from '@/lib/utils'

export function BrandLogo({
  className,
  tagline = 'Bengaluru transit',
  markClassName,
  wordClassName,
  taglineClassName,
}: {
  className?: string
  tagline?: string
  markClassName?: string
  wordClassName?: string
  taglineClassName?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-primary to-[#24a879] text-primary-foreground shadow-[0_10px_22px_-10px_rgba(13,107,80,0.7)]',
          markClassName,
        )}
      >
        <span className="bm-logo-sweep" aria-hidden />
        <Radar className="relative size-[18px]" aria-hidden />
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn('text-[16px] font-semibold tracking-tight text-foreground', wordClassName)}>BusMind</span>
        <span
          className={cn(
            'mt-1 font-mono text-[9.5px] uppercase tracking-[0.2em] text-muted-foreground',
            taglineClassName,
          )}
        >
          {tagline}
        </span>
      </span>
    </span>
  )
}
