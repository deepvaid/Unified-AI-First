// Sales By Order's rows: 921 point-of-sale orders, newest first (local seed; the demo business's web orders
// do not have this shape: buyer, pay method, surcharge, amount owed).

export const COLUMNS = [
  { key: 'dated', title: 'Dated', align: 'start' as const },
  { key: 'buyer', title: 'Buyer', align: 'start' as const },
  { key: 'orderId', title: 'Order ID', align: 'start' as const },
  { key: 'channel', title: 'Sales Channel', align: 'start' as const },
  { key: 'state', title: 'State', align: 'start' as const },
  { key: 'country', title: 'Country', align: 'start' as const },
  { key: 'pay', title: 'Pay Method', align: 'start' as const },
  { key: 'lastOrder', title: 'Last Order', align: 'start' as const },
  { key: 'totalOrders', title: 'Total Orders', align: 'end' as const },
  { key: 'product', title: 'Total Product', align: 'end' as const },
  { key: 'shipping', title: 'Total Shipping', align: 'end' as const },
  { key: 'surcharge', title: 'Total Surcharge', align: 'end' as const },
  { key: 'grand', title: 'Grand Total Tax Inclusive', align: 'end' as const },
  { key: 'received', title: 'Amount Received', align: 'end' as const },
  { key: 'owed', title: 'Amount Owed', align: 'end' as const },
]
export const MONEY_KEYS = ['product', 'shipping', 'surcharge', 'grand', 'received', 'owed'] as const

export interface OrderRow {
  id: number
  dated: Date
  buyer: string
  orderId: number
  channel: string
  state: string
  country: string
  pay: string
  lastOrder: Date | null
  totalOrders: number
  product: number
  shipping: number
  surcharge: number
  grand: number
  received: number
  owed: number
}

const PAY = ['stripe', 'cash', 'cash', 'exchange_credit', 'gift_card', 'cash']
const PRICES = [4, 18.4, 48, 103.2, 119.19, 160, 111.2]
const STATES = ['VIC', 'ACT', 'NSW', 'QLD']
const COUNT = 921

export const ROWS: OrderRow[] = Array.from({ length: COUNT }, (_, i) => {
  const orderId = COUNT + 1 - i
  const product = PRICES[(i * 5 + 2) % PRICES.length]!
  const surcharge = Math.round(product * 0.0909 * 100) / 100
  const hasPlace = i % 3 !== 1
  const dated = new Date(2026, 11, 15 - Math.floor(i / 6))
  return {
    id: orderId,
    dated,
    buyer: i % 11 === 0 ? `buyer${i}@example.com` : '',
    orderId,
    channel: 'POS',
    state: hasPlace ? STATES[i % STATES.length]! : '',
    country: hasPlace ? 'AU' : '',
    pay: PAY[i % PAY.length]!,
    lastOrder: i % 4 === 2 ? null : new Date(dated.getTime() - 86_400_000),
    totalOrders: [1, 2, 20, 50][i % 4]!,
    product,
    shipping: 0,
    surcharge,
    grand: product + surcharge,
    received: product + surcharge,
    owed: 0,
  }
})

const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const date = (d: Date | null) => (d ? `${MONTH[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')}, ${d.getFullYear()}` : '')
export const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
