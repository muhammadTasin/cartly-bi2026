import marketingFile from '../../../engine/out/marketing.json'

import { planCut } from './marketing'
import type { Campaign } from './types'

const campaign = (id: string, orders: number, returning: number): Campaign => ({
  campaign_id: id,
  channel: 'google',
  spend_tk: 100,
  orders,
  delivered: orders,
  predicted_returning_customers: returning,
})
const three = [campaign('c', 30, 1), campaign('a', 10, 10), campaign('b', 20, 5)]

describe('planCut', () => {
  it('ranks by returning customers for each taka, best first', () => {
    expect(planCut(three, 0).rows.map((row) => row.campaign_id)).toEqual(['a', 'b', 'c'])
  })

  it('cuts the worst campaigns first, the last one in part', () => {
    const plan = planCut(three, 0.5)
    expect(plan.rows.map((row) => row.cut)).toEqual([0, 0.5, 1])
    expect(plan.spendCut).toBeCloseTo(150)
    expect(plan.ordersLost).toBeCloseTo(40)
    expect(plan.returningLost).toBeCloseTo(3.5)
  })

  it('cuts nothing at 0 and everything at 1', () => {
    expect(planCut(three, 0)).toMatchObject({ spendCut: 0, ordersLost: 0, returningLost: 0 })
    expect(planCut(three, 1)).toMatchObject({ spendCut: 300, ordersLost: 60, returningLost: 16 })
  })

  it('loses a smaller share of returning customers than of spend on the sample', () => {
    const plan = planCut(marketingFile.campaigns, 0.25)
    expect(plan.spendCut / plan.spend).toBeCloseTo(0.25)
    expect(plan.returningLost / plan.returning).toBeLessThan(0.25)
  })
})
