import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'bn' | 'en'

const STORAGE_KEY = 'cartly.lang'

function readStoredLang(): Lang {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'en' || stored === 'bn') return stored
  } catch {
    // Storage blocked (private mode): fall back to the default.
  }
  return 'en' // English first: the pitch is in English.
}

interface LangContextValue {
  lang: Lang
  isBn: boolean
  setLang: (lang: Lang) => void
  /** Pick the string for the current language: t('Team', 'টিম'). */
  t: (en: string, bn: string) => string
}

const LangContext = createContext<LangContextValue | null>(null)

export function LangProvider({ children, initial }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(() => initial ?? readStoredLang())

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Not persisted; the choice still applies to this tab.
    }
  }, [])

  const value = useMemo<LangContextValue>(
    () => ({ lang, isBn: lang === 'bn', setLang, t: (en, bn) => (lang === 'bn' ? bn : en) }),
    [lang, setLang],
  )
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export function useLang(): LangContextValue {
  const value = useContext(LangContext)
  if (!value) throw new Error('useLang must be used inside <LangProvider>')
  return value
}
