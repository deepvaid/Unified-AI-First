// The share of a period's revenue each top product takes — ONE list, read by the dashboard's "Sales by
// product name" widget and by the store snapshot Da Vinci answers from, so "What are my top sellers?"
// names the products on the dashboard behind it.
//
// The shares are counted from the lines of the last 30 days of web orders (src/business/orders.ts).
// They used to be five typed-in names (Nike, Sony…) with typed-in shares.

import { CATALOGUE } from '@/business/catalogue'
import { webOrderFacts } from '@/business/orders'
import { productRevenue } from '@/business/series'

export const OTHER_PRODUCTS = 'Other products'

/** How many products are named before the rest are added up as "Other products". */
const NAMED = 5

let mix: Array<{ name: string; share: number }> | null = null

function salesMix(): Array<{ name: string; share: number }> {
  if (mix) return mix
  const rows = productRevenue(webOrderFacts(), 0, 30)
  const total = rows.reduce((sum, row) => sum + row.revenue, 0) || 1
  const named = rows.slice(0, NAMED).map((row) => ({ name: CATALOGUE[row.product]!.name, share: row.revenue / total }))
  mix = [...named, { name: OTHER_PRODUCTS, share: Math.max(0, 1 - named.reduce((sum, row) => sum + row.share, 0)) }]
  return mix
}

/** Revenue per product for a period that took `revenue` in total, best seller first, "Other products" last. */
export function productSalesMix(revenue: number): Array<{ name: string; value: number }> {
  return salesMix().map((entry) => ({ name: entry.name, value: Math.round(revenue * entry.share) }))
}
