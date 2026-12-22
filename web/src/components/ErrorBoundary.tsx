import { RotateCcw } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'

import { useLang } from '@/i18n/lang'

import { Button } from './ui/button'

function Fallback() {
  const { t } = useLang()
  return (
    <div role="alert" className="mx-auto mt-8 max-w-md rounded-panel border border-line bg-surface p-6 text-center">
      <p className="text-lg font-semibold">{t('This page stopped working', 'এই পাতাটি কাজ করা বন্ধ করেছে')}</p>
      <p className="mt-2 text-sm text-fg-muted">{t('Reload the page to start again.', 'আবার শুরু করতে পাতাটি রিলোড করুন।')}</p>
      <Button className="mt-4" variant="primary" onClick={() => window.location.reload()}>
        <RotateCcw aria-hidden /> {t('Reload', 'রিলোড')}
      </Button>
    </div>
  )
}

/** Keeps one broken page from blanking the whole demo. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[demo] page crashed', error, info.componentStack)
  }

  componentDidUpdate(previous: { resetKey?: string }) {
    if (previous.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }

  render() {
    return this.state.error ? <Fallback /> : this.props.children
  }
}
