import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import modelFile from '../../../finance/out/model.json'

import { App } from '@/App'
import { openApp, serveData } from '@/test/app'

const EN_BANNER = 'Synthetic data: no real customers or orders'
const BN_BANNER = 'কৃত্রিম ডেটা: কোনো আসল গ্রাহক বা অর্ডার নেই'
const toBangla = () => screen.getByRole('button', { name: 'বাংলা' })

beforeEach(() => {
  serveData()
})

describe('every route', () => {
  it.each(['/', '/orders', '/policy', '/marketing'])('%s carries the banner in both languages', async (path) => {
    const { user } = await openApp(path)
    expect(screen.getByText(EN_BANNER)).toBeVisible()
    await user.click(toBangla())
    expect(screen.getByText(BN_BANNER)).toBeVisible()
    expect(document.documentElement.lang).toBe('bn')
    expect(window.localStorage.getItem('cartly.lang')).toBe('bn')
  })

  it('switches theme and remembers it', async () => {
    const { user } = await openApp('/')
    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(window.localStorage.getItem('cartly.theme')).toBe('dark')
  })

  it('has a skip link that moves focus to the page without changing the route', async () => {
    const { user } = await openApp('/policy')
    await user.click(screen.getByRole('link', { name: 'Skip to content' }))
    expect(document.activeElement).toBe(screen.getByRole('main'))
    expect(window.location.hash).toBe('#/policy')
  })
})

describe('when the data does not load', () => {
  it('shows an error with Retry, and Retry loads it', async () => {
    const working = serveData()
    let attempts = 0
    vi.stubGlobal('fetch', (input: string) =>
      attempts++ < 4 ? Promise.reject(new Error('offline')) : working(input),
    )
    window.location.hash = '#/'
    const user = userEvent.setup()
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('The demo data did not load.')
    expect(screen.getByText(EN_BANNER)).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('targets')
  })
})

describe('Overview', () => {
  const targets = () => screen.getByRole('region', { name: 'The three targets' })

  it('shows the base case as met, with what is to spare', async () => {
    await openApp('/')
    expect(screen.getByText('Met with Tk 0.31 crore and 4,143 deliveries to spare.')).toBeVisible()
    expect(within(targets()).getByText('1,904,143')).toBeVisible()
    expect(within(targets()).queryByText('Missed')).not.toBeInTheDocument()
  })

  it('shows a stress case as missed in words', async () => {
    const { user } = await openApp('/')
    await user.selectOptions(screen.getByLabelText('Case shown'), 'effects_75')
    expect(within(targets()).getAllByText('Missed')).toHaveLength(2)
    expect(
      screen.getByText('Missed: the loss is Tk 0.46 crore over the target and deliveries are 16,503 short.'),
    ).toBeVisible()
  })

  it('says the waterfall is still the base case when another case is chosen', async () => {
    const { user } = await openApp('/')
    const note = 'Base case only. The steps are not worked out for the case chosen above.'
    expect(screen.queryByText(note)).not.toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Case shown'), 'effects_50')
    expect(screen.getByText(note)).toBeVisible()
  })

  it('trusts the model when a figure only rounds onto its target', async () => {
    const model = structuredClone(modelFile)
    Object.assign(model.cases[0]!, { loss: 26, meets_loss: false })
    serveData({ 'model.json': model })
    await openApp('/')
    expect(within(targets()).getByText('Missed')).toBeVisible()
    expect(within(targets()).getByText('Over by less than Tk 0.01 crore')).toBeVisible()
  })

  it('lists the nine cases with their result in words, and a click shows one', async () => {
    const { user } = await openApp('/')
    const cases = screen.getByRole('region', { name: 'The nine cases' })
    expect(within(cases).getAllByRole('button')).toHaveLength(9)
    const noFee = within(cases).getByRole('button', { name: /No cash fee/ })
    expect(noFee).toHaveTextContent('Loss missed')
    await user.click(noFee)
    expect(noFee).toHaveAttribute('aria-pressed', 'true')
    expect(within(targets()).getByText('Missed')).toBeVisible()
  })

  it('labels the fee step as pricing, not AI, in both languages', async () => {
    const { user } = await openApp('/')
    expect(screen.getByText('Tk 20 cash fee: pricing, not AI')).toBeVisible()
    await user.click(toBangla())
    expect(screen.getByText('ক্যাশ অন ডেলিভারিতে ৳২০ ফি: এটি মূল্যনীতি, এআই নয়')).toBeVisible()
  })

  it('says of every step whether it is engine, pricing, sellers or cost', async () => {
    await openApp('/')
    const steps = within(screen.getByRole('list', { name: /How the yearly loss falls/ })).getAllByRole('listitem')
    expect(steps.map((step) => step.getAttribute('data-lever'))).toEqual([null, 'engine', 'engine', 'pricing', 'seller', 'cost', null])
    expect(steps[1]).toHaveTextContent('engine')
    expect(steps[3]).toHaveTextContent('pricing')
    expect(steps[4]).toHaveTextContent('sellers')
    expect(steps[5]).toHaveTextContent('cost')
    expect(steps[5]).toHaveTextContent('+1.64')
  })

  it('shows the waterfall as a table', async () => {
    const { user } = await openApp('/')
    await user.click(screen.getByRole('checkbox', { name: 'Show as table' }))
    const fee = within(screen.getByRole('table', { name: /How the yearly loss falls/ })).getByRole('row', { name: /cash fee/ })
    for (const text of ['pricing', '-3.00', '28.62']) expect(fee).toHaveTextContent(text)
  })

  it('says the figures come from the finance model, not the sample', async () => {
    await openApp('/')
    expect(screen.getByText(/These figures come from our finance model, not from the sample orders/)).toBeVisible()
  })
})

describe('Orders', () => {
  const open = async (user: ReturnType<typeof userEvent.setup>, id: string) => {
    await user.click(screen.getByRole('button', { name: `Open order ${id}` }))
    return screen.getByRole('dialog')
  }
  const log = () => screen.getByRole('region', { name: 'Override log' })
  const allOff = () =>
    window.sessionStorage.setItem(
      'cartly.policy',
      JSON.stringify({ modes: { message: 'off', address: 'off', call: 'off', prepay: 'off' }, params: {}, log: [] }),
    )

  it('shows Ship with a reason for a prepaid order', async () => {
    const { user } = await openApp('/orders')
    const drawer = await open(user, 'SYN-108503')
    expect(within(drawer).getByTestId('decision')).toHaveTextContent('Ship')
    expect(within(drawer).getByText('The order is already paid')).toBeVisible()
    expect(within(drawer).getByText('The order is already paid, so it ships without checks.')).toBeVisible()
  })

  it('shows Ship with a reason when every action is off', async () => {
    allOff()
    const { user } = await openApp('/orders')
    const drawer = await open(user, 'SYN-108486')
    expect(within(drawer).getByTestId('decision')).toHaveTextContent('Ship')
    expect(within(drawer).getByText('Every action is turned off, so the order ships.')).toBeVisible()
  })

  it('never leaves a cell empty', async () => {
    allOff()
    await openApp('/orders')
    const cells = within(screen.getByRole('table', { name: 'Sample orders' })).getAllByRole('cell')
    expect(cells.length).toBeGreaterThan(20)
    for (const cell of cells) expect(cell.textContent).not.toBe('')
  })

  it('filters by action and by area', async () => {
    const { user } = await openApp('/orders')
    expect(screen.getByRole('status')).toHaveTextContent('400 orders')
    await user.selectOptions(screen.getByLabelText('Action'), 'call')
    expect(screen.getByRole('status')).toHaveTextContent('16 orders')
    await user.selectOptions(screen.getByLabelText('Risk'), 'high')
    expect(screen.getByRole('status')).toHaveTextContent('0 orders')
    expect(screen.getByText(/No order matches these filters/)).toBeVisible()
    await user.selectOptions(screen.getByLabelText('Action'), 'all')
    await user.selectOptions(screen.getByLabelText('Risk'), 'all')
    await user.selectOptions(screen.getByLabelText('Area'), 'dhaka')
    expect(screen.getByRole('status')).toHaveTextContent('185 orders')
  })

  it('carries the note about the messages and the fee', async () => {
    const { user } = await openApp('/orders')
    const drawer = await open(user, 'SYN-108486')
    expect(
      within(drawer).getByText(
        'Two standard messages go to every order. The Tk 20 cash fee is the same for every cash customer and plays no part in this decision.',
      ),
    ).toBeVisible()
  })

  it('refuses an override without a reason and logs one with a reason', async () => {
    const { user } = await openApp('/orders')
    expect(log()).toHaveTextContent('No overrides yet')
    const drawer = await open(user, 'SYN-108486')
    await user.selectOptions(within(drawer).getByLabelText('New action'), 'call')
    await user.type(within(drawer).getByLabelText('Reason (needed)'), '   ')
    await user.click(within(drawer).getByRole('button', { name: 'Save override' }))
    expect(within(drawer).getByRole('alert')).toHaveTextContent('Write a reason before saving.')
    expect(window.sessionStorage.getItem('cartly.policy') ?? '').not.toContain('SYN-108486')

    await user.type(within(drawer).getByLabelText('Reason (needed)'), 'Customer asked for a call')
    await user.click(within(drawer).getByRole('button', { name: 'Save override' }))
    expect(within(drawer).queryByRole('alert')).not.toBeInTheDocument()
    expect(within(drawer).getByTestId('decision')).toHaveTextContent('Call')
    await user.keyboard('{Escape}')
    expect(log()).toHaveTextContent('SYN-108486: Message changed to Call')
    expect(log()).toHaveTextContent('Customer asked for a call')
    expect(screen.getByRole('row', { name: /SYN-108486/ })).toHaveTextContent('Changed by staff')
  })

  it('traps focus in the drawer and gives it back', async () => {
    const { user } = await openApp('/orders')
    const opener = screen.getByRole('button', { name: 'Open order SYN-108516' })
    opener.focus()
    await user.keyboard('{Enter}')
    const drawer = screen.getByRole('dialog')
    for (let press = 0; press < 12; press++) {
      await user.tab()
      expect(drawer.contains(document.activeElement)).toBe(true)
    }
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(document.activeElement).toBe(opener))
  })
})

describe('Policy', () => {
  const row = (name: string) =>
    within(screen.getByRole('table', { name: 'On the 400 sample orders' })).getByRole('row', { name: new RegExp(`^${name}`) })
  const counts = (name: string) => within(row(name)).getAllByRole('cell').map((cell) => cell.textContent)
  const setMode = (user: ReturnType<typeof userEvent.setup>, action: string, mode: string) =>
    user.click(within(screen.getByRole('radiogroup', { name: `Mode for ${action}` })).getByRole('radio', { name: mode }))

  it('counts a watched action as suggested and an auto one as done', async () => {
    const { user } = await openApp('/policy')
    expect(counts('Call')).toEqual(['16', '0'])
    await setMode(user, 'Call', 'Auto')
    expect(counts('Call')).toEqual(['16', '16'])
  })

  it('ships everything when every action is off', async () => {
    const { user } = await openApp('/policy')
    for (const action of ['Message', 'Address check', 'Call', 'Prepayment']) await setMode(user, action, 'Off')
    expect(counts('Ship')).toEqual(['400', '400'])
    expect(counts('Message')).toEqual(['0', '0'])
  })

  it('moves the counts when a number changes, and resets', async () => {
    const { user } = await openApp('/policy')
    expect(counts('Prepayment')[0]).toBe('26')
    const floor = screen.getByRole('spinbutton', { name: 'Only when risk is at least (%)' })
    await user.clear(floor)
    await user.type(floor, '100')
    expect(counts('Prepayment')[0]).toBe('0')
    await user.click(screen.getByRole('button', { name: 'Reset to starting values' }))
    expect(counts('Prepayment')[0]).toBe('26')
  })

  it('keeps the settings for this browser tab', async () => {
    const first = await openApp('/policy')
    await setMode(first.user, 'Call', 'Auto')
    first.unmount()
    await openApp('/policy')
    expect(counts('Call')).toEqual(['16', '16'])
  })

  it('starts from the defaults when the saved settings are damaged', async () => {
    window.sessionStorage.setItem('cartly.policy', '{"modes":{"call":"maybe"},"log":7')
    await openApp('/policy')
    expect(counts('Call')).toEqual(['16', '0'])
  })

  it('marks which numbers are assumed and says what the sample is not', async () => {
    await openApp('/policy')
    expect(screen.getByText('This sample does not reproduce the financial model.')).toBeVisible()
    expect(screen.getAllByText('our assumption').length).toBeGreaterThanOrEqual(5)
    expect(screen.getAllByText('from the case').length).toBeGreaterThanOrEqual(3)
  })
})

describe('Marketing', () => {
  const stat = (name: string) => screen.getByRole('group', { name })
  const share = () => screen.getByRole('spinbutton', { name: 'Share of spend to cut (%)' })

  it('starts at the cut the finance model assumes', async () => {
    await openApp('/marketing')
    expect(share()).toHaveValue(25)
    expect(stat('Spend cut')).toHaveTextContent('25%')
  })

  it('ranks campaigns by returning customers for each taka', async () => {
    await openApp('/marketing')
    const rows = within(screen.getByRole('table', { name: 'Campaigns, best first' })).getAllByRole('row')
    expect(rows).toHaveLength(21)
    expect(rows[1]).toHaveTextContent('Facebook 2')
    expect(rows[1]).toHaveTextContent('Keep')
    expect(rows[20]).toHaveTextContent('Cut')
  })

  it('shows the first orders lost with the cut, and follows the control', async () => {
    const { user } = await openApp('/marketing')
    expect(stat('First orders lost, at most')).not.toHaveTextContent(/^First orders lost, at most\s*0/)
    const before = stat('First orders lost, at most').textContent
    await user.clear(share())
    await user.type(share(), '50')
    expect(stat('First orders lost, at most').textContent).not.toBe(before)
    await user.clear(share())
    await user.type(share(), '0')
    expect(within(stat('First orders lost, at most')).getByTestId('value')).toHaveTextContent(/^0$/)
  })
})
