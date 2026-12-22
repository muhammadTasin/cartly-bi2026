// Topic 8: what one order is worth after the plan, what holds at Eid, and what could come next.
const { NB, A, TAG, num, pick, claim } = require('../lib.cjs')
const { arrowRight } = require('../charts.cjs')

module.exports = (m) => {
  const { facts, base } = m
  claim(base.running_per_order_double_tk < base.running_per_order_tk, 'The same engine gets cheaper with volume')
  claim(pick(m.cases, 'base').loss > 0, 'This does not make Cartly profitable on its own')

  const tk1 = (n) => `Tk${NB}${num(n, 1)}`
  const fee = base.contribution_with_fee_per_order_tk - base.contribution_per_order_tk
  const figure = (value, when, className = '') => `<div class="figure ${className}"><p class="value">${value}</p><p class="when">${when}</p></div>`
  const row = (title, from, to, note) => `
    <div class="move-row">
      <h3>${title}</h3>
      <div class="move">${from}${arrowRight(44)}${to}<p class="note">${note}</p></div>
    </div>`

  return {
    topic: 8,
    className: 's11',
    headline: 'The same engine gets cheaper with volume and opens the next decisions',
    source: `Our calculation; trade.gov Bangladesh e-commerce guide. ${TAG} = our assumption.`,
    body: `
<div class="s11-main">
  <div class="s11-moves">
    ${row('Contribution per order placed',
      figure(tk1(facts.contribution_per_order_tk), 'last year'),
      figure(A(tk1(base.contribution_with_fee_per_order_tk)), 'month 12', 'to'),
      `${A(tk1(fee))} of it is the cash fee: pricing, not AI. If failures fall further than planned, the fee can come down.`)}
    ${row('Running cost per order placed',
      figure(A(tk1(base.running_per_order_tk)), 'month 12'),
      figure(A(`about ${tk1(base.running_per_order_double_tk)}`), 'at twice the orders', 'to'),
      'If team and cloud stay the same size.')}
    ${row('Months the cash in the bank lasts',
      figure(num(base.runway_months_now, 0), 'at last year\'s loss'),
      figure(A(`about ${num(base.runway_months_after, 0)}`), 'if the month-12 loss applied from today', 'to'),
      '')}
  </div>
  <div class="s11-next">
    <h3>Why it holds at Eid</h3>
    <ul>
      <li>Messages need no extra staff.</li>
      <li>Calls go only where they are worth most.</li>
      <li>To be tested on past Eid months first.</li>
    </ul>
    <h3>Later options, not in our numbers</h3>
    <ul>
      <li>A seller quality score</li>
      <li>The best courier for each area</li>
      <li>Instalments for proven customers</li>
      <li>A service for small Facebook sellers after month 12: over 50,000 e-commerce Facebook pages (US country commercial guide, March 2026)</li>
    </ul>
  </div>
</div>
<p class="s11-limit">This does not make Cartly profitable on its own. It buys time and makes each order worth keeping.</p>`,
  }
}
