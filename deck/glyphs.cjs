// Which characters each deck font can draw, read from the woff2 files themselves.
// Chromium silently borrows a system font (or draws an empty box) for a missing
// character, so the build asks the fonts directly and fails instead.
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const FONT_DIR = path.join(__dirname, 'fonts')

// The only faces the deck loads. theme.css declares the same four.
const FACES = [
  { family: 'Archivo', weight: 400, file: 'archivo-latin-400-normal.woff2' },
  { family: 'Archivo', weight: 600, file: 'archivo-latin-600-normal.woff2' },
  { family: 'Archivo Narrow', weight: 700, file: 'archivo-narrow-latin-700-normal.woff2' },
  { family: 'Anek Bangla', weight: 500, file: 'anek-bangla-bengali-500-normal.woff2',
    ranges: [[0x0964, 0x0965], [0x0980, 0x09ff], [0x200c, 0x200d]] },
]

function base128(buf, pos) {
  let value = 0
  for (let i = 0; i < 5; i++) {
    const byte = buf[pos++]
    value = value * 128 + (byte & 0x7f)
    if (!(byte & 0x80)) return [value, pos]
  }
  throw new Error('bad UIntBase128 in woff2')
}

// woff2 packs all tables into one brotli stream; cmap (known tag 0) is never transformed.
function cmapTable(buf) {
  if (buf.toString('latin1', 0, 4) !== 'wOF2') throw new Error('not a woff2 file')
  const numTables = buf.readUInt16BE(12)
  const compressedSize = buf.readUInt32BE(20)
  let pos = 48
  const tables = []
  for (let i = 0; i < numTables; i++) {
    const flags = buf[pos++]
    const tag = flags & 0x3f
    const version = flags >> 6
    if (tag === 63) pos += 4
    let length
    ;[length, pos] = base128(buf, pos)
    const transformed = tag === 10 || tag === 11 ? version !== 3 : version !== 0
    if (transformed) [length, pos] = base128(buf, pos)
    tables.push({ tag, length })
  }
  const data = zlib.brotliDecompressSync(buf.subarray(pos, pos + compressedSize))
  let offset = 0
  for (const t of tables) {
    if (t.tag === 0) return data.subarray(offset, offset + t.length)
    offset += t.length
  }
  throw new Error('no cmap table')
}

function codepoints(cmap) {
  const found = new Set()
  const count = cmap.readUInt16BE(2)
  for (let i = 0; i < count; i++) {
    const platform = cmap.readUInt16BE(4 + i * 8)
    const sub = cmap.readUInt32BE(8 + i * 8)
    if (platform !== 0 && platform !== 3) continue
    const format = cmap.readUInt16BE(sub)
    if (format === 4) {
      const segments = cmap.readUInt16BE(sub + 6) / 2
      const ends = sub + 14
      const starts = ends + segments * 2 + 2
      const deltas = starts + segments * 2
      const offsets = deltas + segments * 2
      for (let s = 0; s < segments; s++) {
        const start = cmap.readUInt16BE(starts + s * 2)
        const end = cmap.readUInt16BE(ends + s * 2)
        const delta = cmap.readUInt16BE(deltas + s * 2)
        const rangeOffset = cmap.readUInt16BE(offsets + s * 2)
        for (let c = start; c <= end && c !== 0xffff; c++) {
          let glyph
          if (rangeOffset === 0) glyph = (c + delta) & 0xffff
          else {
            glyph = cmap.readUInt16BE(offsets + s * 2 + rangeOffset + (c - start) * 2)
            if (glyph) glyph = (glyph + delta) & 0xffff
          }
          if (glyph) found.add(c)
        }
      }
    } else if (format === 12) {
      const groups = cmap.readUInt32BE(sub + 12)
      for (let g = 0; g < groups; g++) {
        const at = sub + 16 + g * 12
        for (let c = cmap.readUInt32BE(at); c <= cmap.readUInt32BE(at + 4); c++) found.add(c)
      }
    }
  }
  return found
}

let cache
function faces() {
  if (!cache) {
    cache = FACES.map((f) => {
      let set = codepoints(cmapTable(fs.readFileSync(path.join(FONT_DIR, f.file))))
      if (f.ranges) set = new Set([...set].filter((c) => f.ranges.some(([a, b]) => c >= a && c <= b)))
      return { ...f, set }
    })
  }
  return cache
}

// runs: [{ text, families, weight, slide }] as found on the page. Returns one line per problem.
// A character is fine if some family in the element's font stack has it. The first family
// must also be loaded at the asked weight, or the browser substitutes another weight.
function missingGlyphs(runs) {
  const problems = new Set()
  const all = faces()
  for (const { text, families, weight, slide } of runs) {
    const sample = text.trim().slice(0, 40)
    if (!all.some((f) => f.family === families[0] && f.weight === weight)) {
      problems.add(`slide ${slide}: ${families[0]} ${weight} is not a loaded face (text "${sample}")`)
    }
    for (const ch of text) {
      if (/[\n\r\t]/.test(ch)) continue
      const c = ch.codePointAt(0)
      if (all.some((f) => families.includes(f.family) && f.set.has(c))) continue
      const hex = `U+${c.toString(16).toUpperCase().padStart(4, '0')}`
      problems.add(`slide ${slide}: ${hex} "${ch}" is in no font of ${families.join(', ')} (text "${sample}")`)
    }
  }
  return [...problems]
}

module.exports = { FACES, FONT_DIR, faces, missingGlyphs }
