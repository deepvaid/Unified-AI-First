/** Opens the main pages as each account and in each plan state, and lists the ones that break. */
import { open, pathOf, run } from './lib.mjs'

const ACCOUNTS = Array.from({ length: 14 }, (_, i) => String(2000290 + i))
const PLANS = ['trial-d3', 'trial-d12', 'trial-expired', 'paid-build', 'grace']
const pages = (id) => [`/accounts/${id}/dashboard`, `/accounts/${id}/analytics/profit`, `/accounts/${id}/contacts`, `/accounts/${id}/segments`, `/commerce/${id}/products`, `/commerce/${id}/orders`, `/commerce/${id}/retail`, `/accounts/${id}/campaigns`, `/accounts/${id}/journeys`, `/service/${id}/tickets`, `/commerce/${id}/merchandising`, `/accounts/${id}/maropay`, `/accounts/${id}/chatbot`, `/accounts/${id}/sales_channels`, `/accounts/${id}/billing`, `/accounts/${id}/settings/general`]
const items = [
  ...ACCOUNTS.flatMap((id) => pages(id).map((url) => ({ url }))),
  ...PLANS.flatMap((plan) => pages('2000290').map((url) => ({ url: `${url}?plg=${plan}` }))),
]
await run('accounts', items, async (page, item, heard) => {
  await open(page, item.url)
  const seen = await page.evaluate(() => { const m = document.querySelector('main') ?? document.body; return { text: m.innerText.trim(), heading: m.querySelector('h1, h2')?.textContent.trim().slice(0, 60) ?? '' } })
  const found = []
  if (heard.length) found.push({ kind: 'error', detail: heard[0] })
  if (seen.text.length < 60) found.push({ kind: 'blank page', detail: seen.heading })
  if (/\bNaN\b|\bundefined\b|Invalid Date|Infinity/.test(seen.text)) found.push({ kind: 'broken words', detail: seen.text.match(/.{0,40}(\bNaN\b|\bundefined\b|Invalid Date|Infinity).{0,30}/)[0] })
  if (pathOf(page) !== item.url.split('?')[0]) found.push({ kind: 'sent elsewhere', detail: `to ${pathOf(page)}: “${seen.heading}”` })
  return found
})
