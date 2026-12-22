import { cn } from '@/lib/utils'

/** A still placeholder while the data loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('rounded-control bg-fg/[0.06]', className)} aria-hidden />
}
