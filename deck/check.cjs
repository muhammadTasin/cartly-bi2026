// NODE_PATH=$(npm root -g) node deck/check.cjs out.pdf
// Checks the printed PDF and the live page it was printed from. Exits 1 with a list of problems.
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const { chromium } = require('playwright')
const { slideFiles, open, textRuns, TOTAL } = require('./build.cjs')
const { missingGlyphs } = require('./glyphs.cjs')
const { num, count } = require('./lib.cjs')

const ROOT = path.join(__dirname, '..')
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'))
const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' })

// The eight mandate topics in order: cover, then 1,1,2,3,4,5,6,6,7,8, then the AI slide.
const TOPIC_ORDER = [0, 1, 1, 2, 3, 4, 5, 6, 6, 7, 8, 'ai']
// Figures the finished deck may not lose.
const MUST_SAY = ['25.69', '1,904,143', '303,000', '23.95%', '26.46', '28.62', '4,143', '3.5', 'not AI', 'SalesBondhu']
const MAX_BYTES = 10 * 1024 * 1024

/** The deck as a whole: twelve slides, topic order, a source line on slides 2 to 11. */
function checkDeck(m, team) {
  const problems = []
  const slides = slideFiles().map(({ n, file }) => ({ n, ...require(file)(m, team) }))
  if (slides.length !== TOTAL) problems.push(`there are ${slides.length} slides; the deck has ${TOTAL}`)
  slides.forEach(({ n, topic, source }) => {
    if (topic !== TOPIC_ORDER[n - 1]) problems.push(`slide ${n}: topic ${topic}, expected ${TOPIC_ORDER[n - 1]}`)
    if (n >= 2 && n <= 11 && !(source || '').trim()) problems.push(`slide ${n}: no source line`)
  })
  return problems
}

/**
 * Every figure that rests on our assumptions, as a pattern to find on a slide: the nine
 * cases, the month-12 results, the bridge steps, the budget, and the assumed inputs that
 * can be told apart from case figures (by their form, or by the words that follow them).
 */
function assumedFigures(m) {
  const figures = new Map()
  const add = (source) => figures.set(source, source)
  const literal = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // Not part of a longer number. Trailing zeros of decimals are optional: "3.50" and "3.5".
  const exact = (s) => add(`(?<![\\d.,])${literal(s).replace(/(\\\.\d*[1-9])(0+)$/, (_, keep, zeros) => keep + '0?'.repeat(zeros.length))}(?!\\d|[.,]\\d)`)

  for (const c of m.cases) {
    exact(num(c.loss))
    exact(count(c.delivered))
  }
  for (const step of m.bridge.filter((s) => s.kind === 'step')) exact(num(Math.abs(step.value)))
  const b = m.budget
  for (const v of [b.ask, b.one_off_total, b.ramp_running, ...b.gates.map((g) => g.total), ...b.one_off.map((r) => r.value)]) exact(num(v))
  const base = m.base
  exact(num(base.running))
  for (const v of [base.contribution_per_order_tk, base.contribution_with_fee_per_order_tk,
    base.contribution_with_fee_per_order_tk - base.contribution_per_order_tk,
    base.running_per_order_tk, base.running_per_order_double_tk]) exact(num(v, 1))
  add(`(?<![\\d.,])${Math.round(base.runway_months_after)}(?![\\d.,%])`)
  add(`(?<![\\d.,])${Math.round(m.cash.late.months)} to ${Math.round(m.cash.even.months)}(?![\\d.,%])`)

  const value = (id) => m.inputs.find((x) => x.id === id).value
  const share = (id) => `${Math.round(value(id) * 100)}%`
  add(`Tk ${value('cod_fee_tk')}(?!\\d|[.,]\\d)`)
  add(`Tk ${value('seller_charge_tk')}(?!\\d|[.,]\\d)`)
  exact(String(value('repeats_per_lost')))
  add(`(?<![\\d.])${literal(String(value('call_attempts')))}(?![\\d%]| points)`)
  add(`(?<![\\d.])${share('fee_leave')}(?= of cash)`)
  add(`(?<![\\d.])${share('first_time_lost')}(?= of first-time)`)
  add(`(?<![\\d.])${share('marketing_cut')}(?= of marketing)`)
  add(`(?<![\\d.,])${value('ml_engineers') + value('data_scientists')} hires`)
  add(`(?<![\\d.])${Math.round(m.checks.dispatch_share_of_failures * 100)}%(?= of failures)`)
  return [...figures.values()]
}

/**
 * Runs inside the page. A figure that rests on an assumption must carry an A tag (A() in
 * lib.cjs), or sit in a chart or table marked data-assumed, whose heading carries one tag
 * for all its values. Headlines carry no tag: the same figure is tagged in the body.
 * A figure given by the case, or worked from it alone, that happens to equal one of ours is
 * marked data-case; one quoted from an outside source, named on the slide, is marked data-outside.
 */
function inspectTags(figures) {
  const problems = []
  for (const section of document.querySelectorAll('section')) {
    const slide = `slide ${section.dataset.slide}`
    if (section.querySelector('.headline .tag')) problems.push(`${slide}: a headline carries an A tag`)
    for (const el of section.querySelectorAll('[data-assumed]')) {
      if (!el.querySelector('.tag')) problems.push(`${slide}: a data-assumed block has no A tag`)
    }
    // The slide's words in reading order, remembering which element each character came from.
    let text = ''
    const owners = []
    let block = null
    const walk = document.createTreeWalker(section, NodeFilter.SHOW_TEXT)
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const el = node.parentElement
      if (el.classList.contains('tag')) continue
      const home = el.closest('p, td, th, li, h1, h2, div, section')
      if (home !== block) {
        text += '|'
        owners.push(el)
        block = home
      }
      for (let i = 0; i < node.textContent.length; i++) {
        text += node.textContent[i] === '\u00a0' ? ' ' : node.textContent[i]
        owners.push(el)
      }
    }
    const tagged = (el) => {
      if (el.closest('[data-assumed]')) return true
      for (let at = el; at !== section; at = at.parentElement) {
        if (at.classList.contains('nw') && at.querySelector(':scope > .tag')) return true
      }
      return false
    }
    for (const source of figures) {
      let inHeadline = null
      let inBody = false
      for (const match of text.matchAll(new RegExp(source, 'g'))) {
        const el = owners[match.index]
        if (el.closest('[data-case], [data-outside]')) continue
        if (el.closest('.headline')) inHeadline = match[0]
        else if (tagged(el)) inBody = true
        else problems.push(`${slide}: "${match[0]}" rests on an assumption and has no A tag (near "${text.slice(Math.max(0, match.index - 30), match.index + 20)}")`)
      }
      if (inHeadline && !inBody) problems.push(`${slide}: headline figure "${inHeadline}" is not tagged in the body`)
    }
  }
  return [...new Set(problems)]
}

function checkPdf(pdf, expected) {
  const problems = []
  const pages = Number(/^Pages:\s+(\d+)/m.exec(run('pdfinfo', [pdf]))[1])
  if (pages !== expected) problems.push(`PDF has ${pages} pages but there are ${expected} slides`)
  if (pages > TOTAL) problems.push(`PDF has ${pages} pages; the limit is ${TOTAL}`)

  for (const line of run('pdfinfo', ['-f', '1', '-l', String(pages), pdf]).split('\n')) {
    const size = /^Page\s+(\d+) size:\s+([\d.]+) x ([\d.]+) pts/.exec(line)
    if (size && !(Math.abs(size[2] - 960) < 0.5 && Math.abs(size[3] - 540) < 0.5)) {
      problems.push(`page ${size[1]} is ${size[2]} x ${size[3]} pt, not 960 x 540`)
    }
  }

  // pdffonts columns: name, type, encoding, emb, sub, uni, object ID
  const fonts = run('pdffonts', [pdf]).split('\n').slice(2).filter(Boolean)
  if (!fonts.length) problems.push('PDF embeds no fonts')
  for (const line of fonts) {
    const name = line.split(/\s+/)[0]
    if (!/Archivo|AnekBangla/.test(name)) problems.push(`foreign font in PDF: ${name}`)
    if (/\bType 3\b/.test(line)) problems.push(`Type 3 font in PDF: ${name}`)
    if (!/\syes\s+(yes|no)\s+(yes|no)\s+\d+\s+\d+\s*$/.test(line)) problems.push(`font not embedded: ${name}`)
  }

  if (fs.statSync(pdf).size >= MAX_BYTES) problems.push(`PDF is ${fs.statSync(pdf).size} bytes; keep it under 10 MB`)

  // Content order, so rotated stamps and columns do not split words.
  const text = run('pdftotext', ['-raw', pdf, '-']).replace(/[\u00a0\s]+/g, ' ')
  for (const bad of ['undefined', 'NaN', 'null', '[object', '\u2014']) {
    if (text.includes(bad)) problems.push(`PDF text contains "${bad}"`)
  }
  for (const needed of MUST_SAY) {
    if (!text.includes(needed)) problems.push(`PDF text never says "${needed}"`)
  }
  return problems
}

/** Runs inside the page: geometry, type size, headline length and contrast. */
function inspect() {
  const problems = []
  const sections = [...document.querySelectorAll('section')]
  const box = (el) => el.getBoundingClientRect()
  const outside = (r, p, tol) => r.left < p.left - tol || r.top < p.top - tol || r.right > p.right + tol || r.bottom > p.bottom + tol
  const name = (el) => {
    const cls = typeof el.className === 'string' ? el.className : el.className.baseVal
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
    return `<${el.tagName.toLowerCase()}${cls ? '.' + cls.trim().split(/\s+/).join('.') : ''}>${text ? ` "${text}"` : ''}`
  }
  const rgba = (value) => {
    const n = (value.match(/[\d.]+/g) || []).map(Number)
    return n.length >= 3 ? [n[0], n[1], n[2], n.length > 3 ? n[3] : 1] : null
  }
  const luminance = ([r, g, b]) => {
    const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * x + 0.7152 * y + 0.0722 * z
  }
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }
  const SHAPES = ['rect', 'circle', 'ellipse', 'path', 'polygon']

  for (const section of sections) {
    const slide = `slide ${section.dataset.slide}`
    section.scrollIntoView()
    const frame = box(section)

    // 1. Nothing leaves its slide or its parent, and no box clips its own text.
    for (const el of section.querySelectorAll('*')) {
      const r = box(el)
      if (!r.width && !r.height) continue
      if (outside(r, frame, 0.5)) problems.push(`${slide}: ${name(el)} leaves the slide`)
      // An inline box is the font's full height, which may exceed a tight line. Skip it (and <br>);
      // text that runs out of a block is caught by the block's scroll size below.
      if (el.tagName === 'BR' || getComputedStyle(el).display === 'inline') continue
      let parent = el.parentElement
      while (parent !== section && getComputedStyle(parent).display === 'inline') parent = parent.parentElement
      if (parent !== section && outside(r, box(parent), 1.5)) problems.push(`${slide}: ${name(el)} overflows ${name(parent)}`)
      if (el instanceof HTMLElement && el.clientWidth) {
        // Tight display type has ascenders and descenders outside its line box.
        const slack = Math.max(2, parseFloat(getComputedStyle(el).fontSize) * 0.2)
        if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + slack) {
          problems.push(`${slide}: ${name(el)} has content larger than its box`)
        }
      }
    }

    // Text runs. A rubber stamp counts as one block, because it is rotated.
    const texts = []
    const walk = document.createTreeWalker(section, NodeFilter.SHOW_TEXT)
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (!node.textContent.trim()) continue
      const el = node.parentElement
      const range = document.createRange()
      range.selectNodeContents(node)
      const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0)
      texts.push({ node, el, rects, group: el.closest('.stamp') || node })
    }

    // 2. No two text blocks overlap (line boxes trimmed to the letters).
    const boxes = []
    for (const t of texts) {
      const rects = t.group === t.node ? t.rects : [box(t.group)]
      for (const r of rects) boxes.push({ group: t.group, el: t.el, left: r.left, right: r.right, top: r.top + r.height * 0.14, bottom: r.bottom - r.height * 0.14 })
    }
    const meet = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        if (boxes[i].group !== boxes[j].group && meet(boxes[i], boxes[j])) problems.push(`${slide}: text overlaps: ${name(boxes[i].el)} and ${name(boxes[j].el)}`)
      }
    }
    // ... and no label touches a chart mark or reference line.
    for (const mark of section.querySelectorAll('[data-mark]')) {
      const r = box(mark)
      const pad = (parseFloat(getComputedStyle(mark).strokeWidth) || 0) / 2
      const m = { left: r.left - pad, right: r.right + pad, top: r.top - pad, bottom: r.bottom + pad }
      for (const b of boxes) if (meet(b, m)) problems.push(`${slide}: ${name(b.el)} sits on a chart mark`)
    }

    // 3. Type size and contrast.
    for (const t of texts) {
      const style = getComputedStyle(t.el)
      const size = parseFloat(style.fontSize)
      if (size < 13) problems.push(`${slide}: ${size}px text in ${name(t.el)}`)
      const ink = rgba(style.color)
      for (const r of t.rects) {
        for (const fx of [0.08, 0.5, 0.92]) {
          const under = document.elementsFromPoint(r.left + r.width * fx, r.top + r.height / 2)
          let paper = [255, 255, 255]
          for (const el of under) {
            const s = getComputedStyle(el)
            const fill = el instanceof SVGElement && SHAPES.includes(el.tagName) && s.fill !== 'none' ? rgba(s.fill) : null
            const bg = fill || (el instanceof HTMLElement ? rgba(s.backgroundColor) : null)
            if (bg && bg[3] > 0) {
              paper = bg
              break
            }
          }
          const ratio = contrast(ink, paper)
          if (ratio < 4.5) problems.push(`${slide}: contrast ${ratio.toFixed(2)} in ${name(t.el)}`)
        }
      }
    }

    // 4. Headlines take at most two lines.
    for (const h of section.querySelectorAll('.headline')) {
      const lines = Math.round(box(h).height / parseFloat(getComputedStyle(h).lineHeight))
      if (lines > 2) problems.push(`${slide}: headline runs to ${lines} lines`)
    }
  }
  for (const face of document.fonts) if (face.status !== 'loaded') problems.push(`font not loaded: ${face.family} ${face.weight}`)
  return [...new Set(problems)]
}

async function main(pdf) {
  const slides = slideFiles().length
  if (!slides) return ['no slides in deck/slides']
  const m = readJson('finance/out/model.json')
  const problems = checkDeck(m, readJson('team.json'))
  if (!pdf || !fs.existsSync(pdf)) problems.push(`PDF not found: ${pdf}`)
  else problems.push(...checkPdf(pdf, slides))

  const browser = await chromium.launch()
  try {
    const page = await open(browser)
    problems.push(...missingGlyphs(await textRuns(page)))
    problems.push(...(await page.evaluate(inspect)))
    problems.push(...(await page.evaluate(inspectTags, assumedFigures(m))))
  } finally {
    await browser.close()
  }
  return problems
}

main(process.argv[2])
  .then((problems) => {
    if (problems.length) {
      console.error(`${problems.length} problem(s):\n  ${problems.join('\n  ')}`)
      process.exit(1)
    }
    console.log(`check passed: ${slideFiles().length} slides`)
  })
  .catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
