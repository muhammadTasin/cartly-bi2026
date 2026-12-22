import { FlaskConical } from 'lucide-react'

import { useLang } from '@/i18n/lang'
import { cn } from '@/lib/utils'

/** On every screen: nothing here is a real customer or order. */
export function SyntheticBanner({ className }: { className?: string }) {
  const { t } = useLang()
  return (
    <p className={cn('flex items-center gap-2 rounded-control border border-dashed border-primary bg-primary-tint px-3 py-1 text-xs font-semibold', className)}>
      <FlaskConical className="size-4 shrink-0 text-primary" aria-hidden />
      {t('Synthetic data: no real customers or orders', 'কৃত্রিম ডেটা: কোনো আসল ক্রেতা বা অর্ডার নেই')}
    </p>
  )
}
