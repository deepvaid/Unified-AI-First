/** Opens every page that names a record with one that does not exist, and says what a visitor sees. */
import { detailSamples } from '../detail-samples.mjs'
import { open, pagesOf, pathOf, run } from './lib.mjs'

const swap = (url, name) => {
  const ids = Object.entries(detailSamples[name]?.params ?? {}).filter(([key]) => key !== 'channelId' && key !== 'type').map(([, value]) => value)
  const [path, query] = url.split('?')
  const parts = path.split('/')
  const first = path.startsWith('/accounts/') || path.startsWith('/commerce/') || path.startsWith('/service/') ? 3 : 1
  const from = parts[3] === 'sales_channels' ? (parts.length > 5 ? 5 : 4) : first
  for (let i = parts.length - 1; i >= from; i--) {
    if (ids.includes(parts[i]) || /\d/.test(parts[i])) { parts[i] = /^\d+$/.test(parts[i]) ? '999999' : 'no-such-record'; return parts.join('/') + (query ? `?${query}` : '') }
  }
  return null
}
const items = pagesOf({ storefronts: ['neelam-store', 'vitaheal-demo'] }).map((p) => ({ name: p.name, was: p.url, url: swap(p.url, p.name) })).filter((p) => p.url)
items.push({ name: 'channel', was: '', url: '/accounts/2000290/sales_channels/no-such-store' }, { name: 'store front', was: '', url: '/accounts/2000290/sales_channels/no-such-store/storefront' }, { name: 'merch', was: '', url: '/accounts/2000290/sales_channels/no-such-store/merchandising' })

await run('unknown-records', items, async (page, item, heard) => {
  await open(page, item.url)
  const seen = await page.evaluate(() => {
    const main = document.querySelector('main') ?? document.body
    return { text: main.innerText.trim(), fields: [...main.querySelectorAll('input, textarea')].filter((e) => e.getClientRects().length).length, heading: main.querySelector('h1, h2')?.textContent.trim().slice(0, 60) ?? '' }
  })
  const says = /not found|doesn.t exist|does not exist|no longer|couldn.t find|can.t find|isn.t here|removed|unavailable/i.test(seen.text)
  const moved = pathOf(page) !== item.url.split('?')[0]
  const errors = heard.length ? ` · ${heard[0]}` : ''
  if (heard.some((h) => h.startsWith('uncaught') || h.includes('Error'))) return { kind: 'error', detail: `${seen.heading}${errors}` }
  if (says) return null
  if (seen.text.length < 40) return { kind: 'blank page', detail: errors }
  if (moved) return { kind: 'sent elsewhere without a word', detail: `to ${pathOf(page)}` }
  return { kind: seen.fields ? 'opens a form anyway' : 'opens a page anyway', detail: `“${seen.heading}”, ${seen.fields} fields` }
})
