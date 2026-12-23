'use client'

export const AXIS_TICK = { fill: 'var(--muted-foreground)', fontSize: 11 }
export const GRID_STROKE = 'var(--border)'

export interface TooltipEntry {
  name?: string
  value?: number | string
  color?: string
  dataKey?: string | number
}

export function ChartTooltip({
  active,
  payload,
  label,
  unit = '',
  labelFormatter,
}: {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string | number
  unit?: string
  labelFormatter?: (label: string | number | undefined) => string
}) {
  if (!active || !payload || payload.length === 0) return null

  return (
    <div className="min-w-[150px] rounded-lg border border-border bg-popover px-3 py-2 shadow-xl shadow-black/50">
      <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
        {labelFormatter ? labelFormatter(label) : label}
      </p>
      <ul className="mt-1.5 flex flex-col gap-1">
        {payload.map((entry, index) => (
          <li
            key={`${entry.dataKey ?? entry.name ?? 'entry'}-${index}`}
            className="flex items-center justify-between gap-4 text-xs"
          >
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2 rounded-full" style={{ background: entry.color ?? 'var(--primary)' }} aria-hidden />
              {entry.name}
            </span>
            <span className="font-mono font-semibold tabular text-foreground">
              {entry.value}
              {unit}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function LegendDot({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
      {dashed ? (
        <span
          className="h-0 w-4 border-t-2 border-dashed"
          style={{ borderTopColor: color }}
          aria-hidden
        />
      ) : (
        <span className="size-2 rounded-full" style={{ background: color }} aria-hidden />
      )}
      {label}
    </span>
  )
}
