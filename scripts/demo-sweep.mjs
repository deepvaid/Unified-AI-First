/**
 * Demo sweep: `npm run demo:sweep` (the dev server must be running; `-- --base=http://localhost:5173`
 * names it, `-- --only=campaigns` keeps the pages whose path has that text).
 *
 *   --build                   builds the app with Vue's warnings on and sweeps that copy, so no server
 *                             is needed and editing the source cannot disturb the run
 *   --full                    light and dark at 375, 768 and 1440 wide (one run is light at 1280)
 *   --themes= --widths=       the same, picked by hand: --themes=dark --widths=375,768
 *   --at-once=8               how many pages are open at a time
 *   --out=output/x            where the report goes (default output/demo-sweep)
 *   --compare=x/report.json   lists only what that saved run did not have; exits 1 if there is any
 *   --details                 only the seeded detail pages (output/demo-details, ignores --only);
 *                             exits 1 if a sample fails
 *
 * Opens every page of the app a presenter can reach on the demo account, and every demo store's
 * storefront, and writes down what a prospect would notice: a link that lands somewhere else, an
 * error, "NaN" or "prototype" on screen, content cut off, a figure that is different after a refresh.
 * It does not judge design. Run it before a demo and after any change to the sample data.
 *
 * Pages come from the app's own router (so a new page is covered the day it is added), with the
 * sample ids below, plus one detail page for every list whose rows are links. Internal pages
 * (templates gallery, chart lab, deck, trial lab) are left out. Every page starts with empty browser
 * storage, so what one page saves cannot change what the next one shows.
 *
 * Output: report.json, one screenshot per page, and a summary on the console.
 * Needs: Google Chrome (QA_BROWSER_CHANNEL picks another browser).
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { detailSamples } from './detail-samples.mjs'
import { launchPage } from './qa-lib.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const flagged = (name) => process.argv.includes(`--${name}`)
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const DETAILS = flagged('details')
const OUT = path.resolve(ROOT, arg('out') ?? (DETAILS ? 'output/demo-details' : 'output/demo-sweep'))
// The folder is emptied before a run: never one outside output/.
if (!OUT.startsWith(path.join(ROOT, 'output') + path.sep)) throw new Error('--out must be a folder inside output/')
const COMPARE = arg('compare') && JSON.parse(fs.readFileSync(path.resolve(ROOT, arg('compare')), 'utf8'))
const ONLY = arg('only')
const AT_ONCE = Number(arg('at-once') ?? 8)
const THEMES = (arg('themes') ?? (flagged('full') ? 'light,dark' : 'light')).split(',')
const WIDTHS = (arg('widths') ?? (flagged('full') ? '1440,768,375' : '1280')).split(',').map(Number)
const HEIGHTS = { 375: 812, 768: 1024, 1440: 900 }
const ACCOUNT = '2000290'
const HOME = `/accounts/${ACCOUNT}/dashboard`

/** Pages a prospect is never shown. */
const INTERNAL = /\/(design-system|showcase|wow|deck|reel|chart-lab|dashboard-lab|dashboard-shadcn|dashboard-evil|dashboard-gradient|templates|trial-lab|signup-legacy|current)(\/|$)/
/** Random or clock-driven on purpose (Vitaheal's home page counts down to its campaign's end), so a refresh is allowed to change them. */
const LIVE = /\/(live_view|da-vinci\/experience)(\/|$)|vitaheal-demo\/storefront$/

/** Every store with a storefront, and the pages each one has. Collections, products and content pages are found by their links. */
const STORES = ['neelam-store', 'vitaheal-demo', 'northfold-demo', 'torqline-demo', 'lumos-demo', 'aurora-demo', 'daybloom-demo', 'hallonvik-demo']
const STORE_PAGES = { StorefrontHome: '', StorefrontCart: '/cart-page', StorefrontAccount: '/account', StorefrontCompany: '/account/company', StorefrontCheckout: '/checkout?account=sample', StorefrontSearch: '/search', StorefrontWishlist: '/wishlist', StorefrontQuickOrder: '/quick-order', StorefrontTradeApply: '/trade/apply' }
const storeOf = (url) => url.match(/\/sales_channels\/([^/]+)\/storefront/)?.[1]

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

let server = null
let BASE = arg('base') ?? 'http://localhost:5173'
if (flagged('build')) {
  const built = spawnSync('npx', ['vite', 'build', '--mode', 'development', '--outDir', 'dist-sweep', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, NODE_ENV: 'development' } })
  if (built.status !== 0) process.exit(built.status ?? 1)
  const { preview } = await import('vite')
  server = await preview({ root: ROOT, build: { outDir: 'dist-sweep' }, preview: { port: 5290, host: '127.0.0.1' }, logLevel: 'error' })
  BASE = `http://127.0.0.1:${server.httpServer.address().port}`
}

let browser
async function startBrowser() {
  const started = await launchPage()
  await started.page.context().close()
  browser = started.browser
}
await startBrowser()
/** Chrome sometimes stops answering for good. The first page to notice starts another one; the rest wait for it. */
let renewing = null
async function renewBrowser(stuck) {
  if (browser === stuck) renewing ??= startBrowser().finally(() => { renewing = null })
  await renewing
  stuck.close().catch(() => {})
}
/** Far longer than any page takes. */
const PAGE_LIMIT = 100_000

/** A browser window of one width and theme. Its pages open one after the other, each with empty storage. */
async function openWindow({ width, theme }) {
  const context = await browser.newContext({ viewport: { width, height: HEIGHTS[width] ?? 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  await context.addInitScript((mode) => {
    try { if (!localStorage.getItem('app-theme-mode')) localStorage.setItem('app-theme-mode', mode) } catch { /* about:blank has no storage */ }
  }, theme)
  // Da Vinci's answers and voice cost quota and differ every time; the app has its own answers without them.
  await context.route('**/api/{gemini,tts}', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }))
  const keeper = await context.newPage()
  const cdp = await context.newCDPSession(keeper)
  return {
    browser: context.browser(),
    async tab() {
      await cdp.send('Storage.clearDataForOrigin', { origin: BASE, storageTypes: 'local_storage,indexeddb,service_workers' })
      const page = await context.newPage()
      page.setDefaultTimeout(20000)
      /** What the browser reported while the page was open. */
      const heard = []
      page.on('console', (message) => {
        const text = message.text()
        if (message.type() === 'error' || text.includes('[Vue warn]')) heard.push(text.slice(0, 300))
      })
      page.on('pageerror', (error) => heard.push(`uncaught: ${String(error.message).slice(0, 300)}`))
      page.on('response', (response) => {
        if (response.status() >= 400 && response.url().startsWith(BASE)) heard.push(`${response.status()} ${response.url().slice(BASE.length)}`)
      })
      return { page, heard }
    },
    close: () => context.close(),
  }
}

async function open(page, url, sample) {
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
    testNames: [...new Set([...text.matchAll(/[^\n]*\b(test\d*|lorem|tmp|asdf|qwerty)\b[^\n]*/gi)].map((m) => m[0].trim().slice(0, 70)))].slice(0, 8),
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

const routes = await (async () => {
  const window = await openWindow({ width: 1280, theme: 'light' })
  const { page } = await window.tab()
  await open(page, HOME)
  const list = await page.evaluate(listRoutes)
  await window.close()
  return list
})()
const queue = []
const needsRecord = []
const seenNames = new Set()
for (const route of routes) {
  if (INTERNAL.test(route.path) || route.path.includes('/storefront')) continue
  let missing = null
  const url = route.path.replace(/(\/?):(\w+)(\([^)]*\))?([?*+]?)/g, (_, slash, name, _pattern, modifier) => {
    const value = detailSamples[route.name]?.params[name] ?? sampleParam(name, route.path)
    // An optional part with no sample record is left off: the page opens without it.
    if (value === null && modifier === '?') return ''
    if (value === null) missing = name
    return `${slash}${value ?? ''}`
  })
  if (missing) needsRecord.push(route)
  else if (!queue.some((entry) => entry.url === url)) { queue.push({ url, name: route.name, from: 'router' }); seenNames.add(route.name) }
}
// Today's partner portal: the same routes at an address of their own, without the new pages.
for (const tail of ['', '/themes', '/themes/503', '/referrals', '/accounts', '/team', '/settings', '/docs']) queue.push({ url: `/partners-today${tail}`, name: `Today's portal ${tail || 'Home'}`, from: 'router' })
for (const store of STORES) {
  for (const [name, tail] of Object.entries(STORE_PAGES)) {
    queue.push({ url: `/accounts/${ACCOUNT}/sales_channels/${store}/storefront${tail}`, name, from: 'router' })
    seenNames.add(`${store} ${name}`)
  }
}

/** Opens one page and says what is on it. `reload`: also open it a second time and compare its figures. */
async function visit(window, entry, { width, theme, reload }) {
  const sample = detailSamples[entry.name]
  let page, heard
  try {
    ({ page, heard } = await window.tab())
    if (sample && entry.name.startsWith('Maropay')) {
      // M11 supplies a transaction, payout and dispute from one ledger. Load it once, never on the refresh being checked.
      await page.goto(BASE + '/accounts/' + ACCOUNT + '/maropay/transactions?maropay=m11', { waitUntil: 'domcontentloaded' })
      await page.waitForURL(url => !url.searchParams.has('maropay'), { waitUntil: 'domcontentloaded' })
      heard.length = 0
    }
    await open(page, entry.url, sample)
    const seen = await page.evaluate(inspect)
    const shot = `${entry.url.replace(/[^a-z0-9]+/gi, '-').replace(`-accounts-${ACCOUNT}-`, '').slice(0, 90)}-${width}-${theme}.jpg`
    await page.screenshot({ path: path.join(OUT, 'shots', shot), type: 'jpeg', quality: 60 }).catch(() => {})
    let changedOnReload = false
    if (reload && !LIVE.test(entry.url)) {
      try {
        await open(page, entry.url, sample)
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
        if (sample) heard.push('Sample failed to reload: ' + error.message.slice(0, 150))
      }
    }
    const { links, figures, lines, ...rest } = seen
    return {
      links,
      result: {
        ...entry, width, theme, ...rest, shot,
        landedElsewhere: seen.path !== entry.url.split('?')[0] ? seen.path : null,
        deadLinks: links.filter((link) => link.dead).map((link) => link.href),
        changedOnReload,
        errors: [...new Set(heard)].slice(0, 8),
      },
    }
  } catch (error) {
    if (sample) console.error(`Sample ${entry.name} expected “${sample.expected}” at ${entry.url}, reached ${page?.url()}`)
    return { links: [], result: { ...entry, width, theme, failed: String(error.message).slice(0, 200) } }
  } finally {
    await page?.close().catch(() => {})
  }
}

/** Opens the entries `AT_ONCE` at a time; the answers come back in the entries' own order. */
async function visitAll(entries, look) {
  const answers = new Array(entries.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, entries.length) }, async () => {
    let window = await openWindow(look)
    for (let done = 1; next < entries.length; done++) {
      const i = next++
      // A window's memory only grows (1.6 GB after 30 pages), so it is renewed every 20.
      if (done % 20 === 0) { await window.close().catch(() => {}); window = await openWindow(look).catch(() => window) }
      for (let attempt = 1; ; attempt++) {
        let timer
        const late = new Promise((resolve) => { timer = setTimeout(resolve, PAGE_LIMIT, null) })
        const answer = await Promise.race([visit(window, entries[i], look), late])
        clearTimeout(timer)
        const lost = !answer || /closed|crashed|disconnected/i.test(answer.result.failed ?? '')
        if (!lost || attempt === 3) { answers[i] = answer ?? { links: [], result: { ...entries[i], ...look, failed: 'The browser stopped answering three times' } }; break }
        await renewBrowser(window.browser)
        window = await openWindow(look).catch(() => window)
      }
      process.stdout.write(`\r${++opened} pages`)
    }
    await window.close().catch(() => {})
  }))
  return answers
}

const pages = []
let opened = 0
const started = Date.now()
const wanted = (entry) => (DETAILS ? Boolean(detailSamples[entry.name]) : !ONLY || entry.url.includes(ONLY))
const looks = THEMES.flatMap((theme) => WIDTHS.map((width) => ({ theme, width })))
const all = []
// The first look finds the detail pages: a list's rows lead to pages the router could not name an id for. Links are
// taken a round at a time and in the queue's order, so every run opens the same pages.
for (let round = queue.filter(wanted); round.length;) {
  const answers = await visitAll(round, { ...looks[0], reload: true })
  all.push(...round)
  pages.push(...answers.map((answer) => answer.result))
  const found = []
  answers.forEach(({ links }, i) => {
    for (const link of links) {
      const store = storeOf(link.href)
      const key = store ? `${store} ${link.route}` : link.route
      if (link.dead || !link.route || seenNames.has(key) || INTERNAL.test(link.href)) continue
      // An admin page links to its store's front, which has its own pages above; a store's front is followed from itself.
      if (store && !storeOf(round[i].url)) continue
      seenNames.add(key)
      found.push({ url: link.href.split('#')[0], name: link.route, from: round[i].url })
    }
  })
  round = found.filter(wanted)
}
for (const look of looks.slice(1)) pages.push(...(await visitAll(all, { ...look, reload: false })).map((answer) => answer.result))
await browser.close()
await server?.close()

if (DETAILS) {
  const missing = Object.keys(detailSamples).filter(name => !pages.some(p => p.name === name))
  if (missing.length) console.error('Missing detail routes:', missing)
  if (missing.length || pages.some(p => p.failed || p.empty || p.landedElsewhere || p.deadLinks?.length ||
      ['NaN', 'undefined', 'Invalid Date', '[object Object]'].some(key => p.said?.[key]) ||
      p.errors?.length)) process.exitCode = 1
}
const notVisited = DETAILS ? [] : needsRecord.filter((route) => !seenNames.has(route.name)).map((route) => route.path)

/** What is wrong with a page, one line per kind of problem. */
const CHECKS = {
  'Did not load': (p) => p.failed,
  'Landed on another page': (p) => p.landedElsewhere && `→ ${p.landedElsewhere}`,
  'Errors or Vue warnings': (p) => p.errors?.join(' | '),
  'Nothing on the page': (p) => p.empty && 'blank',
  'Words that should not be on screen': (p) => p.said && Object.entries(p.said).map(([k, v]) => `${k}: “${v}”`).join(' | '),
  'Names that read as test data': (p) => p.testNames?.join(' · '),
  'Content past the right edge': (p) => (p.past?.length ? p.past.join(' | ') : p.pageScrollsSideways && 'the page scrolls sideways'),
  'A small grey ".00"': (p) => p.greyCents && `${p.greyCents}`,
  'Figures differ after a refresh': (p) => p.changedOnReload && (p.changedOnReload === true ? 'yes' : p.changedOnReload),
  'Links to pages that do not exist': (p) => p.deadLinks?.join(', '),
}
const problems = pages.flatMap((p) => Object.entries(CHECKS)
  .map(([kind, test]) => ({ kind, url: p.url, width: p.width, theme: p.theme, detail: test(p) }))
  .filter((problem) => problem.detail))
fs.writeFileSync(path.join(OUT, 'report.json'), `${JSON.stringify({ base: BASE, when: new Date().toISOString(), looks, problems, pages, notVisited }, null, 2)}\n`)

/** The same problem in two runs: its figures may move, its page, look and kind may not. */
const same = (problem) => [problem.kind, problem.url, problem.width, problem.theme, problem.kind.startsWith('Figures') ? '' : problem.detail.replace(/\d+/g, '#')].join('|')
const known = new Set((COMPARE?.problems ?? []).map(same))
const shown = COMPARE ? problems.filter((problem) => !known.has(same(problem))) : problems

console.log(`\n\n${pages.length} pages opened on ${BASE} in ${Math.round((Date.now() - started) / 1000)} seconds`)
if (COMPARE) {
  const now = new Set(problems.map(same))
  const opened = new Set(pages.map((p) => `${p.url}|${p.width}|${p.theme}`))
  const gone = COMPARE.problems.filter((problem) => opened.has(`${problem.url}|${problem.width}|${problem.theme}`) && !now.has(same(problem)))
  console.log(`Against ${arg('compare')}: ${shown.length} new, ${gone.length} gone, ${problems.length - shown.length} as before`)
  if (shown.length) process.exitCode = 1
}
for (const kind of Object.keys(CHECKS)) {
  const hits = shown.filter((problem) => problem.kind === kind)
  if (COMPARE && !hits.length) continue
  console.log(`\n${kind}: ${hits.length}`)
  for (const hit of hits) console.log(`  ${hit.url}${looks.length > 1 ? `  [${hit.width} ${hit.theme}]` : ''}  ${hit.detail.slice(0, 300)}`)
}
if (!DETAILS && !COMPARE) {
  console.log(`\nNot opened (no sample record and no list links to one): ${notVisited.length}`)
  for (const route of notVisited) console.log(`  ${route}`)
}
