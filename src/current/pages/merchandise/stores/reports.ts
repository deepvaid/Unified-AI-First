// The reports the Overview holds as tabs (live's Analytics page; docs/current-app/specs/
// merchandising-unified.md). General's two extra charts follow the Overview's own days, so the
// figures agree. Live greys the Search, Collections and Recommendations tabs on a store with no
// data, so their layout was not seen: each is a table of what that part of Merchandising did,
// worked out from the store's own products and collections, the same on every visit.
import { commerceDays } from '../../accounts/dashboard/commerceData'
import { cents, dateAgo } from '../../accounts/dashboard/data'
import type { WebStore } from '../../../kit/stores'
import type { StoreMerch } from './merch'

const DAYS = 30
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const count = (n: number) => Math.round(n).toLocaleString('en-US')
const percent = (share: number) => `${(share * 100).toFixed(1)}%`
/** A steady number between 0 and 1. */
const wave = (i: number, k: number) => 0.5 + 0.5 * Math.sin(i * 12.9898 + k * 78.233)

export function reportsOf(store: WebStore, merch: StoreMerch) {
  const days = [...commerceDays(store.key).slice(0, DAYS)].reverse()
  const labels = days.map((d) => { const date = dateAgo(d.daysAgo); return `${MONTHS[date.getMonth()]} ${date.getDate()}` })
  const revenue = days.map((d) => d.gross - d.discounts - d.refunds)
  const orders = days.map((d) => d.completed + d.inTransit + d.pending + d.canceled)
  const sum = (list: number[]) => list.reduce((total, n) => total + n, 0)
  const series = (name: string, unit: 'count' | 'currency', data: number[]) => ({ kind: 'series' as const, unit, labels, series: [{ name, data }] })
  const aov = revenue.map((amount, i) => (orders[i] ? Math.round((amount / orders[i]!) * 100) / 100 : 0))
  const units = orders.map((n) => Math.round(n * 1.8))
  // The Overview's own total (Merchandising Cloud Impact › Products Sold), so the two figures agree.
  const unitsTotal = Math.round(sum(orders) * 1.8)

  const k = store.number
  // What shoppers type: a collection, a category or a brand.
  const words = [...new Set(merch.products.flatMap((p) => [...p.tags, p.category, p.brand]).filter(Boolean).map((w) => w.toLowerCase()))]
  const searches = words.slice(0, 8).map((term, i) => {
    const n = Math.round(4200 / (i + 1.4) * (0.85 + 0.3 * wave(i, k)))
    return { term, searches: count(n), ctr: percent(0.28 + 0.16 * wave(i, k + 2)), conversion: percent(0.02 + 0.035 * wave(i, k + 4)) }
  })
  const noResults = ['gift card', 'returns', 'size guide', 'coupon'].map((term, i) => ({ term, searches: count(310 / (i + 1) * (0.8 + 0.4 * wave(i, k + 6))) }))
  const collections = merch.collections.slice(0, 8).map((c, i) => {
    const views = 9400 / (i + 1.2) * (0.85 + 0.3 * wave(i, k + 8))
    const conversion = 0.018 + 0.03 * wave(i, k + 10)
    const price = merch.products.find((p) => c.productIds.includes(p.id))?.price ?? 40
    return { collection: c.name, views: count(views), revenue: cents(views * conversion * price), conversion: percent(conversion) }
  })
  const engines = ['Frequently purchased together', 'Popular products', 'Viewed together', 'Recently viewed', 'Personalized'].map((engine, i) => {
    const impressions = 52000 / (i + 1.3) * (0.85 + 0.3 * wave(i, k + 12))
    const clicks = impressions * (0.03 + 0.03 * wave(i, k + 14))
    return { engine, impressions: count(impressions), clicks: count(clicks), revenue: cents(clicks * (0.05 + 0.04 * wave(i, k + 16)) * 62) }
  })

  return {
    aov: { total: cents(sum(orders) ? sum(revenue) / sum(orders) : 0), chart: series('Average Order Value', 'currency', aov) },
    units: { total: count(unitsTotal), chart: series('Products Sold', 'count', units) },
    searches,
    noResults,
    collections,
    engines,
  }
}
