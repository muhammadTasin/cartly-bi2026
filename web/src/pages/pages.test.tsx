import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import modelFile from '../../../finance/out/model.json'

import { App } from '@/App'
import { files, openApp, serveData } from '@/test/app'

const EN_BANNER = 'Synthetic data: no real customers or orders'
const BN_BANNER = 'কৃত্রিম ডেটা: কোনো আসল ক্রেতা বা অর্ডার নেই'
const toBangla = () => screen.getByRole('button', { name: 'বাংলা' })
/** A sample with just this order, so it is on the first page. */
const serveOnly = (id: string) => serveData({ 'orders.json': { orders: files['orders.json'].orders.filter((o) => o.order_id === id) } })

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

describe('when something goes wrong', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('gives up on a request that hangs and offers Retry', async () => {
    vi.useFakeTimers()
    // Like fetch: no answer ever, and a rejection only when the request is aborted.
    vi.stubGlobal(
      'fetch',
      (_url: string, init?: RequestInit) => new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))),
    )
    window.location.hash = '#/'
    render(<App />)
    await act(() => vi.advanceTimersByTimeAsync(15_000))
    expect(screen.getByRole('alert')).toHaveTextContent('The demo data did not load.')
    vi.useRealTimers()
    serveData()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('targets')
  })

  it('shows the fallback, not a blank page, when a data file is malformed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    serveData({ 'config.json': {} })
    window.location.hash = '#/'
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('This page stopped working')
    expect(screen.getByText(EN_BANNER)).toBeVisible()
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

  it('takes the seller charge from the finance model', async () => {
    const model = structuredClone(modelFile)
    model.inputs.find((input) => input.id === 'seller_charge_tk')!.value = 150
    serveData({ 'model.json': model })
    await openApp('/')
    expect(screen.getByText('Seller checks and Tk 150 charge')).toBeVisible()
  })

  it('tells a step with no figure from a row that is not a step', async () => {
    const { user } = await openApp('/')
    await user.click(screen.getByRole('checkbox', { name: 'Show as table' }))
    const table = within(screen.getByRole('table', { name: /How the yearly loss falls/ }))
    expect(table.getByRole('row', { name: /Running costs/ })).toHaveTextContent('not worked out')
    expect(table.getByRole('row', { name: /Last year/ })).toHaveTextContent('not a step')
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

  // Prepayment costs nothing, so below its 60% floor it would still "gain": it is held back, not worthless.
  const dearPrepay = { prepay: { cost_tk: 20 } }
  it.each([
    ['SYN-109651', [], {}, 'No action allowed at this risk is worth its cost.'],
    ['SYN-108613', ['message'], {}, 'No action that is turned on and allowed at this risk is worth its cost.'],
    ['SYN-108613', ['message', 'prepay'], {}, 'No action that is turned on is worth its cost at this risk.'],
    ['SYN-109651', [], dearPrepay, 'No action is worth its cost at this risk.'],
  ])('does not call a held back action worthless: %s with %j off', async (id, off, params, reason) => {
    serveOnly(id)
    const modes = Object.fromEntries(off.map((action) => [action, 'off']))
    window.sessionStorage.setItem('cartly.policy', JSON.stringify({ modes, params, log: [] }))
    const { user } = await openApp('/orders')
    const drawer = await open(user, id)
    expect(within(drawer).getByTestId('decision')).toHaveTextContent('Ship')
    expect(within(drawer).getByText(reason)).toBeVisible()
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

  it('goes back to the first page when a filter changes', async () => {
    const { user } = await openApp('/orders')
    for (let press = 0; press < 4; press++) await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByText('101 to 125 of 400')).toBeVisible()
    await user.selectOptions(screen.getByLabelText('Area'), 'dhaka')
    expect(screen.getByText('1 to 25 of 185')).toBeVisible()
  })

  const saveLog = (entry: Record<string, string>) =>
    window.sessionStorage.setItem(
      'cartly.policy',
      JSON.stringify({ log: [{ orderId: 'SYN-108486', from: 'message', to: 'call', reason: 'Rehearsal', at: '2026-12-22T10:00:00.000Z', ...entry }] }),
    )

  it('clears the log, which Reset leaves alone', async () => {
    saveLog({})
    const { user } = await openApp('/orders')
    expect(log()).toHaveTextContent('Rehearsal')
    await user.click(within(log()).getByRole('button', { name: 'Clear log' }))
    expect(log()).toHaveTextContent('No overrides yet')
    expect(screen.getByRole('row', { name: /SYN-108486/ })).not.toHaveTextContent('Changed by staff')
    expect(window.sessionStorage.getItem('cartly.policy')).not.toContain('Rehearsal')
    expect(within(log()).queryByRole('button', { name: 'Clear log' })).not.toBeInTheDocument()
    expect(document.activeElement).toContainElement(log())
    expect(document.body).not.toHaveFocus()
  })

  it.each(['from', 'to'])('drops a saved override with an unknown action in "%s"', async (end) => {
    saveLog({ [end]: 'teleport' })
    await openApp('/orders')
    expect(log()).toHaveTextContent('No overrides yet')
    expect(window.sessionStorage.getItem('cartly.policy')).not.toContain('teleport')
  })

  it('says "suggested only" once for a watched action in Bangla', async () => {
    const { user } = await openApp('/orders')
    await user.click(toBangla())
    await user.click(screen.getByRole('button', { name: 'অর্ডার SYN-108486 খুলুন' }))
    expect(within(screen.getByRole('dialog')).getByTestId('decision')).toHaveTextContent(
      'শুধু পরামর্শ। কর্মী কিছু না করলে অর্ডারটি স্বাভাবিকভাবেই যাবে।',
    )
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
    within(screen.getByRole('table', { name: 'On the 400 sample orders, before staff changes' })).getByRole('row', { name: new RegExp(`^${name}`) })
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
    await user.type(floor, '100{Enter}')
    expect(counts('Prepayment')[0]).toBe('0')
    await user.click(screen.getByRole('button', { name: 'Reset to starting values' }))
    expect(counts('Prepayment')[0]).toBe('26')
  })

  const field = (action: string, role: 'spinbutton' | 'slider', name: string) =>
    within(screen.getByRole('group', { name: action })).getByRole(role, { name })

  it('takes a typed number on Enter or on leaving the field, kept within the range beside it', async () => {
    const { user } = await openApp('/policy')
    const cost = field('Call', 'spinbutton', 'Cost per order (Tk)')
    const slider = field('Call', 'slider', 'Cost per order (Tk)')
    await user.clear(cost)
    await user.type(cost, '50')
    // Nothing is taken half typed: the 5 on the way to 50 would flood the calls.
    expect(slider).toHaveValue('15')
    expect(counts('Call')).toEqual(['16', '0'])
    await user.keyboard('{Enter}')
    expect(cost).toHaveValue(40)
    expect(slider).toHaveValue('40')
    expect(Number(counts('Call')[0])).toBeLessThan(16)

    await user.clear(cost)
    await user.type(cost, '7')
    await user.tab()
    expect(slider).toHaveValue('7')

    await user.clear(cost)
    await user.tab()
    expect(cost).toHaveValue(7)
    expect(slider).toHaveValue('7')
    expect(within(screen.getByRole('group', { name: 'Call' })).getByText('0 to 40')).toBeVisible()
  })

  it('takes an arrow or spinner step at once', async () => {
    await openApp('/policy')
    // Chromium reports a step as an input event with no inputType, unlike typing.
    fireEvent.input(field('Call', 'spinbutton', 'Cost per order (Tk)'), { target: { value: '15.5' } })
    expect(field('Call', 'slider', 'Cost per order (Tk)')).toHaveValue('15.5')
  })

  it('stops crediting a number to the case once it is changed here', async () => {
    const { user } = await openApp('/policy')
    const call = within(screen.getByRole('group', { name: 'Call' }))
    expect(call.getByText('from the case')).toBeVisible()
    expect(call.queryByText('changed here')).not.toBeInTheDocument()
    const cost = field('Call', 'spinbutton', 'Cost per order (Tk)')
    await user.clear(cost)
    await user.type(cost, '40{Enter}')
    expect(call.getByText('changed here')).toBeVisible()
    expect(call.queryByText('from the case')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reset to starting values' }))
    expect(call.getByText('from the case')).toBeVisible()
    expect(call.queryByText('changed here')).not.toBeInTheDocument()
  })

  it('does not call a retyped starting percentage a change', async () => {
    const { user } = await openApp('/policy')
    const effect = field('Call', 'spinbutton', 'Failures it prevents (%)')
    await user.clear(effect)
    await user.type(effect, '22.2{Enter}')
    expect(within(screen.getByRole('group', { name: 'Call' })).queryByText('changed here')).not.toBeInTheDocument()
  })

  it('uses the percentage it shows', async () => {
    const { user } = await openApp('/policy')
    const effect = field('Call', 'spinbutton', 'Failures it prevents (%)')
    await user.clear(effect)
    await user.type(effect, '22.25{Enter}')
    const floor = screen.getByRole('spinbutton', { name: 'Only when risk is at least (%)' })
    await user.clear(floor)
    await user.type(floor, '60.44{Enter}')
    expect(effect).toHaveValue(22.3)
    expect(floor).toHaveValue(60.4)
    const { params } = JSON.parse(window.sessionStorage.getItem('cartly.policy')!)
    expect(params.call.effect).toBeCloseTo(0.223, 10)
    expect(params.prepay.min_risk).toBeCloseTo(0.604, 10)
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

  it('keeps an out-of-range cut within 0 to 100 and says it was changed here', async () => {
    const { user } = await openApp('/marketing')
    await user.clear(share())
    await user.type(share(), '150')
    expect(stat('Spend cut')).toHaveTextContent('25%')
    await user.tab()
    expect(share()).toHaveValue(100)
    expect(stat('Spend cut')).toHaveTextContent('100%')
    expect(screen.getByText('changed here')).toBeVisible()
    expect(screen.queryByText('our assumption')).not.toBeInTheDocument()
    expect(screen.getByText('0 to 100')).toBeVisible()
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
    await user.type(share(), '50{Enter}')
    expect(stat('First orders lost, at most').textContent).not.toBe(before)
    await user.clear(share())
    await user.type(share(), '0{Enter}')
    expect(within(stat('First orders lost, at most')).getByTestId('value')).toHaveTextContent(/^0$/)
  })
})
