// Topic 7: money released gate by gate, and the six risks the board should watch.
const { NB, A, TAG, num, count, pct, table, pick, input, claim } = require('../lib.cjs')

// What happens in each gate, and what must be true to go on. Dates and owners are our assumptions.
const gates = (needed, feeLimit) => ({
  g0: ['Clean the data; test the engine on past orders. Watch only.', 'privacy review signed, engine ranks risk.'],
  g1: ['After Eid-ul-Fitr (about 10 March): random action and fee trials; ads held back in test districts. Trials pause for Pohela Boishakh.',
    `at least ${needed} fewer failures per 100; the fee loses at most ${feeLimit} of cash orders.`],
  g2: ['After Eid-ul-Adha (about 17 May): Dhaka and Chattogram on auto, fee live.', 'live results match the trial.'],
  g3: ['All districts; the ad cut widens only where the six-week test passes.', 'the ad test holds.'],
  g4: ['Seller checks; full run.', "loss and deliveries, annualised, against the board's targets."],
})

module.exports = (m) => {
  const { breaks, headroom } = m
  const noSeller = pick(m.cases, 'no_seller_charge')
  claim(!noSeller.meets_loss, 'without the seller charge the loss target is missed')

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
    source: `Gate amounts, dates, owners and roles are our assumptions. Eid dates depend on the moon. Trials pause for the two weeks around 14 April. ${TAG} = our assumption.`,
    body: `
<div class="s10-gates" data-assumed>
  <h3>Released at each gate, Tk crore, from January 2027${TAG}</h3>
  <ol>${columns.join('')}</ol>
</div>
<p class="s10-owner"><b>The chief operating officer owns every gate</b>, Finance checks every saving before money is released, Technology runs the system.</p>
${table([
    [`<b>No margin.</b> ${count(headroom.delivered)} deliveries to spare: actions ${pct(breaks.effect_shortfall.volume)} weaker use them up.`,
      'Forecast at every gate; always a way out.', 'Chief operating officer'],
    [`<b>The ad cut loses returners.</b> We allow ${A(num(input(m, 'repeats_per_lost'), 3))} repeats; it breaks at ${num(breaks.repeats_per_lost.volume)}.`,
      'Cut only where the district test passes.', 'Head of marketing'],
    [`<b>The fee (pricing, not AI) backfires.</b> If over ${pct(breaks.switch_to_prepaid.loss, 1)} of fee payers switch to prepaid but fail as often, we miss the loss target.`,
      `Test first; check by district. If it drives off over ${pct(breaks.fee_leave.volume, 1)} of cash orders, the board chooses; over ${pct(breaks.fee_leave.loss, 1)}, drop it.`,
      'Head of operations'],
    ['<b>Unfair treatment or data misuse</b> (Personal Data Protection Act 2026).', 'Only needed data; monthly district review.', 'Legal'],
    ['<b>We cannot hire in time.</b>', 'The scorecard runs without new hires.', 'Head of technology'],
    [`<b>Sellers resist the ${A(`Tk${NB}${input(m, 'seller_charge_tk')}`)} charge.</b> Without it the loss is ${A(`Tk${NB}${num(noSeller.loss)}${NB}crore`)}.`,
      'Photo evidence, a warning, an appeal.', 'Head of seller relations'],
  ], { head: ['Six risks', 'What we do', 'Owner'], className: 's10-risks' })}`,
  }
}
