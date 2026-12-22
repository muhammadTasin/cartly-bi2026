import { Check, X } from 'lucide-react'

import { cn } from '@/lib/utils'

/** A rubber stamp on the consignment note: the outcome, in words. */
export function Stamp({ met, label, animate }: { met: boolean; label: string; animate?: boolean }) {
  const Icon = met ? Check : X
  return (
    <span
      className={cn(
        'inline-flex shrink-0 -rotate-6 items-center gap-1 rounded-control border-[3px] border-double px-2 py-1 font-display text-lg font-bold',
        met ? 'border-success text-success' : 'border-danger text-danger',
        animate && 'animate-stamp',
      )}
    >
      <Icon className="size-5" strokeWidth={3} aria-hidden />
      {label}
    </span>
  )
}
