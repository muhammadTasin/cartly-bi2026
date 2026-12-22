import { useId, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** A row of measurements in one band, divided by hairlines, rather than a
 * grid of separate cards. */
export function KpiStrip({ children, label, className }: { children: ReactNode; label: string; className?: string }) {
  return (
    <section
      aria-label={label}
      className={cn('grid divide-y divide-line rounded-panel border border-line bg-surface lg:grid-cols-3 lg:divide-x lg:divide-y-0', className)}
    >
      {children}
    </section>
  )
}

export function Kpi({ label, value, sub, aside }: { label: ReactNode; value: ReactNode; sub?: ReactNode; aside?: ReactNode }) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className="min-w-0 px-4 py-3">
      <div className="flex min-h-11 items-start justify-between gap-3">
        <p id={id} className="text-sm font-semibold text-fg-muted">
          {label}
        </p>
        {aside}
      </div>
      <p data-testid="value" className="num font-display text-3xl font-bold leading-tight">
        {value}
      </p>
      {sub ? <div className="mt-1 text-sm text-fg-muted">{sub}</div> : null}
    </div>
  )
}
