// Charts: SVG draws the marks, HTML draws the words (so labels wrap, measure and tag
// like the rest of the slide). Each chart is a fixed-size box in slide pixels.
// Anything a label must not touch carries data-mark; the check enforces it.
const { NB, TAG, num, signed, pct, tkSigned, crore, esc } = require('./lib.cjs')

/** A label placed by its anchor: x is the left edge, centre or right edge; y the vertical middle. */
function label(x, y, html, { align = 'left', width = 200, className = '' } = {}) {
  const left = align === 'right' ? x - width : align === 'center' ? x - width / 2 : x
  return `<p class="lbl lbl--${align} ${className}" style="left:${left}px;top:${y}px;width:${width}px">${html}</p>`
}

const box = (className, width, height, marks, words, attrs = '') =>
  `<div class="chart ${className}" style="width:${width}px;height:${height}px"${attrs ? ` ${attrs}` : ''}>
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">${marks}</svg>${words}
  </div>`

/**
 * Share of orders that fail, by group, against the break-even share.
 * groups: m.facts.groups; line: m.facts.break_even_failure. Three blocks, never added together.
 */
function breakEvenDots(groups, line, { width = 760 } = {}) {
  const blocks = [['payment', 'Payment'], ['region', 'Region'], ['customer', 'Customer type']]
  const max = 0.3
  const x0 = 204
  const x1 = width - 128
  const x = (v) => x0 + (v / max) * (x1 - x0)
  const at = x(line)
  const marks = []
  const words = []
  const HEAD = 30
  const ROW = 39

  let y = 50
  for (const [cut, name] of blocks) {
    marks.push(`<line class="rule" x1="0" y1="${y}" x2="${width}" y2="${y}"/>`)
    words.push(label(0, y + 16, name, { className: 'block-name' }))
    y += HEAD
    for (const g of groups.filter((g) => g.cut === cut)) {
      const mid = y + ROW / 2
      const loses = g.result_tk < 0
      const cod = g.id === 'cod'
      const r = cod ? 10 : 8
      const cx = x(g.failure)
      const left = cx < at - 1 // label on the side away from the line
      // The stem starts at break-even, so its length is the margin. Cash on delivery has none.
      if (Math.abs(cx - at) > r) {
        marks.push(`<line class="stem ${loses ? 'stem--loses' : 'stem--pays'}" x1="${at}" y1="${mid}" x2="${cx}" y2="${mid}"/>`)
      }
      marks.push(`<circle data-mark class="dot ${loses ? 'dot--loses' : 'dot--pays'}" cx="${cx}" cy="${mid}" r="${r}"/>`)
      words.push(label(0, mid, esc(g.label), { width: 196, className: cod ? 'row-name strong' : 'row-name' }))
      words.push(label(left ? cx - r - 6 : cx + r + 6, mid, pct(g.failure), {
        align: left ? 'right' : 'left', width: 46, className: 'row-value',
      }))
      words.push(label(width, mid, tkSigned(g.result_tk, Math.abs(g.result_tk) < 1 ? 2 : 1), {
        align: 'right', width: 100, className: `row-result ${loses ? 'bad' : 'good'}`,
      }))
      y += ROW
    }
    y += 4
  }
  const axis = y + 2
  const height = axis + 24

  const zone = `<rect class="zone" x="${at}" y="28" width="${x1 - at}" height="${axis - 28}"/>`
  marks.push(`<line class="axis" x1="${x0}" y1="${axis}" x2="${x1}" y2="${axis}"/>`)
  for (let v = 0; v <= max + 1e-9; v += 0.1) {
    words.push(label(x(v), axis + 14, pct(v), { align: 'center', width: 44, className: 'tick' }))
  }
  words.push(label(at, 12, `Break-even ${pct(line, 2)}`, { align: 'center', width: 180, className: 'strong' }))
  words.push(label(x0, 12, 'Share failed', { width: 150, className: 'col-name' }))
  words.push(label(width, 12, 'Result per order', { align: 'right', width: 130, className: 'col-name' }))
  words.push(label(at - 10, 38, 'Orders pay', { align: 'right', width: 100, className: 'zone-name good' }))
  words.push(label(at + 10, 38, 'Orders lose', { width: 100, className: 'zone-name bad' }))

  // Drawn first, so a dot that sits on the line shows on top of it.
  const threshold = `<line data-mark class="threshold" x1="${at}" y1="24" x2="${at}" y2="${axis}"/>`

  return box('dots', width, height, zone + threshold + marks.join(''), words.join(''))
}

// Who or what gets each step of the bridge, in words as well as colour.
const LEVERS = {
  engine: { word: 'engine', className: 'engine' },
  pricing: { word: 'pricing, not AI', className: 'other' },
  seller: { word: 'sellers', className: 'other' },
  cost: { word: '', className: 'cost' },
}

/**
 * Waterfall from last year's loss to month 12. steps: m.bridge; target: m.targets.loss.
 * The axis does not start at zero, so the two totals are level lines and only the changes are bars.
 * Every step after last year (a case figure) is our assumption: one tag on the axis title says so.
 */
function bridge(steps, target, { width = 736, height = 500, min = 23, max = 35 } = {}) {
  const left = 30
  const top = 36
  const bottom = height - 100
  const col = (width - left) / steps.length
  const y = (v) => top + ((max - v) / (max - min)) * (bottom - top)
  const marks = []
  const words = []
  const BAR = 56
  const LEVEL = 72

  for (let v = min; v <= max; v += 3) {
    const end = v === min ? width : left + 5 // baseline, then ticks only: each bar carries its value
    marks.push(`<line class="axis" x1="${left}" y1="${y(v)}" x2="${end}" y2="${y(v)}"/>`)
    words.push(label(left - 8, y(v), num(v, 0), { align: 'right', width: 22, className: 'tick' }))
  }
  words.push(label(0, 10, `Loss, Tk crore a year. Every step after last year is ${TAG}`, { width: 420, className: 'col-name' }))

  let running = 0
  let edge = 0
  steps.forEach((step, i) => {
    const cx = left + col * i + col / 2
    const level = step.kind === 'level'
    const from = running
    running = level ? step.value : running + step.value
    const half = level ? LEVEL / 2 : BAR / 2
    if (i > 0) marks.push(`<line class="connector" x1="${edge}" y1="${y(level ? running : from)}" x2="${cx - half}" y2="${y(level ? running : from)}"/>`)
    edge = cx + half

    const lever = level ? null : LEVERS[step.lever]
    if (!level && !lever) throw new Error(`unknown lever: ${step.lever}`)
    if (level) {
      marks.push(`<line data-mark class="level" x1="${cx - half}" y1="${y(running)}" x2="${cx + half}" y2="${y(running)}"/>`)
    } else {
      const hi = y(Math.max(from, running))
      const lo = y(Math.min(from, running))
      marks.push(`<rect data-mark class="step step--${lever.className}" x="${cx - half}" y="${hi}" width="${BAR}" height="${lo - hi}"/>`)
    }

    const value = level ? num(step.value) : signed(step.value)
    // Changes are labelled under their bar; the first total above its line, the last one below.
    const under = level ? y(running) + 20 : y(Math.min(from, running)) + 16
    const valueY = step.id === 'today' ? y(running) - 20 : under
    words.push(label(cx, valueY, value, { align: 'center', width: col, className: 'bar-value' }))

    // "Tk 100" never splits over two lines.
    const name = esc(step.label).replace(/Tk /g, `Tk${NB}`)
    words.push(`<p class="lbl lbl--center cat" style="left:${cx - col / 2 + 3}px;top:${bottom + 10}px;width:${col - 6}px">${name}</p>`)
    if (lever && lever.word) {
      words.push(label(cx, bottom + 80, lever.word, { align: 'center', width: col, className: `lever lever--${lever.className}` }))
    }
  })

  marks.push(`<line data-mark class="target" x1="${left}" y1="${y(target)}" x2="${width}" y2="${y(target)}"/>`)
  words.push(label(left + 6, y(target) - 13, `Target, at most ${crore(target)}`, { width: 230, className: 'strong target-name' }))

  return box('bridge', width, height, marks.join(''), words.join(''), 'data-assumed')
}

/**
 * One order placed, as bars on a single Tk scale. rows: [{ name, value, kind: 'earns' | 'costs' }].
 */
function orderBars(rows, { width = 900, name = 280, row = 46 } = {}) {
  const max = Math.max(...rows.map((r) => r.value))
  const x1 = width - 120 // room for the value after the longest bar
  const marks = []
  const words = []
  rows.forEach((r, i) => {
    const mid = i * row + row / 2
    const w = ((x1 - name) * r.value) / max
    marks.push(`<rect data-mark class="bar bar--${r.kind}" x="${name}" y="${mid - 15}" width="${w}" height="30"/>`)
    words.push(label(0, mid, esc(r.name), { width: name - 16, className: 'row-name' }))
    words.push(label(name + w + 12, mid, `Tk${NB}${num(r.value, 1)}`, { width: 104, className: `bar-value bar-value--${r.kind}` }))
  })
  marks.push(`<line class="axis" x1="${name}" y1="0" x2="${name}" y2="${rows.length * row}"/>`)
  return box('order-bars', width, rows.length * row, marks.join(''), words.join(''))
}

/** All of last year's failed orders as one bar, with the share that would have to be delivered. */
function shareBar(share, { width = 1152, height = 52 } = {}) {
  const at = width * share
  const marks = `<rect class="bar--rest" x="${at}" y="1" width="${width - at - 1}" height="${height - 2}"/>
    <rect class="bar--needed" x="0" y="0" width="${at}" height="${height}"/>`
  return box('share-bar', width, height, marks, '')
}

/** A down arrow. The deck fonts have no arrow characters, so arrows are always drawn. */
const arrowDown = (x, y1, y2) =>
  `<line class="arrow" x1="${x}" y1="${y1}" x2="${x}" y2="${y2 - 7}"/><path class="arrow-head" d="M${x - 6} ${y2 - 8}H${x + 6}L${x} ${y2}Z"/>`

/** A right arrow, on its own, for use between two pieces of text. */
const arrowRight = (length = 40, className = '') =>
  `<svg class="arrow-right ${className}" width="${length}" height="14" viewBox="0 0 ${length} 14" aria-hidden="true"><line class="arrow" x1="0" y1="7" x2="${length - 8}" y2="7"/><path class="arrow-head" d="M${length - 9} 1V13L${length} 7Z"/></svg>`

/** An HTML box placed inside a diagram: text wraps inside it. */
const node = (x, y, width, height, html, className = '') =>
  `<div class="node ${className}" style="left:${x}px;top:${y}px;width:${width}px;height:${height}px">${html}</div>`

/**
 * The idea in one picture: an order goes into one engine, which gives two numbers,
 * and each number drives one decision. exits: [{ number, title, text }] (two of them).
 */
function engineFlow(exits, { width = 392, height = 400, left } = {}) {
  const gap = 16
  // `left` widens the second branch at the first one's cost, for exits of unequal length.
  const cols = [left ?? (width - gap) / 2]
  cols.push(width - gap - cols[0])
  const xs = [0, cols[0] + gap]
  const mids = xs.map((x, i) => x + cols[i] / 2)
  const marks = [arrowDown(width / 2, 30, 48), ...mids.map((x) => arrowDown(x, 92, 112)), ...mids.map((x) => arrowDown(x, 168, 188))]
  const words = [
    node(width / 2 - 70, 0, 140, 30, '<p>Each order</p>', 'node--order'),
    node(0, 48, width, 44, '<p>Cartly Order Trust Engine</p>', 'node--engine'),
    ...exits.flatMap((e, i) => [
      node(xs[i], 112, cols[i], 56, `<p>${e.number}</p>`, 'node--number'),
      node(xs[i], 190, cols[i], height - 190, `<p class="node-title">${e.title}</p><p>${e.text}</p>`, 'node--exit'),
    ]),
  ]
  return box('flow', width, height, marks.join(''), words.join(''))
}

/** One parcel, drawn: a box with its tape. x, y is the top left corner. */
const parcel = (x, y, w, h, className) =>
  `<g class="parcel ${className}"><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}"/>
    <line x1="${x + 1}" y1="${y + h * 0.3}" x2="${x + w - 1}" y2="${y + h * 0.3}"/>
    <path d="M${x + w * 0.38} ${y + 1}H${x + w * 0.62}V${y + h * 0.48}H${x + w * 0.38}Z"/></g>`

/**
 * Ten parcels in a row, `have` of them filled, with `need` marked above.
 * Says how far the average customer is from paying back what it cost to win them.
 */
function parcels(have, need, { top, bottom, w = 52, gap = 8, h = 46 } = {}) {
  const count = 10
  const width = count * w + (count - 1) * gap
  const y = 34
  const at = (n) => Math.floor(n) * (w + gap) + (n % 1) * w // x of the point n parcels along
  const marks = []
  for (let i = 0; i < count; i++) {
    const x = i * (w + gap)
    marks.push(parcel(x, y, w, h, 'parcel--empty'))
    const share = Math.min(1, Math.max(0, have - i))
    if (share > 0) marks.push(`<svg x="${x}" y="${y}" width="${w * share}" height="${h}">${parcel(0, 0, w, h, 'parcel--full')}</svg>`)
  }
  const bracket = (x2, at0, tick, className) =>
    `<path class="bracket ${className}" d="M1 ${at0 + tick}V${at0}H${x2}V${at0 + tick}"/>`
  marks.push(bracket(at(need), 26, 7, 'bracket--need'), bracket(at(have), y + h + 8, -7, 'bracket--have'))
  const words = [label(0, 12, top, { width, className: 'strong' }), label(0, y + h + 22, bottom, { width, className: 'strong good' })]
  return box('parcels', width, y + h + 34, marks.join(''), words.join(''))
}

module.exports = { label, box, breakEvenDots, bridge, orderBars, shareBar, engineFlow, arrowRight, parcels }
