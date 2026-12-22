import { useLang } from '@/i18n/lang'
import { cn } from '@/lib/utils'

/** Segmented বাং | EN switch. Both options are always visible, so the
 * control never has to guess whether it shows the current or next language. */
export function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang } = useLang()
  const option = (value: 'bn' | 'en', label: string, aria: string) => (
    <button
      type="button"
      onClick={() => setLang(value)}
      aria-pressed={lang === value}
      aria-label={aria}
      lang={value}
      className={cn(
        'h-11 min-w-11 rounded-chip border-2 px-2 text-sm font-semibold transition-colors md:h-8',
        lang === value ? 'border-primary bg-surface text-fg' : 'border-transparent text-fg-muted hover:text-fg',
      )}
    >
      {label}
    </button>
  )
  return (
    <div role="group" aria-label="Language / ভাষা" className={cn('inline-flex shrink-0 rounded-control bg-surface-sunk p-0.5', className)}>
      {option('bn', 'বাং', 'বাংলা')}
      {option('en', 'EN', 'English')}
    </div>
  )
}
