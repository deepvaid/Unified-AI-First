// What each product took in a set of orders — ONE tally, read by the dashboard's "Sales by product
// name" widget and by the store snapshot Da Vinci answers from, so "What are my top sellers?" names the
// products on the dashboard behind it.
//
// It is counted from the orders' own lines. (It used to be five typed-in names with typed-in shares,
// then shares worked out once from 30 days of orders and applied to any period.)
//
// Pure, with no imports, so node:test can load it (tests/business/).

export const OTHER_PRODUCTS = 'Other products'

/** How many products are named before the rest are added up as "Other products". */
const NAMED = 5

interface SoldLine {
  product: string
  qty: number
  /** The unit price, as the order holds it ("64.99"). */
  price: string
  discountPct: number
}

/**
 * Revenue per product across `orders`, best seller first, the rest as "Other products" last.
 * No orders gives an empty list.
 */
export function productSales(orders: ReadonlyArray<{ lineItems: readonly SoldLine[] }>): Array<{ name: string; value: number }> {
  const taken = new Map<string, number>()
  for (const order of orders) {
    for (const line of order.lineItems) {
      taken.set(line.product, (taken.get(line.product) ?? 0) + line.qty * parseFloat(line.price) * (1 - line.discountPct / 100))
    }
  }
  const rows = [...taken.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
  if (!rows.length) return []
  const named = rows.slice(0, NAMED).map((row) => ({ name: row.name, value: Math.round(row.value) }))
  const rest = Math.round(rows.slice(NAMED).reduce((sum, row) => sum + row.value, 0))
  return rest > 0 ? [...named, { name: OTHER_PRODUCTS, value: rest }] : named
}
