// Topic 6: the nine cases, what breaks the plan, and how the three assumptions are tested first.
const estimate = require('../../engine/out/estimate.json')
const { NB, A, TAG, num, count, pct, table, pick, input, claim } = require('../lib.cjs')

// The deck's shorter name for each case in model.json.
const CASE_NAMES = {
  base: 'Base plan',
  effects_75: 'Effects 25% weaker',
  effects_50: 'Effects half',
  fee_loses_4: 'Fee drives off 4%',
  cut_loses_10: 'Ad cut loses 10%',
  no_seller_charge: 'No seller charge',
  no_fee: 'No cash fee',
  no_ad_cut: 'No ad cut',
}

// Test design, not model results: the trial's size, and the share of shoppers we expect to finish checkout.
const ARMS = 5
const PER_ARM = 8000
const CHECKOUT_SHARE = 0.8

module.exports = (m) => {
  const { facts, breaks, checks, targets, headroom } = m
  const base = pick(m.cases, 'base')
  claim(base.meets_loss && base.meets_volume && headroom.loss < 1 && headroom.delivered < 0.01 * targets.delivered, 'Loss and deliveries are met by a thin margin')
  claim(m.cases.filter((c) => c.id !== 'base').every((c) => !(c.meets_loss && c.meets_volume)), 'Every stress case misses at least one target')
  claim(['effect_shortfall', 'fee_leave', 'first_time_lost'].every((k) => breaks[k].volume < breaks[k].loss), 'Deliveries break first')
  // September's trial at face value: called orders failed 14% against 18%.
  claim(Math.abs(checks.dispatch_share_of_failures - 4 / 18) < 0.01, "our effects match what September's calls suggest")
  claim(Math.abs(checks.points_needed - checks.dispatch_points * (1 - breaks.effect_shortfall.volume)) < 0.0005, 'each stop rule sits where a target breaks')
  claim(Math.abs(input(m, 'repeats_per_lost') / facts.repeats_per_customer - 0.25) < 0.005, 'a quarter of the average')
  // One month of cash orders split in two. If p finish checkout, the 95% interval on the share of orders
  // lost is 1.96 x sqrt(2 x (1 - p) / completed orders a side).
  const side = input(m, 'cod_orders') / 12 / 2
  const halfWidth = 1.96 * Math.sqrt((2 * (1 - CHECKOUT_SHARE)) / side)
  claim(halfWidth > 0.003 && halfWidth <= 0.005, 'it reads to about half a point')
  claim(halfWidth > breaks.fee_leave.volume - input(m, 'fee_leave'), 'not enough to tell the assumed share from the breaking one')

  claim(estimate.high < checks.points_needed * 100, 'our own estimate is below what the plan needs')

  const names = { ...CASE_NAMES, reorder_average: `Lost buyers reorder ${num(facts.repeats_per_customer)} a year` }
  const mark = (met) => `<b class="${met ? 'good' : 'bad'}">${met ? 'met' : 'missed'}</b>`
  const cases = m.cases.map((c) => ({
    cells: [names[c.id] ?? c.label, `${num(c.loss)} ${mark(c.meets_loss)}`, `${count(c.delivered)} ${mark(c.meets_volume)}`],
    className: c.id === 'base' ? 'key' : '',
  }))

  const share = (id, dp) => pct(input(m, id), dp)
  // Each assumption across the full width, then how it is tested and when we stop.
  const assumption = (n, text, test, stop) => `<tr class="what"><td colspan="2"><span class="n">${n}</span>${text}</td></tr>
    <tr><td>${test}</td><td>${stop}</td></tr>`

  return {
    topic: 6,
    className: 's9',
    headline: 'Loss and deliveries are met by a thin margin, so we test before we spend',
    source: `${TAG} = our assumption. The ${num(checks.dispatch_points * 100, 1)} rests on the case figure that ${pct(pick(facts.groups, 'cod').failure)} of cash orders fail (section 2).`,
    body: `
<div class="s9-main">
  <div class="s9-cases">
    <div data-assumed>
      ${table(cases, { head: [`Nine cases${TAG}`, `Loss, at most<br>Tk ${targets.loss} crore`, `Deliveries, at<br>least ${targets.delivered / 1e6} million`], align: ['l', 'r', 'r'] })}
    </div>
    <div class="gate">
      <h3>Before anything else, months 0-2</h3>
      <p>The riskiest 20% of past cash orders must hold at least 40% of failures, tested on the
        latest months, Eid included, with phone-only customers checked separately. If not, send the standard messages to everyone and build no further.</p>
    </div>
  </div>
  <div class="s9-tests">
    <table class="tbl s9-plan">
      <thead><tr><th>Three assumptions, tested on Cartly's data</th><th>Stop rule</th></tr></thead>
      <tbody>
        ${assumption(1,
          `<b>Actions before dispatch prevent ${A(pct(checks.dispatch_share_of_failures))} of failures</b>, about ${num(checks.dispatch_points * 100, 1)} fewer per 100 cash orders.
            That is ambitious: it matches what September's calls suggest at face value, and we plan to call only ${pct(m.calls.share_of_cod_called)} of cash orders.
            If the riskiest 20% hold just ${pct(estimate.top_fifth_share)} of failures, our own rough estimate is only ${A(`${num(estimate.low, 1)} to ${num(estimate.high, 1)}`)}.`,
          `${count(ARMS * PER_ARM)} cash orders, all regions, five random groups of ${count(PER_ARM)}: no action, three fixed actions, and the engine's choice, which must pass.`,
          `Under ${num(checks.points_needed * 100, 0)} fewer per 100: no more money or ad cuts until the board decides which target moves. Drop any action worth less than it costs.`)}
        ${assumption(2,
          `<b>The fee (pricing, not AI) drives off no more than ${A(share('fee_leave'))} of cash orders.</b>`,
          `For one month, a random half of shoppers, by phone number, see it, so both halves share a season. If ${A(pct(CHECKOUT_SHARE))} finish checkout, it reads to about half a point: enough to rule out a large loss, not to tell ${A(share('fee_leave', 1))} from ${pct(breaks.fee_leave.volume, 1)}.`,
          `Above ${pct(breaks.fee_leave.volume, 1)} deliveries miss and the board chooses. Above ${pct(breaks.fee_leave.loss, 1)} both targets miss and the fee is dropped.`)}
        ${assumption(3,
          `<b>The ad cut loses no more than ${A(share('first_time_lost'))} of first-time orders</b>, mostly people who would not return (${A(num(input(m, 'repeats_per_lost'), 3))} repeats a year, a quarter of the average).`,
          'Ads held back in matched districts. First read at six weeks, held to month 9.',
          `Restore spending if the cut loses more than ${pct(breaks.first_time_lost.volume, 1)}, or if those lost reordered more than ${num(breaks.repeats_per_lost.volume)} times a year.`)}
      </tbody>
    </table>
  </div>
</div>`,
  }
}
