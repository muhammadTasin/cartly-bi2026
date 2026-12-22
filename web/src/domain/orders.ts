// An order as the queue shows it: the policy's answer, or staff's override.
import { actionValue, choose } from './policy'
import type { Action, Config, Decision, Order } from './types'
import type { Override } from '@/state/PolicyState'

export interface OrderRow {
  order: Order
  decision: Decision
  override?: Override
  /** What the order gets: the override, otherwise the recommendation. */
  action: Action
  value: number
}

export function toRows(orders: readonly Order[], config: Config, log: readonly Override[]): OrderRow[] {
  const latest = new Map(log.map((entry) => [entry.orderId, entry]))
  return orders.map((order) => {
    const decision = choose(order, config)
    const override = latest.get(order.order_id)
    const action = override?.to ?? decision.recommended
    return { order, decision, override, action, value: override ? actionValue(action, order, config) : decision.value_tk }
  })
}
