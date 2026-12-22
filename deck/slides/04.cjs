// Topic 2: the engine. One prediction, two decisions, and what it may do before dispatch.
const { NB, A, tk, num, pct, table, input, claim } = require('../lib.cjs')
const { engineFlow } = require('../charts.cjs')

// Design choice, not a model figure: the part-payment asked of the riskiest orders.
const PREPAY_TK = 100

module.exports = (m) => {
  const { calls, facts } = m
  claim(calls.trial_value_tk < input(m, 'call_tk'), 'At face value a call is worth less than it costs')
  claim(calls.break_even_risk_1 < calls.break_even_risk_1_3, 'a call that takes more attempts needs a riskier order')
  claim(input(m, 'messages_per_order') === 2, 'two messages go to every order')

  const points = Math.round((calls.trial_value_tk / facts.rescued_tk) * 100)
  const actions = [
    ['Ship', tk(0), 'The default.'],
    ['Bangla message with buttons', tk(input(m, 'message_tk')), `${A('Two')} to every order: to confirm it, and on delivery day.`],
    ['Address check', tk(input(m, 'address_tk')), 'The likely problem is an unreachable customer.'],
    ['Agent call', tk(input(m, 'call_tk')),
      `Only above ${pct(calls.break_even_risk_1, 1)} risk on one attempt, ${pct(calls.break_even_risk_1_3)} at our planned ${A(num(input(m, 'call_attempts'), 1))} attempts.`],
    [`${A(tk(PREPAY_TK))} prepayment`, A(tk(0)), 'Riskiest orders only. Comes off the bill. Always a choice.'],
  ]

  return {
    topic: 2,
    className: 's4',
    headline: 'One prediction per order, used twice: before we ship and before we advertise',
    source: 'Case sections 2 and 4; thresholds are our calculation.',
    body: `
<div class="s4-main">
  ${engineFlow([
    { number: 'Chance the parcel is accepted', title: 'Before dispatch', text: 'Choose the action worth most after its cost.' },
    { number: 'Chance the customer buys again', title: 'Before ad spend', text: 'Tell Facebook and Google which orders were delivered and likely to repeat, so budgets follow those customers, not orders placed.' },
  ])}
  <div class="s4-actions">
    <h3>The actions before dispatch</h3>
    ${table(actions, { head: ['Action', 'Cost', 'When'], align: ['l', 'r', 'l'] })}
    <p class="trial">The September trial does not prove that calls work: agents chose whom to call. At face value,
      ${points} points × ${tk(facts.rescued_tk)} = <b class="nw">Tk${NB}${num(calls.trial_value_tk, 1)}</b> for a ${tk(input(m, 'call_tk'))} call.</p>
  </div>
  <figure class="phone">
    <div class="phone-body">
      <p class="bn message" lang="bn">আপনার ১,৫০০ টাকার অর্ডারটি আগামীকাল পৌঁছাবে। আপনি কি পার্সেলটি নেবেন?</p>
      <p class="bn reply" lang="bn">হ্যাঁ, নেব</p>
      <p class="bn reply" lang="bn">অন্য দিন চাই</p>
      <p class="bn reply" lang="bn">বাতিল করুন</p>
    </div>
    <figcaption>Your Tk 1,500 order arrives tomorrow. Will you take the parcel? Yes, I will / Another day / Cancel.</figcaption>
  </figure>
</div>
<div class="s4-foot">
  <p><b>Nobody is permanently blocked.</b> Every hold has a way out: confirm, prepay or talk to a person.</p>
  <p>We also propose a ${A(tk(input(m, 'cod_fee_tk')))} fee on cash orders (slide 7). That is pricing, not part of the engine.</p>
</div>`,
  }
}
