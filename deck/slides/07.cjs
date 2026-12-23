// Topic 5: what each lever is worth, why cash should pay its way, and why simpler plans fail.
const { NB, A, TAG, num, tk, tkSigned, pct, table, pick, input, claim } = require('../lib.cjs')
const { arrowRight } = require('../charts.cjs')

// Case figures that model.json does not carry: the order value plus the delivery fee, and the commission.
const BASKET_TK = 1550
const COMMISSION = '12%'
// Outside evidence on cash fees in India (Forbes India, October 2025; ProfitBox360, September 2026). Not our figures.
// The deck fonts have no rupee sign.
const INDIA = { low: 5, high: 10, typical: 39, fewerCheckouts: '5.1%' }

module.exports = (m) => {
  const { facts, targets, alternatives: alt } = m
  const lever = (id) => pick(m.bridge, id)
  const levers = ['dispatch', 'ads', 'fee', 'sellers'].map(lever)
  claim(levers.every((s) => s.loss_without > targets.loss), 'Without any one of the four, the loss target is missed')
  claim(lever('fee').loss_without > targets.loss && alt.fee_without_engine.loss > targets.loss, 'neither reaches the target alone')
  claim(alt.call_everyone.value_tk < alt.call_everyone.cost_tk, 'calling everyone costs more than it is worth')
  claim(alt.chatbot_max_saving < facts.gap / 3, 'under a third of the gap')
  claim(alt.fee_without_engine.delivered < targets.delivered && alt.block_top20.delivered < targets.delivered, 'volume is missed')
  // The model assumes the riskiest 20% of cash orders hold 40% of failures; the slide says so.
  const blocked = input(m, 'cod_orders') * (0.2 - input(m, 'cod_failure') * 0.4)
  claim(Math.abs(blocked - alt.block_top20.good_orders_lost) < 2, 'that group holds 40% of failures')

  claim(input(m, 'seller_charge_share') === 0.5, 'sellers pay for half the rest')

  // The ad cut's worth: the spending saved, and the small net gain from orders lost with it.
  const adSaved = input(m, 'marketing') * input(m, 'marketing_cut')
  const adNet = Math.abs(lever('ads').value) - adSaved
  claim(adNet > 0 && adNet < 0.05, 'nearly all of the ad cut is spending saved')

  const fee = tk(input(m, 'cod_fee_tk'))
  const rupees = (n) => `Rs${NB}${n}`
  const million = (n) => `${(n / 1e6).toFixed(2)}${NB}million`
  const thousand = (n) => (Math.round(n / 1000) * 1000).toLocaleString('en-US')
  const row = (id, name, kind, className) => [name, `<span class="kind kind--${className}">${kind}</span>`,
    num(Math.abs(lever(id).value)), num(lever(id).loss_without)]

  return {
    topic: 5,
    className: 's7',
    headline: 'Prediction and price are both needed: neither reaches the target alone',
    source: `Case sections 3 and 4; our calculation. Fees in India: Forbes India, October 2025; ProfitBox360, September 2026. ${TAG} = our assumption.`,
    body: `
<div class="s7-top">
  <div class="s7-levers" data-assumed>
    <h3>What each lever is worth a year at month 12, Tk crore${TAG}</h3>
    ${table([
      row('dispatch', 'Actions before dispatch', 'engine', 'engine'),
      row('ads', `${pct(input(m, 'marketing_cut'))} ad cut, chosen by the engine`, 'engine', 'engine'),
      row('fee', `${fee} fee on cash orders, none on prepaid`, 'pricing, not AI', 'other'),
      row('sellers', `Seller checks, ${tk(input(m, 'seller_charge_tk'))} on proven faults`, 'checks and policy', 'other'),
    ], { head: ['Lever', 'Kind', 'Worth', 'Loss without it'], align: ['l', 'l', 'r', 'r'] })}
    <p class="under"><b>Take any one away and the loss is above the ${tk(targets.loss)} crore target.</b><br>
      Ad cut: ${pct(input(m, 'marketing_cut'))} of Tk${NB}${num(input(m, 'marketing'), 0)}${NB}crore saves ${num(adSaved)}; the orders lost with it add ${num(adNet)}.<br>
      Levers overlap, so the columns do not subtract exactly. Commission stays ${COMMISSION}.<br>
      Seller checks stop some wrong items; ${A('sellers pay for half the rest')}.</p>
  </div>
  <div class="s7-cash">
    <h3>Why cash should pay its way</h3>
    <p class="move"><span class="big bad nw">${tkSigned(facts.groups.find((g) => g.id === 'cod').result_tk, 2)}</span>${arrowRight(34)}<span class="big good">${A(tkSigned(facts.cod_with_fee_tk))}</span></p>
    <p class="what">a cash order at ${pct(input(m, 'cod_failure'))} failures, without and with the fee</p>
    <ul>
      <li>It then pays its way up to ${A(pct(facts.break_even_with_fee, 1))} failures, not ${pct(facts.break_even_failure, 2)}.</li>
      <li>The fee is ${A(pct(facts.fee_share_of_basket, 1))} of an average ${tk(BASKET_TK)} bill, the same whatever the score, shown before checkout, never added at the door.</li>
      <li data-outside>In India, large platforms reportedly charge ${rupees(INDIA.low)} to ${INDIA.high}. One consultancy reports
        ${INDIA.fewerCheckouts} fewer checkouts, typically with a ${rupees(INDIA.typical)} fee. <b>So we test ours first.</b></li>
    </ul>
  </div>
</div>
<div class="s7-plans">
  <h3>Simpler plans, and what happens</h3>
  ${table([
    ['The same ad cut and fee, no engine', `Even losing no more buyers than we assume: ${A(`Tk${NB}${num(alt.fee_without_engine.loss)}${NB}crore`)} and ${A(million(alt.fee_without_engine.delivered))} deliveries`],
    ['Call every cash buyer', `Worth ${`Tk${NB}${num(alt.call_everyone.value_tk, 1)}`} an order if every cash buyer gained as September's did; a call costs ${tk(alt.call_everyone.cost_tk)} or more`],
    ['Prepayment only', `If more than ${pct(alt.prepaid_only_max_leavers)} of cash buyers leave, deliveries miss ${targets.delivered / 1e6}${NB}million`],
    ['Block the riskiest 20%', `Breaks the fairness rule. If they hold ${A('40%')} of failures: about ${thousand(alt.block_top20.good_orders_lost)} good deliveries lost, volume ${million(alt.block_top20.delivered)}.`],
    ['Bangla support chatbot', `All support on delivered orders costs ${`Tk${NB}${num(alt.chatbot_max_saving)}${NB}crore`}, under a third of the gap`],
  ])}
</div>`,
  }
}
