// Topic 4: how the engine is built (five steps), what the data cannot do, and how it is kept safe.
const { NB, A, TAG, num, table, pick, input } = require('../lib.cjs')
const { arrowRight } = require('../charts.cjs')

const STEPS = [
  ['Collect', 'Four years of orders, app sessions, chats and rider records.'],
  ['Clean', 'Match customers by phone. A language model splits typed Bangla addresses into area, landmark and what is missing.'],
  ['Score', 'A simple points scorecard first. A tree-based model replaces it only if it ranks past failures better.'],
  ['Decide', 'For each action: chance of failure\u00a0× effect\u00a0× value saved, less cost. The highest wins.'],
  ['Learn', 'Log every decision with a reason in Bangla and English, and train on the result.'],
]

module.exports = (m) => {
  const hires = input(m, 'ml_engineers') + input(m, 'data_scientists')
  const labels = pick(m.budget.one_off, 'labels').value
  // Arrows are their own grid cells, so each sits in the middle of its gap.
  const steps = STEPS.map(([name, text], i) => `<li><h3><span>${i + 1}</span>${name}</h3><p>${text}</p></li>`)
    .join(`<li class="to" aria-hidden="true">${arrowRight(24)}</li>`)

  return {
    topic: 4,
    className: 's6',
    headline: 'Start simple, prove it on past orders, and only then let it act',
    source: `Case section 4; design choices are ours. Law: Personal Data Protection Act 2026. ${TAG} = our assumption.`,
    body: `
<ol class="s6-steps">${steps}</ol>
<div class="s6-lower">
  <div class="s6-limits">
    ${table([
      ['70% of customers are known only by phone', 'Score the order (address, item, seller, time) and check this group separately'],
      ['Addresses are typed freely', `${A(`Tk${NB}${num(labels)}${NB}crore`)} of labelled Bangla examples`],
      ['Couriers send status only', 'Treat their reasons as unverified'],
      ['No data scientist', `${A(`${hires} hires`)} build it, 14 engineers connect it, the analyst owns measurement`],
    ], { head: ['Data limit', 'What we do'] })}
  </div>
  <div class="s6-guard">
    <p class="switch"><span>Off</span><span class="on">Watch</span><span>Auto</span></p>
    <p><b>Every action starts in watch:</b> it records what it would do without doing it. A small random group always gets no action, so we can measure the effect.</p>
    <p><b>Never used:</b> name, religion, gender. A score expires after ${A('90 days')}. Failures and holds are reviewed by district every month.</p>
    <p><b>Slow phones:</b> buttons, no typing, and SMS if WhatsApp fails.</p>
    <p><b>The law:</b> under the Personal Data Protection Act 2026 we tell customers a score is used, ask consent before sharing order data, and a person reviews objections.</p>
  </div>
</div>`,
  }
}
