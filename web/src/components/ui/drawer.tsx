import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useRef, type ReactNode } from 'react'

import { useLang } from '@/i18n/lang'

import { Button } from './button'

/** Side panel for details that keep the list visible behind them. Focus stays
 * inside it and goes back to what opened it. */
export function Drawer({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  subtitle: ReactNode
  children: ReactNode
}) {
  const { t } = useLang()
  const opener = useRef<HTMLElement | null>(null)
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 animate-fade-in bg-ink/40 dark:bg-black/60" />
        <DialogPrimitive.Content
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl animate-drawer-in flex-col border-l border-line-strong bg-surface focus:outline-none"
          // There is no Dialog.Trigger (a table row opens it), so remember the opener here.
          onOpenAutoFocus={() => {
            opener.current = document.activeElement as HTMLElement | null
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const back = opener.current?.isConnected ? opener.current : document.getElementById('main')
            back?.focus()
          }}
        >
          <header className="flex items-start justify-between gap-4 border-b border-line px-4 py-3 md:px-6">
            <div className="min-w-0">
              <DialogPrimitive.Title className="font-display text-xl font-bold">{title}</DialogPrimitive.Title>
              <DialogPrimitive.Description className="text-sm text-fg-muted">{subtitle}</DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" size="icon" aria-label={t('Close', 'বন্ধ করুন')}>
                <X aria-hidden />
              </Button>
            </DialogPrimitive.Close>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
