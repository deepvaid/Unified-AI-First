// Monthly Totals' rows: five months in the order the live table shows them (sorted by Total Shipping).
// Local seed: the demo business's orders reach back 60 days, the live report shows five months.
export const COLUMNS = [
  { key: 'orders', title: 'Total No. Orders', align: 'end' as const },
  { key: 'product', title: 'Total Product', align: 'end' as const },
  { key: 'shipping', title: 'Total Shipping', align: 'end' as const },
  { key: 'tax', title: 'Total Tax', align: 'end' as const },
  { key: 'grand', title: 'Grand Total', align: 'end' as const },
]
export const MONEY_KEYS = ['product', 'shipping', 'tax', 'grand'] as const
type Key = 'orders' | (typeof MONEY_KEYS)[number]

const SEED: { month: string; v: Record<Key, number> }[] = [
  { month: 'Aug 2026', v: { orders: 138, product: 8412.6, shipping: 0, tax: 764.78, grand: 9177.38 } },
  { month: 'Oct 2026', v: { orders: 196, product: 13240.15, shipping: 0, tax: 1203.65, grand: 14443.8 } },
  { month: 'Nov 2026', v: { orders: 259, product: 287415.3, shipping: 0, tax: 26128.66, grand: 313543.96 } },
  { month: 'Dec 2026', v: { orders: 213, product: 265930.45, shipping: 0, tax: 24175.5, grand: 290105.95 } },
  { month: 'Sep 2026', v: { orders: 141, product: 11875.2, shipping: 25, tax: 1079.56, grand: 12979.76 } },
]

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

const MONTH_NO: Record<string, number> = { 'Aug 2026': 8, 'Sep 2026': 9, 'Oct 2026': 10, 'Nov 2026': 11, 'Dec 2026': 12 }

export const ROWS: MonthRow[] = SEED.map((r) => {
  // The change is against the calendar month before (Oct against Sep), not the row above.
  const before = SEED.find((o) => MONTH_NO[o.month] === MONTH_NO[r.month]! - 1)
  const prev = before ? before.v : null
  const keys: Key[] = ['orders', ...MONEY_KEYS]
  return {
    id: r.month,
    month: r.month,
    value: r.v,
    change: Object.fromEntries(keys.map((k) => [k, pct(r.v[k], prev ? prev[k] : null)])) as Record<Key, Change>,
  }
})

export const money = (n: number) => `$ ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
