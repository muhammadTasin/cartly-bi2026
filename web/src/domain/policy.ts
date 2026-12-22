// The same rules as engine/policy.py, tested against its 40 cases.
// value = risk x effect x value saved - cost. The highest value above 0 wins,
// a tie goes to the cheaper action, otherwise the order ships.
import { ACTION_IDS, type Action, type ActionId, type ActionRule, type Config, type ConfigFile, type Decision, type Mode, type Modes, type Scores } from './types'

export function toConfig(file: ConfigFile): Config {
  const actions = {} as Record<ActionId, ActionRule>
  const modes = {} as Modes
  for (const action of file.actions) {
    const id = action.id as ActionId
    actions[id] = {
      cost_tk: action.cost_tk.value,
      effect: action.effect.value,
      value_saved_tk: action.value_saved_tk.value,
      min_risk: action.min_risk.value,
      on_unreachable_share: action.risk.includes('p_unreachable'),
    }
    modes[id] = file.default_mode as Mode
  }
  return { modes, actions }
}

/** The formula only: choose() applies the modes and the minimum risk. */
export function actionValue(action: Action, order: Scores, config: Config): number {
  if (action === 'ship') return 0
  const rule = config.actions[action]
  const risk = rule.on_unreachable_share ? order.p_fail * order.p_unreachable : order.p_fail
  return risk * rule.effect * rule.value_saved_tk - rule.cost_tk
}

// Values are compared at this precision, so float noise never breaks a tie.
const rounded = (value: number) => Math.round(value * 1e6) / 1e6

export function choose(order: Scores, config: Config): Decision {
  for (const score of [order.p_fail, order.p_unreachable]) {
    if (!(score >= 0 && score <= 1)) throw new RangeError(`a score must be between 0 and 1, got ${score}`)
  }

  const values: Decision['values'] = { ship: 0 }
  let recommended: Action = 'ship'
  let best = 0
  let bestCost = 0
  // Prepaid orders always ship.
  for (const id of order.is_cod ? ACTION_IDS : []) {
    const rule = config.actions[id]
    if (config.modes[id] === 'off' || order.p_fail < rule.min_risk) continue
    const value = actionValue(id, order, config)
    values[id] = value
    const score = rounded(value)
    if (score > best || (score === best && score > 0 && rule.cost_tk < bestCost)) {
      recommended = id
      best = score
      bestCost = rule.cost_tk
    }
  }

  const executed = recommended !== 'ship' && config.modes[recommended] === 'auto' ? recommended : 'ship'
  return { recommended, executed, value_tk: values[recommended] ?? 0, values }
}
