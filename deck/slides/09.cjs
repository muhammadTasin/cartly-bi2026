// Topic 6: the nine cases, what breaks the plan, and how the three assumptions are tested first.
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

module.exports = (m) => {
  const { facts, breaks, checks, targets, headroom } = m
  const base = pick(m.cases, 'base')
  claim(base.meets_loss && base.meets_volume && headroom.loss < 1 && headroom.delivered < 0.01 * targets.delivered, 'Every target is met by a thin margin')
  claim(m.cases.filter((c) => c.id !== 'base').every((c) => !(c.meets_loss && c.meets_volume)), 'Every stress case misses at least one target')
  claim(['effect_shortfall', 'fee_leave', 'first_time_lost'].every((k) => breaks[k].volume < breaks[k].loss), 'Deliveries break first')
  // September's trial at face value: called orders failed 14% against 18%.
  claim(Math.abs(checks.dispatch_share_of_failures - 4 / 18) < 0.01, "our effects match what September's calls suggest")

  const names = { ...CASE_NAMES, reorder_average: `Lost buyers reorder ${num(facts.repeats_per_customer)}×` }
  const mark = (met) => `<b class="${met ? 'good' : 'bad'}">${met ? 'met' : 'missed'}</b>`
  const cases = m.cases.map((c) => ({
    cells: [names[c.id] ?? c.label, `${num(c.loss)} ${mark(c.meets_loss)}`, `${count(c.delivered)} ${mark(c.meets_volume)}`],
    className: c.id === 'base' ? 'key' : '',
  }))

  const breaking = (value, what) => `<div><p class="big">${value}</p><p>${what}</p></div>`
  const assumption = (n, text) => `<span class="n">${n}</span>${text}`
  const share = (id) => pct(input(m, id))

  return {
    topic: 6,
    className: 's9',
    headline: 'Every target is met by a thin margin, so we test before we spend',
    source: `${TAG} = our assumption. The ${num(checks.dispatch_points * 100, 1)} rests on the case figure that ${pct(pick(facts.groups, 'cod').failure)} of cash orders fail (section 2).`,
    body: `
<div class="s9-main">
  <div class="s9-cases">
    <div data-assumed>
      ${table(cases, { head: [`Nine cases${TAG}`, `Loss, at most<br>Tk ${targets.loss} crore`, `Deliveries, at<br>least ${targets.delivered / 1e6} million`], align: ['l', 'r', 'r'] })}
    </div>
    <p class="breaks-title"><b>What breaks the plan.</b> Every stress case misses a target. Deliveries break first, at:</p>
    <div class="breaks">
      ${breaking(pct(breaks.effect_shortfall.volume, 1), 'weaker actions than planned')}
      ${breaking(pct(breaks.fee_leave.volume, 1), 'of cash orders leaving')}
      ${breaking(pct(breaks.first_time_lost.volume, 1), 'of first-time orders lost')}
    </div>
    <p class="s9-ambitious"><b>Our effects are ambitious.</b> They match what September's calls suggest at face value, and we
      plan to call only ${pct(m.calls.share_of_cod_called)} of cash orders. That is why the trial comes first.</p>
  </div>
  <div class="s9-tests">
    <div class="gate">
      <h3>Before anything else, months 0-2</h3>
      <p>The riskiest 20% of past cash orders must hold at least 40% of failures, tested on the
        latest months, Eid included, with phone-only customers checked separately. If not, send the standard messages to everyone and build no further.</p>
    </div>
    ${table([
      [assumption(1, `<b>Actions before dispatch prevent ${A(pct(checks.dispatch_share_of_failures))} of failures</b>, about ${num(checks.dispatch_points * 100, 1)} fewer per 100 cash orders.`),
        'Randomised trial: 40,000 cash orders, all regions, five groups of 8,000, one with no action.',
        `Under ${num(checks.points_needed * 100, 0)} fewer per 100: no further ad cut; we tell the board which target moves. Drop any action worth less than it costs.`],
      [assumption(2, `<b>The fee (pricing, not AI) drives off no more than ${A(share('fee_leave'))} of cash orders.</b>`),
        `Randomised, one month outside Eid: half of shoppers, by phone number, see it. About ${A('82,000')} orders a side, read to about half a point.`,
        `Above ${pct(breaks.fee_leave.volume, 1)} the volume target goes and the board chooses. Above ${pct(breaks.fee_leave.loss, 1)} both go and the fee is dropped.`],
      [assumption(3, `<b>The ad cut loses no more than ${A(share('first_time_lost'))} of first-time orders</b>, mostly people who would not return (${A(num(input(m, 'repeats_per_lost'), 3))} repeats each, against ${num(facts.repeats_per_customer)}).`),
        'Ads held back in matched districts. First read at six weeks, held to month 9.',
        `Restore spending if the cut loses more than ${pct(breaks.first_time_lost.volume, 1)}, or if those lost reordered more than ${num(breaks.repeats_per_lost.volume)} times a year.`],
    ], { head: ['Our three assumptions', "Test on Cartly's data", 'Stop rule'] })}
  </div>
</div>`,
  }
}
