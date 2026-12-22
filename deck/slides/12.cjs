// The last slide, as the case requires: how AI tools were used.
const { table } = require('../lib.cjs')

// The team confirms every sentence on this slide before submission.
const ROWS = [
  ['Strategy options, planning and reviews: reading the case, checking figures, finding outside sources', 'Claude Opus 5.6 in Claude Code',
    'Every derived figure recalculated by code from the case tables'],
  ['Building: financial model, workbook, Bangla text, and drafts and layout of the deck and summary', 'Claude Sonnet 5.6 in Claude Code',
    'Automatic tests against fixed expected results, then read by the team'],
  ['Demo code and made-up orders (a separate demo, not part of this submission)', 'Claude Sonnet 5.6 in Claude Code',
    'Labelled synthetic; never used as evidence here'],
  ['Second plan by Arafat: clarifying the case, exploring the solution, financial scenarios, testing plan and first draft', 'ChatGPT',
    'Compared with our model and reviewed by Claude; only its layout ideas, failure table, difficulty box and larger trial groups were kept'],
]

module.exports = () => ({
  topic: 'ai',
  className: 's12',
  headline: 'How we used AI tools to prepare this submission',
  source: '',
  body: `
${table(ROWS, { head: ['Work', 'Tool', 'How it was checked'] })}
<p class="s12-ours">AI proposed options, including the cash fee, and drafted the assumptions.<br>
  The team chose the strategy, read every page and answers for the work.</p>
<div class="s12-notes">
  <p><b>Reused work.</b> The demo adapts interface components from SalesBondhu, an earlier product
    built by our team member Tasfiq Tasin. No client data or branding was copied.</p>
  <p><b>Outside sources.</b> US country commercial guide for Bangladesh (March 2026); Digital Commerce Operation Guidelines 2021;
    Personal Data Protection Act 2026; GoKwik case studies; Forbes India (October 2025); ProfitBox360 (September 2026).
    All other figures come from the official case, are calculated from it, or are marked as our assumptions.</p>
</div>`,
})
