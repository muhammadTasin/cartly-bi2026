// NODE_PATH=$(npm root -g) node deck/build.cjs out.pdf
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')
const { frame, esc } = require('./lib.cjs')
const { FONT_DIR, missingGlyphs } = require('./glyphs.cjs')

const ROOT = path.join(__dirname, '..')
const SLIDES = path.join(__dirname, 'slides')
const TOTAL = 12

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'))

/** Slides present, in order: deck/slides/NN.cjs is slide NN. */
const slideFiles = () =>
  (fs.existsSync(SLIDES) ? fs.readdirSync(SLIDES) : [])
    .filter((f) => /^\d\d\.cjs$/.test(f))
    .sort()
    .map((f) => ({ n: Number(f.slice(0, 2)), file: path.join(SLIDES, f) }))

/** The whole deck as one self-contained HTML document, fonts inlined. */
function html() {
  const m = readJson('finance/out/model.json')
  const team = readJson('team.json')
  const css = fs.readFileSync(path.join(__dirname, 'theme.css'), 'utf8').replace(/url\('fonts\/([^']+)'\)/g, (_, file) =>
    `url(data:font/woff2;base64,${fs.readFileSync(path.join(FONT_DIR, file)).toString('base64')})`)
  const sections = slideFiles().map(({ n, file }) => frame(require(file)(m, team), n, TOTAL))
  const title = `Cartly Order Trust Engine${team.team_name ? `, by ${team.team_name}` : ''}`
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>${css}</style></head><body>${sections.join('\n')}</body></html>`
}

/** Opens the deck in Chromium with every font loaded before anything is measured or printed. */
async function open(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  await page.setContent(html(), { waitUntil: 'load' })
  await page.evaluate(async () => {
    await Promise.all([...document.fonts].map((f) => f.load()))
    await document.fonts.ready
  })
  return page
}

/** Every piece of text on the page with the font stack it asks for. */
const textRuns = (page) =>
  page.evaluate(() => {
    const runs = []
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const el = node.parentElement
      const section = el.closest('section')
      if (!section || !node.textContent.trim()) continue
      const style = getComputedStyle(el)
      runs.push({
        text: node.textContent,
        families: style.fontFamily.split(',').map((f) => f.trim().replace(/^["']|["']$/g, '')),
        weight: Number(style.fontWeight),
        slide: Number(section.dataset.slide),
      })
    }
    return runs
  })

async function build(out) {
  if (!out) throw new Error('usage: node deck/build.cjs out.pdf')
  const browser = await chromium.launch()
  try {
    const page = await open(browser)
    const missing = missingGlyphs(await textRuns(page))
    if (missing.length) throw new Error(`the deck fonts cannot draw this:\n  ${missing.join('\n  ')}`)
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true })
    await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true })
    console.log(`built ${out}: ${slideFiles().length} slides`)
  } finally {
    await browser.close()
  }
}

module.exports = { slideFiles, html, open, textRuns, build, TOTAL }

if (require.main === module) {
  build(process.argv[2]).catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}
