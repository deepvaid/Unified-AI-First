// Sales Summary's rows: the demo business's web orders (src/business/orders.ts) added up per product
// for the days in the chosen range. Cost comes from the catalogue; there is no tax on these orders.
import { webOrderFacts } from '../../../../../business/orders.ts'
import { CATALOGUE } from '../../../../../business/catalogue.ts'

export interface SummaryRow {
  id: number
  sku: string
  name: string
  orders: number
  qty: number
  cost: number
  sales: number
  tax: number
  avg: number
  total: number
}

const skuOf = (name: string) =>
  name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 3)
    .map((w) => w.slice(0, 4))
    .join('-')

/** One row per product sold in the last `days` days. */
export function summaryRows(days: number, through = 0): SummaryRow[] {
  const byProduct = new Map<number, SummaryRow>()
  for (const order of webOrderFacts()) {
    if (order.daysAgo > days || order.daysAgo < through) continue
    for (const line of order.lines) {
      const item = CATALOGUE[line.product]
      if (!item) continue
      const row = byProduct.get(line.product) ?? {
        id: line.product,
        sku: `${skuOf(item.name)}-${1000 + line.product}`,
        name: item.name,
        orders: 0,
        qty: 0,
        cost: 0,
        sales: 0,
        tax: 0,
        avg: 0,
        total: 0,
      }
      row.orders += 1
      row.qty += line.qty
      row.cost += (item.cost ?? item.price * 0.6) * line.qty
      row.sales += line.price * line.qty
      byProduct.set(line.product, row)
    }
  }
  return [...byProduct.values()]
    .map((r) => ({ ...r, total: r.sales, avg: r.orders ? r.sales / r.orders : 0 }))
    .sort((a, b) => b.sales - a.sales)
}

export const COLUMNS = [
  { key: 'sku', title: 'Product SKU' },
  { key: 'name', title: 'Product Brand/Name' },
  { key: 'orders', title: 'Total Orders', align: 'end' as const },
  { key: 'qty', title: 'Total Qty Sold', align: 'end' as const },
  { key: 'cost', title: 'Total Cost Ex Tax', align: 'end' as const },
  { key: 'sales', title: 'Total Sales Ex Tax', align: 'end' as const },
  { key: 'tax', title: 'Total Tax', align: 'end' as const },
  { key: 'avg', title: 'Avg Sales Inc Tax', align: 'end' as const },
  { key: 'total', title: 'Total Sales Inc Tax', align: 'end' as const },
]

export const MONEY_KEYS = ['cost', 'sales', 'tax', 'avg', 'total'] as const

export const fmt = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
