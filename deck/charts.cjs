// Charts: SVG draws the marks, HTML draws the words (so labels wrap, measure and tag
// like the rest of the slide). Each chart is a fixed-size box in slide pixels.
// Anything a label must not touch carries data-mark; the check enforces it.
const { NB, TAG, num, signed, pct, tkSigned, crore, esc } = require('./lib.cjs')

/** A label placed by its anchor: x is the left edge, centre or right edge; y the vertical middle. */
function label(x, y, html, { align = 'left', width = 200, className = '' } = {}) {
  const left = align === 'right' ? x - width : align === 'center' ? x - width / 2 : x
  return `<p class="lbl lbl--${align} ${className}" style="left:${left}px;top:${y}px;width:${width}px">${html}</p>`
}

const box = (className, width, height, marks, words) =>
  `<div class="chart ${className}" style="width:${width}px;height:${height}px">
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
 * Every step, and every level except last year's (a case figure), is tagged as our assumption.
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
  words.push(label(0, 10, 'Loss, Tk crore a year', { width: 190, className: 'col-name' }))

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

    const assumed = step.id !== 'today'
    const value = (level ? num(step.value) : signed(step.value)) + (assumed ? TAG : '')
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

  return box('bridge', width, height, marks.join(''), words.join(''))
}

module.exports = { label, box, breakEvenDots, bridge }
