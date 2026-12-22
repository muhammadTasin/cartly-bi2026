import { useLang } from '@/i18n/lang'
import type { Kind } from '@/domain/types'

/**
 * Says where a number comes from. The amber "A" marks our assumption.
 * A number the viewer has changed comes from neither the case nor us.
 */
export function SourceTag({ kind, changed }: { kind: Kind; changed?: boolean }) {
  const { t } = useLang()
  if (changed) return <span className="rounded-chip border border-primary px-1.5 text-xs text-primary">{t('changed here', 'এখানে বদলানো')}</span>
  if (kind === 'case') return <span className="rounded-chip border border-line-strong px-1.5 text-xs text-fg-muted">{t('from the case', 'কেস থেকে')}</span>
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-review">
      <span aria-hidden className="inline-flex size-4 items-center justify-center rounded-chip bg-review-edge font-semibold text-ink">
        A
      </span>
      <span>{t('our assumption', 'আমাদের অনুমান')}</span>
    </span>
  )
}
