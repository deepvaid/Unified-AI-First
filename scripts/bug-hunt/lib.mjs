/**
 * Shared by the bug hunt's checks (`node scripts/bug-hunt/<check>.mjs --base=http://127.0.0.1:5290`).
 *
 * Every check opens the pages the last sweep found (`npm run demo:sweep -- --out=output/bug-hunt/pages`),
 * each with empty browser storage, and writes what it measured to output/bug-hunt/found/<check>.json.
 * A line there is something to look at, not yet a bug.
 *   --only=orders   keeps the pages whose path has that text
 *   --at-once=6     how many pages are open at a time
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback
export const BASE = arg('base', 'http://localhost:5173')
export const A = '/accounts/2000290'
export const C = '/commerce/2000290'
const AT_ONCE = Number(arg('at-once', 6))
const ONLY = arg('only')

/** The pages of the last sweep, once each. `storefronts`: how many stores' fronts to keep (they share their code). */
export function pagesOf({ storefronts = ['neelam-store', 'vitaheal-demo', 'hallonvik-demo'] } = {}) {
  const report = JSON.parse(fs.readFileSync(path.join(ROOT, arg('pages', 'output/bug-hunt/pages/report.json')), 'utf8'))
  const seen = new Set()
  return report.pages.filter((p) => {
    const store = p.url.match(/sales_channels\/([^/]+)\/storefront/)?.[1]
    if (seen.has(p.url) || p.failed || (store && !storefronts.includes(store)) || (ONLY && !p.url.includes(ONLY))) return false
    // A page that sends the visitor elsewhere is covered by where it lands.
    if (p.landedElsewhere) return false
    seen.add(p.url)
    return true
  }).map((p) => ({ name: p.name, url: p.url }))
}

/** Runs `check(page, item, heard)` over the items, several at a time. What it returns (one finding or a list) is kept. */
export async function run(name, items, check, { width = 1440, height = 900, theme = 'light', init, timezoneId } = {}) {
  const browser = await chromium.launch({ channel: process.env.QA_BROWSER_CHANNEL ?? 'chrome' })
  const found = []
  let next = 0, done = 0
  const started = Date.now()
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next++]
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', timezoneId })
      await context.addInitScript((mode) => { try { if (!localStorage.getItem('app-theme-mode')) localStorage.setItem('app-theme-mode', mode) } catch { /* about:blank */ } }, theme)
      if (init) await context.addInitScript(init, item)
      await context.route('**/api/{gemini,tts}', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }))
      const page = await context.newPage()
      page.setDefaultTimeout(8000)
      const heard = []
      page.on('pageerror', (error) => heard.push(`uncaught: ${error.message.slice(0, 200)}`))
      page.on('console', (m) => { if (m.type() === 'error' || m.text().includes('[Vue warn]')) heard.push(m.text().slice(0, 200)) })
      page.on('dialog', (d) => d.accept().catch(() => {}))
      try {
        const result = await check(page, item, heard)
        for (const one of [result].flat()) if (one) found.push({ page: item.url, ...one })
      } catch (error) {
        found.push({ page: item.url, kind: 'the check itself failed', detail: error.message.split('\n')[0].slice(0, 200) })
      } finally {
        await context.close().catch(() => {})
      }
      if (++done % 25 === 0) process.stdout.write(`${name}: ${done} of ${items.length}\n`)
    }
  }))
  await browser.close()
  found.sort((a, b) => a.page.localeCompare(b.page))
  const out = path.join(ROOT, 'output/bug-hunt/found')
  fs.mkdirSync(out, { recursive: true })
  fs.writeFileSync(path.join(out, `${name}.json`), `${JSON.stringify(found, null, 1)}\n`)
  const kinds = {}
  for (const f of found) kinds[f.kind] = (kinds[f.kind] ?? 0) + 1
  console.log(`${name}: ${items.length} opened in ${Math.round((Date.now() - started) / 1000)}s, ${found.length} to look at`, kinds)
  return found
}

/** Opens a page and waits until its text has stopped changing (4 seconds at most). */
export async function open(page, url) {
  await page.goto(BASE + url, { waitUntil: 'load' })
  let before = null
  for (let i = 0; i < 10; i++) {
    const now = await page.evaluate(() => (document.querySelector('main') ?? document.body).innerText.length)
    if (now === before && now > 0) break
    before = now
    await page.waitForTimeout(400)
  }
}

/** Goes to a page inside the app, as a menu link does. */
export const push = (page, url) => page.evaluate((to) => { document.querySelector('#app').__vue_app__.config.globalProperties.$router.push(to) }, url)
export const pathOf = (page) => new URL(page.url()).pathname
