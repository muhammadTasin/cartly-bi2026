// Copies the engine's synthetic data and the finance model into public/data.
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const at = (path) => fileURLToPath(new URL(path, import.meta.url))
const out = at('../public/data/')
mkdirSync(out, { recursive: true })

const engine = at('../../engine/out/')
const files = readdirSync(engine).filter((name) => name.endsWith('.json'))
for (const name of files) copyFileSync(engine + name, out + name)
copyFileSync(at('../../finance/out/model.json'), out + 'model.json')

console.log(`copied ${files.length + 1} data files to public/data`)
