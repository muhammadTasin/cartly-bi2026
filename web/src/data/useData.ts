import { createContext, useContext, useEffect, useState } from 'react'

import type { Campaign, ConfigFile, Model, Order } from '@/domain/types'

export interface AppData {
  model: Model
  config: ConfigFile
  orders: Order[]
  campaigns: Campaign[]
}

async function load<T>(name: string): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`)
  if (!response.ok) throw new Error(`${name}.json: ${response.status}`)
  return (await response.json()) as T
}

async function loadAll(): Promise<AppData> {
  const [model, config, orders, marketing] = await Promise.all([
    load<Model>('model'),
    load<ConfigFile>('config'),
    load<{ orders: Order[] }>('orders'),
    load<{ campaigns: Campaign[] }>('marketing'),
  ])
  return { model, config, orders: orders.orders, campaigns: marketing.campaigns }
}

/** Loads the data files once; `retry` tries again after a failure. */
export function useData() {
  const [state, setState] = useState<{ data?: AppData; failed?: boolean }>({})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    setState({})
    loadAll().then(
      (data) => current && setState({ data }),
      () => current && setState({ failed: true }),
    )
    return () => {
      current = false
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
