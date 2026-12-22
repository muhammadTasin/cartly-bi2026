// What a smaller campaign budget would drop: the campaigns that bring the
// fewest returning customers for each taka go first.
import type { Campaign } from './types'

export type CampaignPlan = Campaign & {
  /** Predicted returning customers for each taka spent. */
  perTk: number
  /** Share of this campaign that is cut, 0 to 1. */
  cut: number
}

export function planCut(campaigns: readonly Campaign[], share: number) {
  const rows: CampaignPlan[] = campaigns
    .map((campaign) => ({ ...campaign, perTk: campaign.predicted_returning_customers / campaign.spend_tk, cut: 0 }))
    .sort((a, b) => b.perTk - a.perTk)

  const sum = (of: (row: CampaignPlan) => number) => rows.reduce((total, row) => total + of(row), 0)
  const spend = sum((row) => row.spend_tk)

  // From the worst upwards until the share of spend is reached.
  let left = share * spend
  for (const row of [...rows].reverse()) {
    if (left < 0.5) break
    const taken = Math.min(row.spend_tk, left)
    row.cut = taken / row.spend_tk
    left -= taken
  }

  return {
    rows,
    spend,
    orders: sum((row) => row.orders),
    returning: sum((row) => row.predicted_returning_customers),
    spendCut: sum((row) => row.spend_tk * row.cut),
    ordersLost: sum((row) => row.orders * row.cut),
    returningLost: sum((row) => row.predicted_returning_customers * row.cut),
  }
}
