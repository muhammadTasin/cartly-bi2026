// Light or dark. Until the user picks one, the demo follows the
// operating system; the choice is then remembered in this browser.
// public/theme-init.js applies the same rule before React loads, so a dark
// page never flashes light.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Theme = 'light' | 'dark'
export const THEME_STORAGE_KEY = 'cartly.theme'

function storedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null // storage blocked (private mode)
  }
}

function systemTheme(): Theme {
  try {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#172036' : '#FFFFFF')
}

interface ThemeContextValue {
  theme: Theme
  /** True once the user has chosen; until then the OS setting is followed. */
  chosen: boolean
  setTheme: (theme: Theme) => void
  toggle: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children, initial }: { children: ReactNode; initial?: Theme }) {
  const [chosen, setChosen] = useState(() => initial !== undefined || storedTheme() !== null)
  const [theme, setThemeState] = useState<Theme>(() => initial ?? storedTheme() ?? systemTheme())

  useEffect(() => applyTheme(theme), [theme])

  // Follow the OS while the user has not chosen.
  useEffect(() => {
    if (chosen) return
    let media: MediaQueryList | undefined
    try {
      media = window.matchMedia?.('(prefers-color-scheme: dark)')
    } catch {
      media = undefined
    }
    if (!media) return
    const onChange = (event: MediaQueryListEvent) => setThemeState(event.matches ? 'dark' : 'light')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [chosen])

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
    setChosen(true)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // Not remembered, but still applied for this visit.
    }
  }, [])

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, chosen, setTheme, toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark') }),
    [theme, chosen, setTheme],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext)
  // Outside the provider (isolated component tests) the page is light.
  return value ?? { theme: 'light', chosen: false, setTheme: () => undefined, toggle: () => undefined }
}
