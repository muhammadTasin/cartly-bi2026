// Topic 1: cash orders fail at almost exactly the share at which an order stops paying.
const { tk, count, input, pick, claim } = require('../lib.cjs')
const { breakEvenDots } = require('../charts.cjs')

module.exports = (m) => {
  const { facts } = m
  const cod = pick(facts.groups, 'cod')
  claim(Math.abs(cod.failure - facts.break_even_failure) < 0.002 && cod.result_tk <= 0, 'sits exactly on the line')

  const delivered = input(m, 'delivered_tk')
  return {
    topic: 1,
    className: 's2',
    headline: 'Cash on delivery sits exactly on the line where orders stop paying',
    source: 'Case sections 2 and 3. Result per order is our calculation.',
    body: `
<div class="s2-chart">
  ${breakEvenDots(facts.groups, facts.break_even_failure)}
  <p class="note">Region and customer type divide the same orders in two ways, so we never combine them.</p>
</div>
<div class="s2-side">
  <p>A delivery earns ${tk(delivered)} and a failure costs ${tk(input(m, 'failed_cost_tk'))}, so orders pay only while fewer than
    <b class="nw">${count(delivered)} in ${count(facts.rescued_tk)}</b> fail.</p>
  <p>Turning a failure into a delivery is worth <b>${tk(facts.rescued_tk)}</b>. Stopping a doomed parcel is worth <b>${tk(facts.stopped_tk)}</b>.</p>
  <p class="punch">Together, <b>${count(facts.cod_orders)}</b> cash orders earn nothing.</p>
</div>`,
  }
}
