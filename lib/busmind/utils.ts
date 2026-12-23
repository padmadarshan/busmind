import type { Feasibility, IncidentStatus, ReportStatus, ReportType, RiskLevel } from './types'

export const DEMO_CLOCK_MIN = 15 * 60 + 10

export function formatClock(totalMinutes: number) {
  const m = ((Math.round(totalMinutes) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export function clockAt(offsetMinutes: number) {
  return formatClock(DEMO_CLOCK_MIN + offsetMinutes)
}

export function clockAgo(minutesAgo: number) {
  return clockAt(-minutesAgo)
}

export function formatNumber(value: number) {
  return value.toLocaleString('en-IN')
}

export function relativeTime(minutesAgo: number) {
  if (minutesAgo < 1) return 'just now'
  if (minutesAgo < 60) return `${minutesAgo} min ago`
  const hours = Math.floor(minutesAgo / 60)
  return `${hours} hr${hours > 1 ? 's' : ''} ago`
}

export const RISK_META: Record<
  RiskLevel,
  { label: string; text: string; bg: string; border: string; dot: string; hex: string; weight: number }
> = {
  critical: {
    label: 'Critical',
    text: 'text-critical',
    bg: 'bg-critical/10',
    border: 'border-critical/30',
    dot: 'bg-critical',
    hex: '#f2555a',
    weight: 1,
  },
  high: {
    label: 'High',
    text: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/30',
    dot: 'bg-warning',
    hex: '#f5a524',
    weight: 0.7,
  },
  medium: {
    label: 'Medium',
    text: 'text-info',
    bg: 'bg-info/10',
    border: 'border-info/30',
    dot: 'bg-info',
    hex: '#3b8cff',
    weight: 0.45,
  },
  low: {
    label: 'Low',
    text: 'text-muted-foreground',
    bg: 'bg-muted',
    border: 'border-border',
    dot: 'bg-muted-foreground/70',
    hex: '#8da0be',
    weight: 0.2,
  },
}

export const RISK_ORDER: RiskLevel[] = ['critical', 'high', 'medium', 'low']

export const FEASIBILITY_META: Record<
  Feasibility,
  { label: string; text: string; bg: string; border: string }
> = {
  feasible: {
    label: 'Feasible now',
    text: 'text-success',
    bg: 'bg-success/10',
    border: 'border-success/30',
  },
  approval: {
    label: 'Needs approval',
    text: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/30',
  },
  constrained: {
    label: 'Constrained',
    text: 'text-critical',
    bg: 'bg-critical/10',
    border: 'border-critical/30',
  },
}

export const INCIDENT_STATUS_META: Record<IncidentStatus, { label: string; text: string; bg: string; border: string }> = {
  active: { label: 'Active', text: 'text-critical', bg: 'bg-critical/10', border: 'border-critical/30' },
  monitoring: { label: 'Monitoring', text: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/30' },
  resolved: { label: 'Resolved', text: 'text-success', bg: 'bg-success/10', border: 'border-success/25' },
}

export const REPORT_TYPE_META: Record<ReportType, { label: string }> = {
  overcrowding: { label: 'Overcrowding' },
  'missed-bus': { label: 'Missed bus' },
  breakdown: { label: 'Breakdown' },
  delay: { label: 'Delay' },
}

export const REPORT_STATUS_META: Record<ReportStatus, { label: string; text: string; bg: string; border: string }> = {
  new: { label: 'New', text: 'text-info', bg: 'bg-info/10', border: 'border-info/30' },
  corroborated: { label: 'Corroborated', text: 'text-success', bg: 'bg-success/10', border: 'border-success/30' },
  dismissed: { label: 'Dismissed', text: 'text-muted-foreground', bg: 'bg-muted', border: 'border-border' },
}

export function crowdTone(crowd: number) {
  if (crowd >= 80) return { label: 'Heavy', hex: '#f2555a', text: 'text-critical', bar: 'bg-critical' }
  if (crowd >= 60) return { label: 'Busy', hex: '#f5a524', text: 'text-warning', bar: 'bg-warning' }
  return { label: 'Normal', hex: '#2dd4bf', text: 'text-success', bar: 'bg-success' }
}

export function busStatusMeta(status: 'on-route' | 'delayed' | 'unavailable') {
  if (status === 'delayed') return { label: 'Running late', text: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/30' }
  if (status === 'unavailable') return { label: 'Out of service', text: 'text-critical', bg: 'bg-critical/10', border: 'border-critical/30' }
  return { label: 'On route', text: 'text-success', bg: 'bg-success/10', border: 'border-success/25' }
}

export function interpolatePath(path: [number, number][], progress: number): [number, number] {
  if (path.length === 0) return [0, 0]
  if (path.length === 1 || progress <= 0) return path[0]

  const segments: number[] = []
  let total = 0
  for (let i = 1; i < path.length; i++) {
    const dx = path[i][0] - path[i - 1][0]
    const dy = path[i][1] - path[i - 1][1]
    const length = Math.sqrt(dx * dx + dy * dy)
    segments.push(length)
    total += length
  }

  const clamped = Math.min(Math.max(progress, 0), 1)
  let target = clamped * total
  for (let i = 0; i < segments.length; i++) {
    if (target <= segments[i] || i === segments.length - 1) {
      const ratio = segments[i] === 0 ? 0 : Math.min(target / segments[i], 1)
      return [
        path[i][0] + (path[i + 1][0] - path[i][0]) * ratio,
        path[i][1] + (path[i + 1][1] - path[i][1]) * ratio,
      ]
    }
    target -= segments[i]
  }
  return path[path.length - 1]
}
