import { Moon, Sun } from 'lucide-react'

import { useLang } from '@/i18n/lang'
import { cn } from '@/lib/utils'

import { useTheme } from './ThemeProvider'

/** One button that names what it switches to. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme()
  const { t } = useLang()
  const dark = theme === 'dark'
  const label = dark ? t('Switch to light theme', 'হালকা থিমে যান') : t('Switch to dark theme', 'গাঢ় থিমে যান')
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-fg/[0.06] hover:text-fg md:size-9',
        className,
      )}
    >
      {dark ? <Sun className="size-[18px]" aria-hidden /> : <Moon className="size-[18px]" aria-hidden />}
    </button>
  )
}
