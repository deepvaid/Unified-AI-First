import { webOrderFacts } from '../../../../../business/orders.ts'
import { SAMPLE_TODAY } from '../../../../kit/seed.ts'

export const COLUMNS = [
  { key: 'orders', title: 'Total No. Orders', align: 'end' as const },
  { key: 'product', title: 'Total Product', align: 'end' as const },
  { key: 'shipping', title: 'Total Shipping', align: 'end' as const },
  { key: 'tax', title: 'Total Tax', align: 'end' as const },
  { key: 'grand', title: 'Grand Total', align: 'end' as const },
]
export const MONEY_KEYS = ['product', 'shipping', 'tax', 'grand'] as const
type Key = 'orders' | (typeof MONEY_KEYS)[number]

// This storefront uses the same web orders and sample clock as Sales Summary.
// Merchandise and shipping are separate, with no sales tax on these web orders.
const months = new Map<number, Record<Key, number>>()
for (const order of webOrderFacts()) {
  const date = new Date(SAMPLE_TODAY.getFullYear(), SAMPLE_TODAY.getMonth(), SAMPLE_TODAY.getDate() - order.daysAgo)
  const key = new Date(date.getFullYear(), date.getMonth(), 1).getTime()
  const row = months.get(key) ?? { orders: 0, product: 0, shipping: 0, tax: 0, grand: 0 }
  row.orders++
  row.product += order.subtotal
  row.shipping += order.shipping
  row.grand += order.total
  months.set(key, row)
}

export interface Change { text: string; dir: 'up' | 'down' | 'flat' }
export interface MonthRow {
  id: string
  month: string
  value: Record<Key, number>
  change: Record<Key, Change>
}

const pct = (now: number, before: number | null): Change => {
  if (before === null || now === before) return { text: '0.0%', dir: 'flat' }
  const p = before === 0 ? 100 : ((now - before) / before) * 100
  const text = Math.abs(p).toLocaleString('en-US', { maximumFractionDigits: 2 })
  return p > 0 ? { text: `${text}%`, dir: 'up' } : { text: `-${text}%`, dir: 'down' }
}

export const ROWS: MonthRow[] = [...months].map(([time, value]) => {
  const date = new Date(time)
  const month = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  const prev = months.get(new Date(date.getFullYear(), date.getMonth() - 1, 1).getTime())
  const keys: Key[] = ['orders', ...MONEY_KEYS]
  return {
    id: String(time),
    month,
    value,
    change: Object.fromEntries(keys.map((k) => [k, pct(value[k], prev ? prev[k] : null)])) as Record<Key, Change>,
  }
})

export const money = (n: number) => `$ ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
