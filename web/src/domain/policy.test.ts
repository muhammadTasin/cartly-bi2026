import configFile from '../../../engine/out/config.json'
import policyCases from '../../../engine/out/policy_cases.json'

import { choose, toConfig } from './policy'
import type { ConfigFile, Modes } from './types'

const base = toConfig(configFile as ConfigFile)
const allModes = (mode: Modes['call']): Modes => ({ message: mode, address: mode, call: mode, prepay: mode })

describe('choose: the same rules as engine/policy.py', () => {
  it('has all 40 cases from the engine', () => {
    expect(policyCases.cases).toHaveLength(40)
  })

  it.each(policyCases.cases.map((c) => [c.id, c] as const))('%s', (_id, { input, expected }) => {
    const decision = choose(input, { ...base, modes: input.modes as Modes })
    expect(decision.recommended).toBe(expected.recommended)
    expect(decision.executed).toBe(expected.executed)
    expect(Math.abs(decision.value_tk - expected.value_tk)).toBeLessThanOrEqual(0.01)
    expect(Object.keys(decision.values).sort()).toEqual(Object.keys(expected.values).sort())
    for (const [action, value] of Object.entries(expected.values)) {
      expect(Math.abs(decision.values[action as 'ship']! - value)).toBeLessThanOrEqual(0.01)
    }
  })

  it('ships when every action is off', () => {
    const decision = choose({ p_fail: 0.9, p_unreachable: 0.5, is_cod: true }, { ...base, modes: allModes('off') })
    expect(decision).toEqual({ recommended: 'ship', executed: 'ship', value_tk: 0, values: { ship: 0 } })
  })

  it('gives a tie to the cheaper action', () => {
    const rule = { effect: 0.1, value_saved_tk: 100, min_risk: 0, on_unreachable_share: false }
    const tied = {
      modes: allModes('auto'),
      actions: {
        ...base.actions,
        message: { ...rule, cost_tk: 2 },
        address: { ...rule, cost_tk: 1, effect: 0.08 },
        call: { ...rule, cost_tk: 100 },
        prepay: { ...rule, cost_tk: 100 },
      },
    }
    // Both are worth Tk 3 at 50% risk: 0.5 x 0.1 x 100 - 2 and 0.5 x 0.08 x 100 - 1.
    expect(choose({ p_fail: 0.5, p_unreachable: 0, is_cod: true }, tied).recommended).toBe('address')
  })

  it('refuses a score outside 0 to 1', () => {
    expect(() => choose({ p_fail: 1.2, p_unreachable: 0, is_cod: true }, base)).toThrow(/between 0 and 1/)
  })

  it('starts every action in the default mode', () => {
    expect(base.modes).toEqual(allModes('watch'))
  })
})
