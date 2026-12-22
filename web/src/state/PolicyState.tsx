// What the viewer changed: modes, a few numbers and the override log. Kept in
// sessionStorage, so it lasts for this browser tab only.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { toConfig } from '@/domain/policy'
import { ACTION_IDS, MODES, type Action, type ActionId, type Config, type ConfigFile, type Modes } from '@/domain/types'

export const STORAGE_KEY = 'cartly.policy'

export type Param = 'cost_tk' | 'effect' | 'min_risk'
type Params = Partial<Record<ActionId, Partial<Record<Param, number>>>>

export interface Override {
  orderId: string
  from: Action
  to: Action
  reason: string
  at: string
}

interface Saved {
  modes: Modes
  params: Params
  log: Override[]
}

const ACTIONS: readonly string[] = ['ship', ...ACTION_IDS]

function load(defaults: Config): Saved {
  const saved: Saved = { modes: { ...defaults.modes }, params: {}, log: [] }
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Saved> | null
    for (const id of ACTION_IDS) {
      const mode = stored?.modes?.[id]
      if (mode && MODES.includes(mode)) saved.modes[id] = mode
      for (const param of ['cost_tk', 'effect', 'min_risk'] as const) {
        const value = stored?.params?.[id]?.[param]
        if (typeof value === 'number' && Number.isFinite(value)) (saved.params[id] ??= {})[param] = value
      }
    }
    if (Array.isArray(stored?.log))
      saved.log = stored.log.filter(
        (entry) => typeof entry?.orderId === 'string' && typeof entry.reason === 'string' && ACTIONS.includes(entry.from) && ACTIONS.includes(entry.to),
      )
  } catch {
    // Damaged or blocked storage: start from the defaults.
  }
  return saved
}

function usePolicyState(file: ConfigFile) {
  const defaults = useMemo(() => toConfig(file), [file])
  const [saved, setSaved] = useState(() => load(defaults))

  useEffect(() => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
    } catch {
      // Not remembered; the settings still apply while the page is open.
    }
  }, [saved])

  const config = useMemo<Config>(() => {
    const actions = { ...defaults.actions }
    for (const id of ACTION_IDS) actions[id] = { ...actions[id], ...saved.params[id] }
    return { modes: saved.modes, actions }
  }, [defaults, saved.modes, saved.params])

  const setMode = useCallback((id: ActionId, mode: Modes[ActionId]) => setSaved((s) => ({ ...s, modes: { ...s.modes, [id]: mode } })), [])
  const setParam = useCallback(
    (id: ActionId, param: Param, value: number) => setSaved((s) => ({ ...s, params: { ...s.params, [id]: { ...s.params[id], [param]: value } } })),
    [],
  )
  // The log is a record, so a reset keeps it; it has its own button.
  const reset = useCallback(() => setSaved((s) => ({ modes: { ...defaults.modes }, params: {}, log: s.log })), [defaults])
  const addOverride = useCallback((entry: Override) => setSaved((s) => ({ ...s, log: [...s.log, entry] })), [])
  const clearLog = useCallback(() => setSaved((s) => ({ ...s, log: [] })), [])

  return { config, log: saved.log, setMode, setParam, reset, addOverride, clearLog }
}

const PolicyContext = createContext<ReturnType<typeof usePolicyState> | null>(null)

export function PolicyProvider({ file, children }: { file: ConfigFile; children: ReactNode }) {
  return <PolicyContext.Provider value={usePolicyState(file)}>{children}</PolicyContext.Provider>
}

export function usePolicy() {
  const value = useContext(PolicyContext)
  if (!value) throw new Error('usePolicy must be used inside <PolicyProvider>')
  return value
}
