// Topic 7: money released gate by gate, and the six risks the board should watch.
const { NB, A, TAG, num, count, pct, table, pick, input, claim } = require('../lib.cjs')

// What happens in each gate, and what must be true to go on. Dates and owners are our assumptions.
const gates = (needed, feeLimit) => ({
  g0: ['Clean the data; test the engine on past orders. Watch only.', 'privacy review signed, engine ranks risk.'],
  g1: ['After Eid-ul-Fitr (about 10 March): randomised action trial and fee test; ads held back in test districts.',
    `at least ${needed} fewer failures per 100; the fee loses at most ${feeLimit} of cash orders.`],
  g2: ['After Eid-ul-Adha (about 17 May): Dhaka and Chattogram on auto, fee live.', 'live results match the trial.'],
  g3: ['All districts; the ad cut widens only where the six-week test passes.', 'the ad test holds.'],
  g4: ['Seller checks; full run.', "loss and deliveries, annualised, against the board's targets."],
})

module.exports = (m) => {
  const { breaks, headroom, facts } = m
  const noSeller = pick(m.cases, 'no_seller_charge')
  claim(!noSeller.meets_loss, 'without the seller charge the loss target is missed')
  claim(breaks.good_orders_lost.volume === headroom.delivered, 'good orders put off by checks use up the spare deliveries')

  const text = gates(num(m.checks.points_needed * 100, 0), pct(breaks.fee_leave.volume, 1))
  const columns = m.budget.gates.map((g, i) => {
    const [what, test] = text[g.id]
    const last = i === m.budget.gates.length - 1
    return `<li>
      <p class="when"><span>Months ${g.months}</span><b>${num(g.total)}</b></p>
      <p class="what">${what}</p>
      <p class="test"><b>${last ? 'Report' : 'Go on if'}</b> ${test}</p>
    </li>`
  })

  return {
    topic: 7,
    className: 's10',
    headline: 'Money is released at five gates, and a failed test stops the next one',
    source: `Gate amounts, dates and owners are our assumptions. Eid dates depend on the moon. ${TAG} = our assumption.`,
    body: `
<div class="s10-gates" data-assumed>
  <h3>Released at each gate, Tk crore, from January 2027${TAG}</h3>
  <ol>${columns.join('')}</ol>
</div>
${table([
    [`<b>No margin.</b> Only ${count(headroom.delivered)} deliveries to spare: actions ${pct(breaks.effect_shortfall.volume)} weaker, or ${count(breaks.good_orders_lost.volume)} good orders put off by our checks, use it up.`,
      'Forecast at every gate. One tap to confirm, always a way out, checked against the no-action group.', 'Chief executive'],
    [`<b>The ad cut loses returners.</b> The plan allows ${A(num(input(m, 'repeats_per_lost'), 3))} repeats each and breaks at ${num(breaks.repeats_per_lost.volume)}; the average is ${num(facts.repeats_per_customer)}.`,
      'Cut only where the district test passes.', 'Head of marketing'],
    [`<b>The fee (pricing, not AI) backfires.</b> Buyers go to rivals, or it hits those who cannot prepay. If over ${pct(breaks.switch_to_prepaid.loss, 1)} of fee payers switch to prepaid but still fail as often, we miss the loss target.`,
      'Test first, show before checkout, review monthly by district and customer type, track switching. '
        + `If it drives off over ${pct(breaks.fee_leave.volume, 1)} of cash orders, the board chooses; over ${pct(breaks.fee_leave.loss, 1)}, drop it.`, 'Head of operations'],
    ['<b>Unfair treatment or misuse of data.</b>',
      'Monthly district review; reasons and overrides logged; only needed data; Bangladesh data protection review before month 2.', 'Legal'],
    ['<b>We cannot hire in time.</b>', 'Scorecard runs without new hires; recruit from month 0.', 'Head of technology'],
    [`<b>Sellers resist the ${A(`Tk${NB}${input(m, 'seller_charge_tk')}`)} charge.</b> Without it the loss is ${A(`Tk${NB}${num(noSeller.loss)}${NB}crore`)}.`,
      'Proven faults, photo evidence, warning first, appeal.', 'Head of seller relations'],
  ], { head: ['Six risks', 'What we do', 'Owner'], className: 's10-risks' })}`,
  }
}
