// Shared helpers for the slides. Every formatter throws on a missing number,
// so "undefined" or "NaN" can never reach a slide.

const NB = '\u00a0' // keeps "Tk 25.69 crore" on one line
const MINUS = '\u2212' // true minus sign

// The eight mandate topics, in the case's order and wording (section 5).
const TOPICS = [
  'Problem identification and analysis',
  'Proposed AI-driven solution',
  'Target market and customer analysis',
  'Technology and AI implementation strategy',
  'Business model and revenue generation',
  'Financial feasibility and estimated costs',
  'Implementation roadmap',
  'Scalability and long-term impact',
]

function finite(n) {
  if (!Number.isFinite(n)) throw new Error(`not a number: ${n}`)
  return n
}

/** num(0.6) "0.60"; num(-2.448) "−2.45" */
function num(n, dp = 2) {
  const s = Math.abs(finite(n)).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })
  return n < 0 && /[1-9]/.test(s) ? MINUS + s : s
}

/** signed(1.6418) "+1.64" */
const signed = (n, dp = 2) => (n > 0 && /[1-9]/.test(num(n, dp)) ? '+' : '') + num(n, dp)

const trim = (s) => s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
const sign = (n) => (finite(n) < 0 ? MINUS : '')

/** crore(25.6866) "Tk 25.69 crore"; crore(26) "Tk 26 crore" */
const crore = (n) => `${sign(n)}Tk${NB}${trim(num(Math.abs(n)))}${NB}crore`
/** tk(263) "Tk 263"; tk(-0.12) "−Tk 0.12" */
const tk = (n) => `${sign(n)}Tk${NB}${trim(num(Math.abs(n)))}`
/** tkSigned(47.22, 1) "+Tk 47.2"; the way the case writes a result per order */
const tkSigned = (n, dp = 1) => `${finite(n) < 0 ? MINUS : '+'}Tk${NB}${num(Math.abs(n), dp)}`
/** count(1904143) "1,904,143" */
const count = (n) => Math.round(finite(n)).toLocaleString('en-US')
/** pct(0.2395, 2) "23.95%": takes a share, not a percentage */
const pct = (n, dp = 0) => `${(finite(n) * 100).toFixed(dp)}%`

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The amber "our assumption" tag on its own, for legends. */
const TAG = '<span class="tag">A</span>'
/** A value that rests on our assumption: the value plus its tag, never split over two lines. Takes HTML. */
const A = (text) => {
  if (text === undefined || text === null || text === '') throw new Error('A() needs a value')
  return `<span class="nw">${text}${TAG}</span>`
}

const STAMPS = { delivered: 'Delivered', returned: 'Returned' }
/** A rubber stamp for one of the two outcomes. `text` is the small second line. */
function stamp(kind, text, className = '') {
  if (!STAMPS[kind]) throw new Error(`unknown stamp: ${kind}`)
  return `<div class="stamp stamp--${kind} ${className}"><div class="stamp-face"><b>${STAMPS[kind]}</b><span>${text}</span></div></div>`
}

/**
 * table(rows, { head, align, className })
 * rows: arrays of HTML cells, or { cells, className }. align: one of 'l' | 'r' per column.
 */
function table(rows, { head, align = [], className = '' } = {}) {
  const cell = (tag, html, i) => `<${tag}${align[i] === 'r' ? ' class="r"' : ''}>${html}</${tag}>`
  const thead = head ? `<thead><tr>${head.map((h, i) => cell('th', h, i)).join('')}</tr></thead>` : ''
  const body = rows.map((row) => {
    const { cells, className: rc } = Array.isArray(row) ? { cells: row } : row
    return `<tr${rc ? ` class="${rc}"` : ''}>${cells.map((c, i) => cell('td', c, i)).join('')}</tr>`
  })
  return `<table class="tbl ${className}">${thead}<tbody>${body.join('')}</tbody></table>`
}

/** The row of the list with this id; throws rather than printing "undefined". */
function pick(list, id) {
  const found = list.find((x) => x.id === id)
  if (!found) throw new Error(`no "${id}" in model.json`)
  return found
}
/** A model input by id: input(m, 'delivered_tk') */
const input = (m, id) => pick(m.inputs, id).value

/** Stops the build when a sentence on a slide is no longer true of model.json. */
function claim(ok, sentence) {
  if (!ok) throw new Error(`model.json no longer supports the slide text: "${sentence}"`)
}

// The tracking line: eight stops, one per topic. The current one is filled and named;
// the line behind it is inked, like a parcel's progress. 'ai' (slide 12) fills all eight.
function track(topic) {
  const width = 1152
  const x = (i) => 8 + (i * (width - 16)) / (TOPICS.length - 1)
  const all = topic === 'ai'
  const at = all ? TOPICS.length - 1 : topic - 1
  const stops = TOPICS.map((_, i) => {
    const state = all || i === at ? 'on' : i < at ? 'past' : 'next'
    return `<circle class="stop stop--${state}" cx="${x(i)}" cy="8" r="${state === 'on' ? 7 : 5}"/>`
  }).join('')
  let label = ''
  if (!all) {
    const side = at === 0 ? 'left:0' : at === TOPICS.length - 1 ? 'right:0' : `left:${x(at)}px;transform:translateX(-50%)`
    label = `<p class="track-label" style="${side}">${TOPICS[at]}</p>`
  }
  return `<div class="track">
    <svg width="${width}" height="16" viewBox="0 0 ${width} 16" aria-hidden="true">
      <line class="track-ahead" x1="${x(0)}" y1="8" x2="${x(TOPICS.length - 1)}" y2="8"/>
      <line class="track-done" x1="${x(0)}" y1="8" x2="${x(at)}" y2="8"/>${stops}
    </svg>${label}
  </div>`
}

/**
 * frame(slide, n, total): one 1280 x 720 section.
 * slide = { topic: 0..8 | 'ai', headline, body, source, className? }, all HTML.
 * Topic 0 is the cover: no tracking line, and body places the headline with <!--headline-->.
 */
function frame(slide, n, total) {
  const { topic, headline, body, source = '', className = '' } = slide
  const label = `aria-label="Slide ${n} of ${total}"`
  if (topic === 0) {
    if (!body.includes('<!--headline-->')) throw new Error('the cover body needs <!--headline-->')
    return `<section class="slide cover ${className}" data-slide="${n}" ${label}>${body.replace('<!--headline-->', `<h1 class="headline">${headline}</h1>`)}</section>`
  }
  if (topic !== 'ai' && !TOPICS[topic - 1]) throw new Error(`slide ${n}: unknown topic ${topic}`)
  return `<section class="slide ${className}" data-slide="${n}" ${label}>
  ${track(topic)}
  <h2 class="headline">${headline}</h2>
  <div class="content">${body}</div>
  <footer class="foot"><p class="source">${source}</p><p class="pageno">${n}</p></footer>
</section>`
}

module.exports = {
  NB, MINUS, TOPICS, TAG,
  num, signed, crore, tk, tkSigned, count, pct, esc,
  A, stamp, table, frame, pick, input, claim,
}
