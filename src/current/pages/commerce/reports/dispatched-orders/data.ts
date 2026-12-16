// Dispatched Orders' rows: five months and a Total row that adds every column (local seed).
export const COLUMNS = [
  { key: 'month', title: 'Year/Month', align: 'start' as const },
  { key: 'revenue', title: 'Revenue', align: 'end' as const },
  { key: 'tax', title: 'Tax', align: 'end' as const },
  { key: 'shipping', title: 'Shipping', align: 'end' as const },
  { key: 'net', title: 'Revenue, excluding Shipping and Taxes (AUD)', align: 'end' as const },
  { key: 'orders', title: 'Orders', align: 'end' as const },
]
export const MONEY_KEYS = ['revenue', 'tax', 'shipping', 'net'] as const

export interface DispatchRow { id: string; month: string; revenue: number; tax: number; shipping: number; net: number; orders: number }

const MONTHS: Omit<DispatchRow, 'id'>[] = [
  { month: '2026-August', revenue: 6234.8, tax: 566.8, shipping: 0, net: 5668, orders: 132 },
  { month: '2026-September', revenue: 7118.45, tax: 647.13, shipping: 0, net: 6471.32, orders: 158 },
  { month: '2026-October', revenue: 9402.7, tax: 854.79, shipping: 0, net: 8547.91, orders: 204 },
  { month: '2026-November', revenue: 138560.2, tax: 12596.38, shipping: 0, net: 125963.82, orders: 236 },
  { month: '2026-December', revenue: 98744.6, tax: 8976.78, shipping: 0, net: 89767.82, orders: 171 },
]
const sum = (k: Exclude<keyof DispatchRow, 'id' | 'month'>) => Math.round(MONTHS.reduce((s, r) => s + r[k], 0) * 100) / 100

export const ROWS: DispatchRow[] = [
  ...MONTHS.map((r) => ({ id: r.month, ...r })),
  { id: 'total', month: 'Total', revenue: sum('revenue'), tax: sum('tax'), shipping: sum('shipping'), net: sum('net'), orders: sum('orders') },
]

export const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
