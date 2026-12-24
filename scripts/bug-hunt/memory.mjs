/** Walks through 25 pages inside the app, three times over, and compares memory, elements and listeners after each round. */
import { chromium } from 'playwright-core'
import { A, C, open, push } from './lib.mjs'

const TOUR = [`${A}/dashboard`, `${C}/orders`, `${C}/orders/1`, `${C}/products`, `${C}/products/1000/edit`, `${C}/inventory`, `${A}/contacts`, `${A}/contacts/1`, `${A}/segments`, `${A}/analytics/live_view`, `${A}/analytics/profit`, `${A}/analytics/sales_summary`, `${A}/campaigns`, `${A}/journeys/1/journey-builder`, `${A}/contents/editor/1`, `${A}/da-vinci`, `${A}/da-vinci/copilot`, `${A}/da-vinci/experience`, `/service/2000290/tickets`, `${A}/chatbot/1`, `${A}/sales_channels/neelam-store/theme`, `${A}/sales_channels/vitaheal-demo/storefront`, `${C}/retail/pos-preview`, `${A}/maropay`, `${A}/settings/general`]
const browser = await chromium.launch({ channel: process.env.QA_BROWSER_CHANNEL ?? 'chrome' })
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
await page.route('**/api/{gemini,tts}', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }))
page.on('dialog', (d) => d.accept())
const cdp = await page.context().newCDPSession(page)
await cdp.send('Performance.enable')
await open(page, TOUR[0])
const read = async () => {
  await push(page, `${A}/tags`); await page.waitForTimeout(1200)
  await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage')
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]))
  return { MB: Math.round(m.JSHeapUsedSize / 1e6), elements: m.Nodes, listeners: m.JSEventListeners }
}
console.log('start', await read())
for (let round = 1; round <= 3; round++) { for (const url of TOUR) { await push(page, url); await page.waitForTimeout(700) } console.log(`round ${round}`, await read()) }
if (process.argv.includes('--each')) for (const url of TOUR) { const a = await read(); for (let i = 0; i < 4; i++) { await push(page, url); await page.waitForTimeout(700); await push(page, `${A}/tags`); await page.waitForTimeout(200) } const b = await read(); console.log(url.padEnd(60), `+${b.MB - a.MB} MB, +${b.elements - a.elements} elements, +${b.listeners - a.listeners} listeners in 4 visits`) }
await browser.close()
