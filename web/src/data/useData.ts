import { createContext, useContext, useEffect, useState } from 'react'

import type { Campaign, ConfigFile, Model, Order } from '@/domain/types'

export interface AppData {
  model: Model
  config: ConfigFile
  orders: Order[]
  campaigns: Campaign[]
}

/** A request that hangs ends in the Retry screen, like one that fails. */
const TIME_LIMIT_MS = 15_000

async function load<T>(name: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`, { signal })
  if (!response.ok) throw new Error(`${name}.json: ${response.status}`)
  return (await response.json()) as T
}

async function loadAll(signal: AbortSignal): Promise<AppData> {
  const [model, config, orders, marketing] = await Promise.all([
    load<Model>('model', signal),
    load<ConfigFile>('config', signal),
    load<{ orders: Order[] }>('orders', signal),
    load<{ campaigns: Campaign[] }>('marketing', signal),
  ])
  return { model, config, orders: orders.orders, campaigns: marketing.campaigns }
}

/** Loads the data files once; `retry` tries again after a failure. */
export function useData() {
  const [state, setState] = useState<{ data?: AppData; failed?: boolean }>({})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    const abort = new AbortController()
    const timer = window.setTimeout(() => abort.abort(), TIME_LIMIT_MS)
    setState({})
    loadAll(abort.signal)
      .then(
        (data) => current && setState({ data }),
        () => current && setState({ failed: true }),
      )
      .finally(() => window.clearTimeout(timer))
    return () => {
      current = false
      window.clearTimeout(timer)
      abort.abort()
    }
  }, [attempt])

  return { ...state, retry: () => setAttempt((n) => n + 1) }
}

export const DataContext = createContext<AppData | null>(null)

export function useAppData(): AppData {
  const data = useContext(DataContext)
  if (!data) throw new Error('useAppData must be used inside <DataContext.Provider>')
  return data
}
