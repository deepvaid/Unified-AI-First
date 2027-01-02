// Draws the sample partners' pictures into public/partners/: node scripts/partner-pictures/render.mjs [name …]
// Names are app ids (1012, 1012-2), stores (ashgrove-interiors), themes (quayside) or `faces`. Logos are written every time.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { CSS, LOGOS, SCENES } from './scenes.mjs'
import { COMPANY_LOGOS, FACES, FONTS, STORES, STORES_CSS, THEMES } from './stores.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const root = path.join(here, '../../public')
const folder = (name) => { const to = path.join(root, 'partners', name); fs.mkdirSync(to, { recursive: true }); return to }
const [apps, stores, themes, faces, companies] = ['apps', 'stores', 'themes', 'faces', 'companies'].map(folder)

const source = (photo) => `data:image/jpeg;base64,${fs.readFileSync(path.join(photo.startsWith('/') ? root : here, photo)).toString('base64')}`
const inlined = (html) => html.replace(/url\('((?:\/storefront|photos)\/[^']+)'\)/g, (_, photo) => `url('${source(photo)}')`)
const sheet = ['Inter:wght@400..700', 'Newsreader:wght@400..700', ...FONTS.split('|')].map((family) => `family=${family}`).join('&')
const page = (html) => `<!doctype html><link href="https://fonts.googleapis.com/css2?${sheet}&display=block" rel="stylesheet"><style>${CSS}${STORES_CSS}</style>${inlined(html)}`

/** A point of a photo, in the middle of the square. */
const face = ([photo, x, y, zoom]) => `<div style="position:absolute;width:160px;height:160px"><img style="position:absolute;left:50%;top:50%;width:${zoom}%;transform:translate(-${x}%,-${y}%)" src="${source(`${photo.startsWith('/') ? '' : 'photos/'}${photo}.jpg`)}"></div>`
const all = [
  ...Object.entries(SCENES).map(([name, html]) => ({ name, html, to: apps })),
  ...Object.entries(STORES).map(([name, html]) => ({ name, html, to: stores })),
  ...Object.entries(THEMES).map(([name, html]) => ({ name, html, to: themes })),
  ...Object.entries(FACES).map(([name, crop]) => ({ name, html: face(crop), to: faces, square: true })),
]
const asked = process.argv.slice(2)
const jobs = all.filter((job) => !asked.length || asked.includes(job.square ? 'faces' : job.name))

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const wide = await browser.newContext({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 2.5 })
const square = await browser.newContext({ viewport: { width: 160, height: 160 } })
const draw = async (job) => {
  const tab = await (job.square ? square : wide).newPage()
  await tab.setContent(page(job.html), { waitUntil: 'networkidle' })
  await tab.evaluate(() => document.fonts.ready)
  if (!job.square && !await tab.evaluate(() => document.fonts.check('17px Inter'))) throw new Error('Inter did not load')
  await tab.screenshot({ path: path.join(job.to, `${job.name}.jpg`), type: 'jpeg', quality: 80 })
  await tab.close()
}
const queue = [...jobs]
await Promise.all(Array.from({ length: 8 }, async () => { for (let job; (job = queue.shift());) await draw(job) }))
await browser.close()

const write = (logos, to) => Object.entries(logos).forEach(([name, [colour, shape]]) => fs.writeFileSync(path.join(to, `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${colour}"/>${shape}</svg>\n`))
write(LOGOS, apps)
write(COMPANY_LOGOS, companies)
console.log(`${jobs.length} pictures, ${Object.keys(LOGOS).length + Object.keys(COMPANY_LOGOS).length} logos`)
