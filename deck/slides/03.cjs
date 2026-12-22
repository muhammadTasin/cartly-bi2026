// Topic 1: each order is deeply under water, and failures alone would not close the gap.
const { crore, count, pct, pick, claim } = require('../lib.cjs')
const { orderBars, shareBar } = require('../charts.cjs')

module.exports = (m) => {
  const { facts, targets } = m
  claim(facts.rescues_needed_share > 0.5, 'Fixing failures alone cannot reach the target')
  const levers = ['ads', 'fee'].map((id) => pick(m.bridge, id))
  claim(levers.every((s) => s.loss_without > targets.loss), 'so ads and cash orders must pay their way too')

  const needed = Math.round(facts.rescues_needed / 1000) * 1000
  const millions = `${targets.delivered / 1e6} million`
  return {
    topic: 1,
    className: 's3',
    headline: 'Fixing failures alone cannot reach the target, so ads and cash orders must pay their way too',
    source: 'Case sections 3 and 5; our calculation.',
    body: `
<h3>Each order placed, last year</h3>
<div class="s3-orders">
  ${orderBars([
    { name: 'Earns from operations', value: facts.contribution_per_order_tk, kind: 'earns' },
    { name: 'Marketing', value: facts.marketing_per_order_tk, kind: 'costs' },
    { name: 'Salaries and overheads', value: facts.fixed_per_order_tk, kind: 'costs' },
  ])}
  <p class="aside">Cartly cannot yet tell which marketing brings customers who return.</p>
</div>
<div class="s3-failed">
  <h3>The ${count(facts.failed)} orders that failed last year</h3>
  ${shareBar(facts.rescues_needed_share)}
  <p class="needed"><b>${count(needed)}</b><span>of them, ${pct(facts.rescues_needed_share)}, must become deliveries to close the
    ${crore(facts.gap)} gap, before any running cost.</span></p>
</div>
<p class="s3-block">Blocking risky customers also loses good ones, and today's deliveries are only ${count(facts.volume_headroom_today)} above the board's ${millions} floor.</p>`,
  }
}
