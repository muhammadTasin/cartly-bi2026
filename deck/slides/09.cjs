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

// Test design, not model results: the trial's groups, and the share of shoppers we expect to finish checkout.
const TRIAL = { none: 20000, engine: 20000, fixed: 10000, fixedActions: 3 }
const CHECKOUT_SHARE = 0.8

// Outside evidence, not our figures. GoKwik sells a returns tool and publishes its own case studies, with no
// control groups; ProfitBox360 (September 2026) reports on its own clients' cash fees.
const GOKWIK = { low: '12.6%', high: '56%' }
const CONSULTANCY_DROP = 0.051

module.exports = (m) => {
  const { facts, breaks, checks, targets, headroom } = m
  const base = pick(m.cases, 'base')
  claim(base.meets_loss && base.meets_volume && headroom.loss < 1 && headroom.delivered < 0.01 * targets.delivered, 'Both targets are met only narrowly')
  claim(m.cases.filter((c) => c.id !== 'base').every((c) => !(c.meets_loss && c.meets_volume)), 'Every stress case misses at least one target')
  claim(['effect_shortfall', 'fee_leave', 'first_time_lost'].every((k) => breaks[k].volume < breaks[k].loss), 'Deliveries break first')
  claim(Math.abs(checks.points_needed - checks.dispatch_points * (1 - breaks.effect_shortfall.volume)) < 0.0005, 'each stop rule sits where a target breaks')
  // One month of cash orders split in two. If p finish checkout, the 95% interval on the share of orders
  // lost is 1.96 x sqrt(2 x (1 - p) / completed orders a side).
  const side = input(m, 'cod_orders') / 12 / 2
  const halfWidth = 1.96 * Math.sqrt((2 * (1 - CHECKOUT_SHARE)) / side)
  claim(halfWidth > breaks.fee_leave.volume - input(m, 'fee_leave'), 'the fee test cannot tell the assumed share from the breaking one')

  claim(estimate.high < checks.points_needed * 100, 'our own estimate is below what the plan needs')
  claim(breaks.fee_leave.volume < CONSULTANCY_DROP, 'our limit is tighter than the consultancy figure')

  // Engine against no action, 95%: today's failure rate against the rate if our assumption holds.
  const failing = [input(m, 'cod_failure'), Math.round((input(m, 'cod_failure') - checks.dispatch_points) * 100) / 100]
  const [p0, p1] = failing
  const reads = 1.96 * Math.sqrt((p0 * (1 - p0)) / TRIAL.none + (p1 * (1 - p1)) / TRIAL.engine)
  claim(Math.abs(reads - 0.008) < 0.0005, 'it reads to about 0.8 points either way')
  const trialOrders = TRIAL.none + TRIAL.engine + TRIAL.fixedActions * TRIAL.fixed

  const names = { ...CASE_NAMES, reorder_average: `Lost buyers reorder ${num(facts.repeats_per_customer)} a year` }
  const mark = (met) => `<b class="${met ? 'good' : 'bad'}">${met ? 'met' : 'missed'}</b>`
  const cases = m.cases.map((c) => ({
    cells: [names[c.id] ?? c.label, `${num(c.loss)} ${mark(c.meets_loss)}`, `${count(c.delivered)} ${mark(c.meets_volume)}`],
    className: c.id === 'base' ? 'key' : '',
  }))

  const share = (id, dp) => pct(input(m, id), dp)
  // Each assumption across the full width, then how it is tested and when we stop.
  const assumption = (n, text, test, stop) => `<tr class="what"><td colspan="2"><span class="n">${n}</span><b>${text}</b></td></tr>
    <tr><td>${test}</td><td>${stop}</td></tr>`
  const needed = pct(checks.dispatch_share_of_failures)

  return {
    topic: 6,
    className: 's9',
    headline: 'Both targets are met only narrowly, so we test before we spend',
    source: `${TAG} = our assumption. The ${num(checks.dispatch_points * 100, 1)} uses the case's ${pct(input(m, 'cod_failure'))} cash failure rate. GoKwik case studies; ProfitBox360, September 2026.`,
    body: `
<div class="s9-main">
  <div class="s9-cases">
    <div data-assumed>
      ${table(cases, { head: [`Nine cases${TAG}`, `Loss, at most<br>Tk ${targets.loss} crore`, `Deliveries, at<br>least ${targets.delivered / 1e6} million`], align: ['l', 'r', 'r'] })}
    </div>
    <div class="gate">
      <h3>Before anything else, months 0-2</h3>
      <p>The riskiest 20% of past cash orders must hold at least 40% of failures. If not, send only the standard messages and build no further.</p>
    </div>
  </div>
  <div class="s9-tests">
    <div class="hard">
      <h3>How hard is this?</h3>
      <p>We need <b>${A(needed)} fewer cash failures</b>, about ${num(checks.dispatch_points * 100, 1)} per 100 orders.</p>
      <p data-outside>Published results from one Indian tool seller, GoKwik, run from ${GOKWIK.low} to about ${GOKWIK.high}, with no control groups.
        Its shops could also refuse cash to risky buyers; we will not.</p>
      <p>If the riskiest 20% hold just ${pct(estimate.top_fifth_share)} of failures, our own rough estimate is only ${A(`${num(estimate.low, 1)} to ${num(estimate.high, 1)}`)}.
        <b>This is a stretch, and we say so.</b></p>
    </div>
    <table class="tbl s9-plan">
      <thead><tr><th>Three assumptions to test</th><th>Stop rule</th></tr></thead>
      <tbody>
        ${assumption(1,
          `Actions before dispatch prevent ${A(needed)} of failures.`,
          `${count(trialOrders)} cash orders, all regions, at random: ${count(TRIAL.none)} no action, ${count(TRIAL.engine)} engine's choice, ${count(TRIAL.fixed)} each of three fixed actions.
            Engine vs no action: ${A(`±${num(reads * 100, 1)}`)} points (95%, ${pct(p0)} vs ${pct(p1)} failing).`,
          `Under ${num(checks.points_needed * 100, 0)} fewer per 100 with the engine: no more money or ad cuts until the board decides which target moves.`)}
        ${assumption(2,
          `The fee (pricing, not AI) drives off at most ${A(share('fee_leave'))} of cash orders.`,
          `A random half of shoppers see it for a month outside the festival peaks. Our ${pct(breaks.fee_leave.volume, 1)} limit is tighter than one consultancy's
            <span data-outside>${pct(CONSULTANCY_DROP, 1)}</span> for a larger fee. It cannot tell ${A(share('fee_leave', 1))} from ${pct(breaks.fee_leave.volume, 1)}.`,
          `Above ${pct(breaks.fee_leave.volume, 1)} deliveries miss and the board chooses. Above ${pct(breaks.fee_leave.loss, 1)} both targets miss: drop the fee.`)}
        ${assumption(3,
          `The ad cut loses at most ${A(share('first_time_lost'))} of first-time orders.`,
          `Ads held back in matched districts, read at six weeks, held to month 9. We assume ${A(num(input(m, 'repeats_per_lost'), 3))} repeats each.`,
          `Restore spending if the cut loses over ${pct(breaks.first_time_lost.volume, 1)}, or those lost reordered over ${num(breaks.repeats_per_lost.volume)} times a year.`)}
      </tbody>
    </table>
  </div>
</div>`,
  }
}
