/** Loads the app with each thing it keeps in the browser damaged, and with storage full or blocked. */
import { chromium } from 'playwright-core'
import { A, C, open, run } from './lib.mjs'

/** Where a kept value is read, so the damage has a chance to show. */
const PAGES = [`${A}/dashboard`, `${C}/orders`, `${C}/products`, `${C}/inventory`, `${A}/contacts`, `${A}/segments`, `${A}/sales_channels`, `${A}/chatbot`, `${A}/analytics/profit`, `${A}/settings/general`, `${A}/maropay`, `${C}/subscriptions/plans`, `/service/2000290/tickets`, `${A}/sales_channels/vitaheal-demo/storefront/cart-page`, `${A}/sales_channels/vitaheal-demo/storefront/account`, `${A}/sales_channels/neelam-store/checkout-builder`]

// What the app keeps after a visit to each of those pages.
const browser = await chromium.launch({ channel: process.env.QA_BROWSER_CHANNEL ?? 'chrome' })
const page = await browser.newPage()
const keys = new Map()
for (const url of PAGES) {
  await open(page, url).catch(() => {})
  for (const [store, key] of await page.evaluate(() => [...Object.keys(localStorage).map((k) => ['localStorage', k]), ...Object.keys(sessionStorage).map((k) => ['sessionStorage', k])])) if (!keys.has(key)) keys.set(key, { store, key, url })
}
await browser.close()
// Kept only after the visitor does something, so a plain visit does not write them.
for (const [key, url, store = 'localStorage'] of [['mp.storefront.cart.v1', PAGES[13], 'sessionStorage'], ['mp.storefront.wishlist.v1', `${A}/sales_channels/lumos-demo/storefront/wishlist`], ['mp.segments.v1:2000290', PAGES[5]], ['mp.profit.v1:2000290', PAGES[8]], ['mp.commerce.inventory.v1', PAGES[3]], ['mp.dashboard-hub.v34', PAGES[0]], ['mp.plg.v1', PAGES[0]], ['mp.accounts.v1', PAGES[0]], ['mp.onboarding.v2', PAGES[0]], ['mp.marketplace.v1', PAGES[6]], ['mp.store-builder.created-stores.v1', PAGES[6]], ['mp.retail.receipts.v1', `${C}/retail/receipts`], ['mp_goals_v1:2000290:2026', PAGES[0]], ['mp_demo_tour', PAGES[0], 'sessionStorage'], ['mp_demo_visitor_name', PAGES[0]], ['mp.storefront.shopper.v1', PAGES[14], 'sessionStorage'], ['mp.storefront.vehicle.v1', `${A}/sales_channels/torqline-demo/storefront`, 'sessionStorage']]) if (!keys.has(key)) keys.set(key, { store, key, url })
const DAMAGE = { 'cut short': '{"a":', 'a number': '7', 'an empty list': '[]', 'an empty object': '{}', nothing: 'null', 'a list of nothing': '[null]', 'the wrong shape': '{"version":1,"items":"x","data":null,"2000290":5}' }
const items = [...keys.values()].flatMap((k) => Object.entries(DAMAGE).map(([how, value]) => ({ ...k, how, value })))
for (const how of ['full', 'blocked']) for (const url of PAGES) items.push({ url, how })
console.log(`${keys.size} kept values`)
await run('damaged-storage', items, async (page, item, heard) => {
  await open(page, item.url)
  const text = await page.evaluate(() => (document.querySelector('main') ?? document.body).innerText.trim().length)
  const what = item.key ? `${item.key} is ${item.how}` : `storage is ${item.how}`
  const real = heard.filter((h) => !/Failed to load resource/.test(h))
  if (text < 60) return { kind: 'blank page', detail: `${what} · ${real[0] ?? 'no error'}` }
  if (real.length) return { kind: 'error', detail: `${what} · ${real[0]}` }
  return null
}, { init: (item) => {
  try {
    if (item.key) window[item.store].setItem(item.key, item.value)
    else if (item.how === 'full') Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
    else for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, { get() { throw new DOMException('blocked', 'SecurityError') } })
  } catch { /* about:blank */ }
} })
