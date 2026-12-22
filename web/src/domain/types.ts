// Shapes of the data files the demo reads (engine/out and finance/out).

export const ACTION_IDS = ['message', 'address', 'call', 'prepay'] as const
export type ActionId = (typeof ACTION_IDS)[number]
export type Action = ActionId | 'ship'

export const MODES = ['off', 'watch', 'auto'] as const
export type Mode = (typeof MODES)[number]
export type Modes = Record<ActionId, Mode>

export interface ActionRule {
  cost_tk: number
  effect: number
  value_saved_tk: number
  min_risk: number
  /** Acts only on the "customer unreachable" share of the risk. */
  on_unreachable_share: boolean
}

export interface Config {
  modes: Modes
  actions: Record<ActionId, ActionRule>
}

export type Kind = 'case' | 'assumption'
export interface Setting {
  value: number
  kind: Kind
}

export interface ConfigFile {
  default_mode: string
  actions: { id: string; risk: string; cost_tk: Setting; effect: Setting; value_saved_tk: Setting; min_risk: Setting }[]
}

/** What the policy needs to know about one order. */
export interface Scores {
  p_fail: number
  p_unreachable: number
  is_cod: boolean
}

export interface Decision {
  recommended: Action
  /** "ship" unless the recommended action is in auto mode. */
  executed: Action
  value_tk: number
  values: Partial<Record<Action, number>>
}

export type Region = 'dhaka' | 'chattogram' | 'other'

export interface Order extends Scores {
  order_id: string
  region: Region
  amount_tk: number
  category: string
  past_orders: number
  past_refusals: number
  reasons: { code: string; bn: string; en: string }[]
}

export interface Campaign {
  campaign_id: string
  channel: string
  spend_tk: number
  orders: number
  delivered: number
  predicted_returning_customers: number
}

export type Lever = 'engine' | 'pricing' | 'seller' | 'cost'

export interface BridgeStep {
  id: string
  label: string
  value: number
  kind: string
  lever?: string
  loss_without?: number | null
}

export interface CaseResult {
  id: string
  label: string
  loss: number
  delivered: number
  meets_loss: boolean
  meets_volume: boolean
}

export interface Model {
  targets: { loss: number; delivered: number; budget: number }
  inputs: { id: string; value: number | boolean }[]
  cases: CaseResult[]
  bridge: BridgeStep[]
  budget: { ask: number }
}

/** A figure from the finance model's inputs, so it is never typed twice. */
export function modelInput(model: Model, id: string): number {
  const found = model.inputs.find((input) => input.id === id)
  if (typeof found?.value !== 'number') throw new Error(`the finance model has no number called ${id}`)
  return found.value
}
