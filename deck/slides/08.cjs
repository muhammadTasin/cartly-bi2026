// Topic 6: from last year's loss to month 12, and what the board is asked to spend.
const { NB, A, TAG, num, crore, table, pick, claim } = require('../lib.cjs')
const { bridge } = require('../charts.cjs')

// The deck's wording where it is shorter than the model's.
const SHORT = { labels: 'Labelled Bangla data' }

module.exports = (m) => {
  const base = pick(m.cases, 'base')
  const { budget, targets } = m
  claim(base.loss < targets.loss && targets.loss - base.loss < 0.5, 'just under the target')
  const levers = m.bridge.filter((s) => s.kind === 'step' && s.lever !== 'cost')
  claim(levers.length === 4 && levers.every((s) => s.loss_without > targets.loss), 'Take away any one of the four levers and the loss target is missed')

  // A no-break space keeps each cost beside its name.
  const running = (id) => `${NB}${num(pick(m.running_costs, id).value)}`
  const rows = [
    ...budget.one_off.map((r) => [SHORT[r.id] ?? r.label, num(r.value)]),
    { className: 'sum', cells: ['One-off', num(budget.one_off_total)] },
    ['Running costs while phasing in,<br>at most', num(budget.ramp_running)],
    { className: 'key', cells: ['Request', num(budget.ask)] },
    { className: 'aside', cells: ['Unspent, kept in the bank as runway', num(targets.budget - budget.ask)] },
  ]

  return {
    topic: 6,
    className: 's8',
    // The second tag follows the comma, as a footnote mark would.
    headline: `${A(crore(budget.ask))} brings the loss to ${A(`${crore(base.loss)},`)} just under the target`,
    source: `Case sections 3 and 4 for the starting loss and unit costs. ${TAG} = our assumption. Steps are rounded, so they can differ from the total by 0.01. Workings in the financial model.`,
    body: `
<div class="s8-chart">
  ${bridge(m.bridge, targets.loss)}
  <p class="take">Take away any one of the four levers<br>and the loss target is missed.</p>
</div>
<div class="s8-budget">
  ${table(rows, { head: ['First 12 months', `Tk crore${TAG}`], align: ['l', 'r'] })}
  <p class="running">From month 12 it costs ${A(crore(m.base.running))} a${NB}year, already inside the${NB}${num(base.loss)}:
    team${running('team')}, messages${running('messages')}, calls${running('calls')},
    address${NB}checks${running('address')}, cloud${running('cloud')}.</p>
</div>`,
  }
}
