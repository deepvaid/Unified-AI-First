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
  { month: '2026-August', revenue: 5411.93, tax: 168.5, shipping: 0, net: 5243.43, orders: 145 },
  { month: '2026-September', revenue: 5792.55, tax: 592.94, shipping: 0, net: 5199.61, orders: 121 },
  { month: '2026-October', revenue: 8026.38, tax: 551.4, shipping: 0, net: 7474.98, orders: 179 },
  { month: '2026-November', revenue: 154204.93, tax: 17198.95, shipping: 0, net: 137005.98, orders: 219 },
  { month: '2026-December', revenue: 112036.86, tax: 12933.62, shipping: 0, net: 99103.24, orders: 190 },
]
const sum = (k: Exclude<keyof DispatchRow, 'id' | 'month'>) => Math.round(MONTHS.reduce((s, r) => s + r[k], 0) * 100) / 100

export const ROWS: DispatchRow[] = [
  ...MONTHS.map((r) => ({ id: r.month, ...r })),
  { id: 'total', month: 'Total', revenue: sum('revenue'), tax: sum('tax'), shipping: sum('shipping'), net: sum('net'), orders: sum('orders') },
]

export const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
