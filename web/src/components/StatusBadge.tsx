import type { ReactNode } from 'react'

import { TONE_CLASSES, type StatusView } from '@/domain/status'
import { cn } from '@/lib/utils'

export function StatusBadge({ status, className, icon }: { status: StatusView; className?: string; icon?: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-chip border px-1.5 text-xs font-semibold', TONE_CLASSES[status.tone], className)}>
      {icon}
      {status.label}
    </span>
  )
}
