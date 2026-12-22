import { useId, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-3xl">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-fg-muted">{description}</p> : null}
      </div>
      {actions}
    </header>
  )
}

/** A ruled sheet with its heading. */
export function Panel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn('min-w-0 rounded-panel border border-line bg-surface', className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <h2 id={id} className="text-xl">
            {title}
          </h2>
          {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

/** Label and value, one ruled field of a consignment note. */
export function Fact({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col border-b border-r border-line px-3 py-2">
      <dt className="text-xs text-fg-subtle">{label}</dt>
      <dd className="num font-semibold">{children}</dd>
    </div>
  )
}
