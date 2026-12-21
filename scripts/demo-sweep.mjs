/**
 * Demo sweep: `npm run demo:sweep` (the dev server must be running; `-- --base=http://localhost:5173`
 * names it, `-- --only=campaigns` keeps the pages whose path has that text).
 *
 * Use --details for only the seeded pages (output/demo-details, ignores --only). Returns a nonzero status if a sample fails.
 * Opens every page of the app a presenter can reach on the demo account and writes down what a
 * prospect would notice: a link that lands somewhere else, an error, "NaN" or "prototype" on
 * screen, content cut off at a laptop width, a figure that is different after a refresh. It does
 * not judge design. Run it before a demo and after any change to the sample data.
 *
 * Pages come from the app's own router (so a new page is covered the day it is added), with the
 * sample ids below, plus one detail page for every list whose rows are links. Internal pages
 * (templates gallery, chart lab, deck, trial lab) are left out.
 *
 * Output: output/demo-sweep/report.json, one screenshot per page, and a summary on the console.
 * Needs: Google Chrome (QA_BROWSER_CHANNEL picks another browser).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { detailSamples } from './detail-samples.mjs'
import { launchPage } from './qa-lib.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DETAILS = process.argv.includes('--details')
const OUT = path.join(ROOT, DETAILS ? 'output/demo-details' : 'output/demo-sweep')
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const BASE = arg('base') ?? 'http://localhost:5173'
const ONLY = arg('only')
const ACCOUNT = '2000290'
const HOME = `/accounts/${ACCOUNT}/dashboard`

/** Pages a prospect is never shown. */
const INTERNAL = /\/(design-system|showcase|wow|deck|reel|chart-lab|dashboard-lab|dashboard-shadcn|dashboard-evil|dashboard-gradient|templates|trial-lab|signup-legacy|current)(\/|$)/
/** Random or clock-driven on purpose, so a refresh is allowed to change them. */
const LIVE = /\/(live_view|da-vinci\/experience)(\/|$)/

/** A record that exists in the sample data, per route parameter. `null`: wait for a list to link to one. */
function sampleParam(name, routePath) {
  switch (name) {
    case 'accountId': return ACCOUNT
    case 'channelId': return routePath.includes('/locations') ? 'pos-store' : 'neelam-store'
    case 'locationId': return 'loc-bondi'
    case 'dashboardId': return `${ACCOUNT}-home`
    case 'productId': return '1000'
    case 'id': return routePath.includes('/tickets/') ? '1526' : routePath.includes('/chatbot/') ? null : '1'
    default: return null
  }
}

fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true })

const { browser, page } = await launchPage()
page.setDefaultTimeout(20000)

/** What the browser reported while the current page was open. */
let heard = []
page.on('console', (message) => {
  const text = message.text()
  if (message.type() === 'error' || text.includes('[Vue warn]')) heard.push(text.slice(0, 300))
})
page.on('pageerror', (error) => heard.push(`uncaught: ${String(error.message).slice(0, 300)}`))
page.on('response', (response) => {
  if (response.status() >= 400 && response.url().startsWith(BASE)) heard.push(`${response.status()} ${response.url().slice(BASE.length)}`)
})

async function open(url, sample) {
  if (sample) {
    await page.goto(BASE + url, { waitUntil: 'domcontentloaded' })
    // Editors often show the record name only inside an input. A heading
    // alone can be a fallback list, an empty editor or a "not found" page.
    await page.waitForFunction(({ path, expected }) => {
      if (location.pathname !== path) return false
      const main = document.querySelector('main') ?? document.body
      return main.innerText.includes(expected) || [...main.querySelectorAll('input,textarea')]
        .some(field => field.getClientRects().length && field.value === expected)
    }, { path: url, expected: sample.expected }, { timeout: 15000 })
    await page.waitForTimeout(500)
    return
  }
  await page.goto(BASE + url, { waitUntil: 'load' })
  await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {})
  await page.waitForTimeout(700)
  // A dashboard goes on drawing its charts for a few seconds after the network is quiet, and a chart's
  // axis labels are figures: wait until the page's text has stopped changing (10 seconds at most), or a
  // page read mid-draw is reported as "figures differ after a refresh".
  let before = ''
  for (let tries = 0; tries < 20; tries++) {
    const now = await page.evaluate(() => (document.querySelector('main') ?? document.body).innerText).catch(() => '')
    if (now && now === before) break
    before = now
    await page.waitForTimeout(500)
  }
}

/** In the page: every route with a screen of its own, as a path with the sample ids filled in. */
function listRoutes() {
  const router = document.querySelector('#app').__vue_app__.config.globalProperties.$router
  return router.getRoutes()
    .filter((route) => route.components?.default && !route.redirect && !route.path.includes('pathMatch'))
    .map((route) => ({ name: String(route.name ?? ''), path: route.path }))
}

/** In the page: what is on screen. */
function inspect() {
  const router = document.querySelector('#app').__vue_app__.config.globalProperties.$router
  const main = document.querySelector('main') ?? document.body
  const text = main.innerText
  const around = (match) => text.slice(Math.max(0, match.index - 40), match.index + 60).replace(/\s+/g, ' ').trim()
  const words = { NaN: /\bNaN\b/, undefined: /\bundefined\b/, 'Invalid Date': /Invalid Date/, '[object Object]': /\[object Object\]/, lorem: /lorem/i, prototype: /prototype/i, 'coming soon': /coming soon/i }
  const said = {}
  for (const [label, pattern] of Object.entries(words)) {
    const match = text.match(pattern)
    if (match) said[label] = around(match)
  }
  const width = window.innerWidth
  /** Content past the right edge: 'spill' scrolls the page sideways, 'cut' is clipped with no way to reach it. */
  const past = []
  for (const el of main.querySelectorAll('*')) {
    if (past.length >= 3) break
    const box = el.getBoundingClientRect()
    if (!box.width || !box.height || box.left >= width || box.right <= width + 2) continue
    let kind = 'spill'
    for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const overflow = getComputedStyle(parent).overflowX
      if (overflow === 'auto' || overflow === 'scroll') { kind = null; break }
      if (overflow === 'hidden' || overflow === 'clip') { kind = 'cut'; break }
    }
    if (kind && !el.querySelector('*')) past.push(`${kind}: <${el.tagName.toLowerCase()} class="${String(el.className).slice(0, 60)}"> "${(el.textContent ?? '').trim().slice(0, 30)}"`)
  }
  const links = [...new Set([...main.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')))]
  return {
    path: location.pathname,
    title: document.title,
    heading: (main.querySelector('h1, h2')?.textContent ?? '').trim().slice(0, 80),
    empty: text.trim().length < 40,
    said,
    testNames: [...new Set([...text.matchAll(/[^\n]*\b(test\w*|lorem|tmp|asdf|qwerty)\b[^\n]*/gi)].map((m) => m[0].trim().slice(0, 70)))].slice(0, 8),
    // "Updated 37m ago" is a clock: it ticks between two loads without any figure having changed.
    figures: (text.replace(/\b\d+\s?(?:s|sec|m|min|h|hr|d)\s+ago\b/g, '').match(/[$€£]?\d[\d,]*(\.\d+)?%?/g) ?? []).join(' '),
    lines: text.split('\n').filter((line) => /\d/.test(line) && !/\b\d+\s?(?:s|sec|m|min|h|hr|d)\s+ago\b/.test(line)),
    past,
    pageScrollsSideways: document.scrollingElement.scrollWidth > width + 2,
    greyCents: [...main.querySelectorAll('.mp-money__cents')].filter((el) => /^\.?00$/.test(el.textContent.trim())).length,
    // Static pages (the marketing site, Storybook) are served beside the app, not by its router.
    links: links.filter((href) => !/^\/(main-landing|storybook|api)\//.test(href)).map((href) => ({ href, route: String(router.resolve(href).name ?? ''), dead: router.resolve(href).matched.at(-1)?.path.startsWith('/:pathMatch') ?? true })),
  }
}

await open(HOME)
const routes = await page.evaluate(listRoutes)
const queue = []
const needsRecord = []
const seenNames = new Set()
for (const route of routes) {
  if (INTERNAL.test(route.path) || route.path.includes('/storefront/')) continue
  let missing = null
  const url = route.path.replace(/\/:(\w+)(\([^)]*\))?([?*+]?)/g, (_, name, _pattern, modifier) => {
    const value = detailSamples[route.name]?.params[name] ?? sampleParam(name, route.path)
    // An optional part with no sample record is left off: the page opens without it.
    if (value === null && modifier === '?') return ''
    if (value === null) missing = name
    return `/${value ?? ''}`
  })
  if (missing) needsRecord.push(route)
  else if (!queue.some((entry) => entry.url === url)) { queue.push({ url, name: route.name, from: 'router' }); seenNames.add(route.name) }
}

// Seed only this test browser. M11 supplies a transaction, payout and dispute
// from one ledger. Load it once, never on the refresh being checked.
const pages = []
let ledgerReady = false
for (let i = 0; i < queue.length; i++) {
  const entry = queue[i]
  const sample = detailSamples[entry.name]
  if (DETAILS && !sample) continue
  if (!DETAILS && ONLY && !entry.url.includes(ONLY)) continue
  heard = []
  let seen
  try {
    if (sample && entry.name.startsWith('Maropay') && !ledgerReady) {
      await page.goto(BASE + '/accounts/' + ACCOUNT + '/maropay/transactions?maropay=m11', { waitUntil: 'domcontentloaded' })
      await page.waitForURL(url => !url.searchParams.has('maropay'), { waitUntil: 'domcontentloaded' })
      ledgerReady = true
    }
    await open(entry.url, sample)
    seen = await page.evaluate(inspect)
  } catch (error) {
    if (sample) console.error(`Sample ${entry.name} expected “${sample.expected}” at ${entry.url}, reached ${page.url()}`)
    pages.push({ ...entry, failed: String(error.message).slice(0, 200) })
    continue
  }
  const noise = heard
  const shot = `${String(i).padStart(3, '0')}-${(entry.name || 'page').replace(/[^a-z0-9]+/gi, '-')}.jpg`
  await page.screenshot({ path: path.join(OUT, 'shots', shot), type: 'jpeg', quality: 60 }).catch(() => {})
  let changedOnReload = false
  if (!LIVE.test(entry.url)) {
    try {
      await open(entry.url, sample)
      const again = await page.evaluate(inspect)
      if (again.figures !== seen.figures) {
        // Say what changed: the first few lines with a figure that read differently on the two loads.
        const was = seen.lines, now = again.lines
        const pairs = []
        for (let k = 0; k < Math.max(was.length, now.length) && pairs.length < 3; k++) {
          if (was[k] !== now[k]) pairs.push(`“${(was[k] ?? '').slice(0, 50)}” → “${(now[k] ?? '').slice(0, 50)}”`)
        }
        changedOnReload = pairs.join(' · ') || true
      }
    } catch (error) {
      if (sample) noise.push('Sample failed to reload: ' + error.message.slice(0, 150))
    }
  }
  // A list's rows lead to detail pages the router could not name an id for.
  for (const link of seen.links) {
    if (link.dead || !link.route || seenNames.has(link.route) || INTERNAL.test(link.href) || link.href.includes('/storefront/')) continue
    seenNames.add(link.route)
    queue.push({ url: link.href.split('#')[0], name: link.route, from: entry.url })
  }
  const { links, figures, lines, ...rest } = seen
  pages.push({
    ...entry, ...rest, shot,
    landedElsewhere: seen.path !== entry.url.split('?')[0] ? seen.path : null,
    deadLinks: links.filter((link) => link.dead).map((link) => link.href),
    changedOnReload,
    errors: [...new Set(noise)].slice(0, 8),
  })
  process.stdout.write(`\r${pages.length} pages`)
}
await browser.close()

if (DETAILS) {
  const missing = Object.keys(detailSamples).filter(name => !pages.some(p => p.name === name))
  if (missing.length) console.error('Missing detail routes:', missing)
  if (missing.length || pages.some(p => p.failed || p.empty || p.landedElsewhere || p.deadLinks?.length ||
      ['NaN', 'undefined', 'Invalid Date', '[object Object]'].some(key => p.said?.[key]) ||
      p.errors?.length)) process.exitCode = 1
}
const notVisited = DETAILS ? [] : needsRecord.filter((route) => !seenNames.has(route.name)).map((route) => route.path)
fs.writeFileSync(path.join(OUT, 'report.json'), `${JSON.stringify({ base: BASE, when: new Date().toISOString(), pages, notVisited }, null, 2)}\n`)

const flag = (label, test, detail = () => '') => {
  const hits = pages.filter(test)
  console.log(`\n${label}: ${hits.length}`)
  for (const hit of hits) console.log(`  ${hit.url}${detail(hit) ? `  ${detail(hit)}` : ''}`)
}
console.log(`\n\n${pages.length} pages opened on ${BASE}`)
flag('Did not load', (p) => p.failed, (p) => p.failed)
flag('Landed on another page', (p) => p.landedElsewhere, (p) => `→ ${p.landedElsewhere}`)
flag('Errors or Vue warnings', (p) => p.errors?.length, (p) => p.errors[0])
flag('Nothing on the page', (p) => p.empty)
flag('Words that should not be on screen', (p) => p.said && Object.keys(p.said).length, (p) => Object.entries(p.said).map(([k, v]) => `${k}: “${v}”`).join(' | '))
flag('Names that read as test data', (p) => p.testNames?.length, (p) => p.testNames.join(' · '))
flag('Content past the right edge at 1280 wide', (p) => p.past?.length || p.pageScrollsSideways, (p) => (p.past ?? []).join(' | '))
flag('A small grey ".00"', (p) => p.greyCents, (p) => `${p.greyCents}`)
flag('Figures differ after a refresh', (p) => p.changedOnReload, (p) => (p.changedOnReload === true ? '' : p.changedOnReload))
flag('Links to pages that do not exist', (p) => p.deadLinks?.length, (p) => p.deadLinks.join(', '))
if (!DETAILS) console.log(`\nNot opened (no sample record and no list links to one): ${notVisited.length}`)
for (const route of notVisited) console.log(`  ${route}`)
