// Cover: who is writing to whom, the claim, the three board targets, the two outcomes.
const { A, TAG, stamp, crore, count, tk, esc, pick, input, claim } = require('../lib.cjs')

module.exports = (m, team) => {
  const base = pick(m.cases, 'base')
  const { targets, budget, headroom } = m
  claim(base.meets_loss && base.meets_volume && budget.ask <= targets.budget, 'All three are met')

  const name = team.team_name ? esc(team.team_name) : '<span class="bad">[TEAM NAME]</span>'
  const people = team.members.map((p) => `<span class="nw">${esc(p.name)}${p.role ? ` (${esc(p.role)})` : ''}</span>`)
  const members = people.length > 1 ? `${people.slice(0, -1).join(', ')} and ${people.at(-1)}` : people.join('')

  const field = (rule, value) => `<div class="target"><p class="rule-text">${rule}</p><p class="result">${A(value)}</p></div>`
  const millions = `${Number((targets.delivered / 1e6).toFixed(2))} million`

  return {
    topic: 0,
    headline: 'Stop paying for parcels<br>that come back',
    source: '',
    body: `
<div class="cover-main">
  <p class="to">To the board of Cartly Ltd. from <b>${name}</b></p>
  <p class="members">${members}</p>
  <!--headline-->
  <p class="pitch">Cartly Order Trust Engine: one AI engine for every order.<br>
    Will this customer accept the parcel, and order again?<br>
    Beside it, a price change, not AI: a ${A(tk(input(m, 'cod_fee_tk')))} fee on cash orders.</p>
  <div class="targets">
    ${field(`Loss, at most<br>${crore(targets.loss)}`, crore(base.loss))}
    ${field(`Deliveries, at least<br>${millions}`, count(base.delivered))}
    ${field(`Budget, at most<br>${crore(targets.budget)}`, crore(budget.ask))}
  </div>
  <p class="note">On our assumptions all are met, with only ${crore(headroom.loss)} and ${count(headroom.delivered)} deliveries to spare.<br>
    Slide 9 shows the cases that break it. ${TAG} = our assumption.</p>
</div>
<div class="cover-stub">
  ${stamp('delivered', `Cartly earns ${tk(input(m, 'delivered_tk'))}`, 'first')}
  ${stamp('returned', `Cartly loses ${tk(input(m, 'failed_cost_tk'))}`, 'second')}
</div>`,
  }
}
