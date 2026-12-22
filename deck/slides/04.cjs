// Topic 2: the engine. One prediction, two decisions, and what it may do before dispatch.
const { NB, A, TAG, tk, num, pct, table, pick, input, claim } = require('../lib.cjs')
const { engineFlow } = require('../charts.cjs')

// Design choice, not a model figure: the part-payment asked of the riskiest orders, and its ceiling as a
// share of the price (Digital Commerce Operation Guidelines 2021).
const PREPAY_TK = 100
const PREPAY_CAP = '10%'

module.exports = (m) => {
  const { calls, facts } = m
  claim(calls.trial_value_tk < input(m, 'call_tk'), 'At face value a call is worth less than it costs')
  claim(calls.break_even_risk_1 < calls.break_even_risk_1_3, 'a call that takes more attempts needs a riskier order')
  claim(input(m, 'messages_per_order') === 2, 'two messages go to every order')

  const points = Math.round((calls.trial_value_tk / facts.rescued_tk) * 100)
  const { rows: reasons, total } = m.reasons
  const thousands = (n) => Math.round(n / 1000).toLocaleString('en-US')
  claim(['failed', 'rescued', 'stopped'].every((key) =>
    reasons.reduce((sum, r) => sum + Math.round(r[key] / 1000), 0) === Math.round(total[key] / 1000)),
  'the rows of the table add up to its total')
  claim(pick(reasons, 'fake').rescued === 0 && ['unreachable', 'wrong'].every((id) => pick(reasons, id).stopped === 0),
    'a fake order is never delivered, and only refused and fake orders are stopped')

  // Per reason: what the engine looks at (quiet), then what it does.
  const does = {
    unreachable: ['Unreachable', 'Address and delivery time.',
      `Address check ${tk(input(m, 'address_tk'))}, pick another day, call ${tk(input(m, 'call_tk'))}.`],
    refused: ['Refused', 'First order, basket, past refusals.',
      `Message with buttons ${tk(input(m, 'message_tk'))}, or call.<br>Riskiest: prepay up to ${tk(PREPAY_TK)}, `
      + `never above ${PREPAY_CAP} of the price, taken off the bill, always a choice.`],
    wrong: ['Wrong or damaged', "Seller's record.",
      "Seller check of the listing.<br>Checks and policy, not the engine's action before dispatch."],
    fake: ['Suspected fake', 'Phone and order pattern.', 'Message, then call. Cancelled only by a person or the customer.'],
  }
  const cells = (name, what, r) => [name, thousands(r.failed), what, thousands(r.rescued), thousands(r.stopped)]
  const rows = [
    ...reasons.map((r) => {
      const [name, looks, acts] = does[r.id]
      return cells(name, `<span class="muted">${looks}</span> ${acts}`, r)
    }),
    { cells: cells('Total', '', total), className: 'sum' },
  ]

  return {
    topic: 2,
    className: 's4',
    headline: 'One engine, used twice: before we ship and before we advertise',
    source: `Case sections 2 and 4; thresholds are our calculation. Prepayment limit: Digital Commerce Operation Guidelines 2021. ${TAG} = our assumption.`,
    body: `
<div class="s4-main">
  ${engineFlow([
    { number: 'Chance the parcel is accepted', title: 'Before dispatch', text: 'Choose the action worth most after its cost.' },
    { number: 'Chance the customer buys again', title: 'Before ad spend', text: "Tell Facebook and Google which orders were delivered and likely to repeat, only with the customer's consent." },
  ], { width: 688, left: 268 })}
  <figure class="phone">
    <div class="phone-body">
      <p class="bn message" lang="bn">Cartly: আপনার ১,৫০০ টাকার জুতার অর্ডারটি আগামীকাল পৌঁছাবে। আপনি কি পার্সেলটি নেবেন?</p>
      <div class="replies">
        <p class="bn reply" lang="bn">হ্যাঁ, নেব</p>
        <p class="bn reply" lang="bn">অন্য দিন নেব</p>
        <p class="bn reply" lang="bn">বাতিল করুন</p>
      </div>
    </div>
    <figcaption>Cartly: your Tk 1,500 shoe order arrives tomorrow. Will you take the parcel? Yes, I will / I'll take it another day / Cancel.</figcaption>
  </figure>
</div>
<div class="s4-reasons" data-assumed>
  <div class="head">
    <h3>Why parcels fail, and what we do: thousands of orders a year at month 12${TAG}</h3>
    <p>Two messages go to every order.</p>
  </div>
  ${table(rows, { head: ['Why it fails', 'Would<br>fail', 'What the engine looks at, and does', 'Delivered<br>instead', 'Stopped before<br>we pay'], align: ['l', 'r', 'l', 'r', 'r'] })}
</div>
<div class="s4-foot">
  <p><b>Nobody is permanently blocked.</b> Only the riskiest orders wait, and each can confirm, prepay or talk to a person.
    No reply? We ship, but the riskiest get a call first.</p>
  <p><b>Calls are not proven:</b> in September agents chose whom to call. At face value ${points}${NB}points × ${tk(facts.rescued_tk)} =
    <b class="nw">Tk${NB}${num(calls.trial_value_tk, 1)}</b> for a ${tk(input(m, 'call_tk'))} call, so we call only above
    ${A(pct(calls.break_even_risk_1_3))} risk at our planned ${A(num(input(m, 'call_attempts'), 1))} attempts.</p>
</div>`,
  }
}
