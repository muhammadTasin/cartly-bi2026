// Renders the whole app on a route, with the real data files behind fetch.
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import configFile from '../../../engine/out/config.json'
import marketingFile from '../../../engine/out/marketing.json'
import ordersFile from '../../../engine/out/orders.json'
import modelFile from '../../../finance/out/model.json'

import { App } from '@/App'

export const files = {
  'model.json': modelFile,
  'config.json': configFile,
  'orders.json': ordersFile,
  'marketing.json': marketingFile,
}

export function serveData(changed: Record<string, unknown> = {}) {
  const fetchMock = vi.fn(async (input: string) => {
    const name = input.split('/').pop() ?? ''
    const body = changed[name] ?? files[name as keyof typeof files]
    return { ok: body !== undefined, status: body ? 200 : 404, json: async () => structuredClone(body) }
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** Opens the app on a route and waits for the page heading. */
export async function openApp(path = '/') {
  window.location.hash = `#${path}`
  const user = userEvent.setup()
  const view = render(<App />)
  await screen.findByRole('heading', { level: 1 })
  return { user, ...view }
}
