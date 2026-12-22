// Topic 3: who pays. Repeat customers do; a new one takes about ten reorders to pay back.
const { NB, A, TAG, num, pct, tkSigned, crore, pick, input, claim } = require('../lib.cjs')
const { parcels } = require('../charts.cjs')

module.exports = (m) => {
  const { facts } = m
  const group = (id) => pick(facts.groups, id)
  const first = group('first')
  const repeat = group('repeat')
  const other = group('other')
  const dhaka = group('dhaka')
  const ctg = group('chattogram')
  claim(first.result_tk < 0 && repeat.result_tk > 0, 'Repeat customers carry Cartly')
  claim(Math.round(facts.repeats_to_pay_back) === 10, 'a new one may need ten more orders to pay back')

  const result = (g) => `<b class="${g.result_tk < 0 ? 'bad' : 'good'} nw">${tkSigned(g.result_tk)}</b>`
  const term = (value, what) => `<div class="term"><p class="big">${value}</p><p class="what">${what}</p></div>`
  const op = (sign) => `<p class="big op">${sign}</p>`
  const row = (who, size, earns, need, we, className = '') =>
    `<tr class="${className}"><td>${who}</td><td>${size}</td><td class="r">${earns}</td><td>${need}</td><td>${we}</td></tr>`

  return {
    topic: 3,
    className: 's5',
    headline: 'Repeat customers carry Cartly; a new one may need ten more orders to pay back',
    source: `Case sections 1, 2 and 4; trade.gov Bangladesh e-commerce guide. Customer type and region overlap. ${TAG} = our assumption.`,
    body: `
<div class="s5-payback">
  ${parcels(facts.repeats_per_customer, facts.repeats_to_pay_back, {
    w: 44, gap: 8, h: 42,
    top: `Needed to pay back: ${A(num(facts.repeats_to_pay_back, 1))} repeat orders`,
    bottom: `The average customer places ${num(facts.repeats_per_customer, 1)} repeat orders a year`,
  })}
  <div class="working">
    <div class="sum">
      ${op('(')}
      ${term(A(`Tk${NB}${num(facts.marketing_per_first_order_tk, 1)}`), 'marketing per<br>first order')}
      ${op('+')}
      ${term(`Tk${NB}${num(-first.result_tk, 1)}`, 'lost on<br>that order')}
      ${op(')')}
      ${op('÷')}
      ${term(`Tk${NB}${num(repeat.result_tk, 1)}`, 'earned per<br>repeat order')}
      ${op('=')}
      ${term(A(num(facts.repeats_to_pay_back, 1)), 'repeat<br>orders')}
    </div>
    <p class="case">All ${crore(input(m, 'marketing'))} of marketing is charged to first orders: the highest case.</p>
  </div>
</div>
<table class="tbl s5-table">
  <thead><tr><th>Who</th><th>Orders</th><th class="r">Earns per order</th><th>What they need</th><th>What we do</th></tr></thead>
  <tbody>
    ${row('First-time buyers', `${pct(first.share)} of orders, ${pct(first.failure)} fail`, result(first), 'Proof the seller is real', 'A message with item, date and buttons')}
    ${row('Repeat buyers', `${pct(repeat.share)} of orders, ${pct(repeat.failure)} fail`, result(repeat), 'Speed', 'Shipped by default; one tap to confirm')}
    ${row('Other districts', `${pct(other.share)} of orders, ${pct(other.failure)} fail`, result(other), 'An address a rider can find', 'Landmark check and map pin', 'cut')}
    ${row('Dhaka and Chattogram', `${pct(dhaka.share + ctg.share)} of orders, ${pct(dhaka.failure)} and ${pct(ctg.failure)} fail`,
      `${result(dhaka)}, ${result(ctg)}`, 'A delivery time that suits them', 'Choose another day')}
    <tr class="cut"><td>Small sellers</td><td colspan="2">About 4,000 sellers, many on Facebook pages</td>
      <td>A tool that is not complicated</td><td>A one-screen listing check and a clear rule on faults</td></tr>
  </tbody>
</table>
<p class="s5-cash"><b>Why cash:</b> some online sellers took payment and never delivered (case, section 2). More than 90% of
  e-commerce users in Bangladesh prefer cash on delivery (e-CAB, cited in the US country commercial guide, March 2026).</p>`,
  }
}
