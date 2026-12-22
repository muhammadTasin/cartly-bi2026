import { useLang } from '@/i18n/lang'
import type { Kind } from '@/domain/types'

/** Says where a number comes from. The amber "A" marks our assumption. */
export function SourceTag({ kind }: { kind: Kind }) {
  const { t } = useLang()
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
