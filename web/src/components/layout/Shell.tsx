// Sidebar on wide screens, four items along the bottom under 768 px.
import { RotateCcw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ErrorBoundary'
import { LanguageToggle } from '@/components/LanguageToggle'
import { SyntheticBanner } from '@/components/SyntheticBanner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DataContext, useData } from '@/data/useData'
import { useLang } from '@/i18n/lang'
import { cn } from '@/lib/utils'
import { PolicyProvider } from '@/state/PolicyState'
import { ThemeToggle } from '@/theme/ThemeToggle'

import { NAV } from './nav'

function Brand({ className }: { className?: string }) {
  const { t } = useLang()
  return (
    <p className={cn('leading-tight', className)}>
      <span className="block font-display text-xl font-bold">Cartly</span>
      <span className="block text-xs opacity-80">{t('Order trust engine', 'অর্ডার ট্রাস্ট ইঞ্জিন')}</span>
    </p>
  )
}

function Status({ failed, onRetry }: { failed?: boolean; onRetry: () => void }) {
  const { t } = useLang()
  if (failed) {
    return (
      <div role="alert" className="mx-auto mt-8 max-w-md rounded-panel border border-line bg-surface p-6 text-center">
        <p className="text-lg font-semibold">{t('The demo data did not load.', 'ডেমোর ডেটা লোড হয়নি।')}</p>
        <p className="mt-2 text-sm text-fg-muted">{t('Check the connection to this page, then try again.', 'ইন্টারনেট সংযোগ ঠিক আছে কি না দেখে আবার চেষ্টা করুন।')}</p>
        <Button variant="primary" className="mt-4" onClick={onRetry}>
          <RotateCcw aria-hidden /> {t('Retry', 'আবার চেষ্টা করুন')}
        </Button>
      </div>
    )
  }
  return (
    <div role="status" aria-label={t('Loading the demo data', 'ডেমোর ডেটা লোড হচ্ছে')} className="space-y-3">
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}

export function Shell() {
  const { t } = useLang()
  const { pathname } = useLocation()
  const { data, failed, retry } = useData()
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    document.documentElement.scrollTop = 0
  }, [pathname])

  return (
    <div className="min-h-dvh md:pl-52">
      <a
        href="#main"
        // HashRouter owns the address, so move focus without following the link.
        onClick={(event) => {
          event.preventDefault()
          main.current?.focus()
        }}
        className="sr-only z-50 rounded-control bg-primary px-4 py-3 text-sm font-semibold text-on-fill focus:not-sr-only focus:fixed focus:left-2 focus:top-2"
      >
        {t('Skip to content', 'মূল অংশে যান')}
      </a>

      <aside className="on-ink fixed inset-y-0 left-0 z-20 hidden w-52 flex-col bg-ink text-white md:flex">
        <Brand className="px-5 py-4" />
        <nav aria-label={t('Main', 'প্রধান')} className="flex flex-col gap-1 px-3">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className={({ isActive }) =>
                cn('flex min-h-11 items-center gap-3 rounded-control px-3 py-2', isActive ? 'bg-white/[0.14] font-semibold' : 'text-white/80 hover:bg-white/[0.08]')
              }
            >
              <item.icon className="size-5 shrink-0" aria-hidden />
              {t(item.en, item.bn)}
            </NavLink>
          ))}
        </nav>
      </aside>

      <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-3 border-b border-line bg-surface px-4 py-2 md:px-6">
        <Brand className="md:hidden" />
        <SyntheticBanner className="order-last mt-2 w-full md:order-none md:mt-0 md:w-auto" />
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <LanguageToggle />
        </div>
      </header>

      <main id="main" ref={main} tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 pb-24 pt-4 focus:outline-none md:px-6 md:pb-8">
        {data ? (
          <DataContext.Provider value={data}>
            <ErrorBoundary resetKey={pathname}>
              <PolicyProvider file={data.config}>
                <Outlet />
              </PolicyProvider>
            </ErrorBoundary>
          </DataContext.Provider>
        ) : (
          <Status failed={failed} onRetry={retry} />
        )}
      </main>

      <nav aria-label={t('Main', 'প্রধান')} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface md:hidden">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            className={({ isActive }) =>
              cn(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 border-t-2 px-1 text-center text-xs',
                isActive ? 'border-primary font-semibold text-primary' : 'border-transparent text-fg-muted',
              )
            }
          >
            <item.icon className="size-5" aria-hidden />
            {t(item.en, item.bn)}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
