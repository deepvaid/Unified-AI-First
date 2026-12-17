// Sales Order details' sample: one of Sales Orders' rows (../data.ts, read-only), with its lines,
// totals, payment and addresses made up from it. The lines are the demo business's products at their
// catalogue prices (src/business/catalogue.ts; a product's id is 7001 + its index, as on Products);
// the order's discount takes the lines down to the order's Net Payable. Fulfillments reads its
// orders from here too. Fictional (kit/seed.ts).
import { CATALOGUE, GEAR_INDEXES } from '../../../../../business/catalogue'
import { SAMPLE_TODAY, person, type SamplePerson } from '../../../../kit/seed'
import { orderRows, type OrderRow } from '../data'

export interface OrderLine {
  /** The product's id on Products. */
  productId: number
  name: string
  sku: string
  price: number
  qty: number
  total: number
}

export interface OrderDetail {
  row: OrderRow
  customer: SamplePerson
  lines: OrderLine[]
  itemCount: number
  subtotal: number
  discount: number
  tax: number
  total: number
  address: City
  /** The live Shipping value: the address with its city line twice (once upper case). */
  shippingLine: string
  transactionId: string
  capturedAt: Date | null
  paid: number
  pending: number
  /** The draft order it was placed from, in the timeline. */
  draftNumber: number
}

export interface City {
  city: string
  state: string
  postcode: string
}

/** Where the sample orders ship, and the account's fulfillment locations. */
export const CITIES: City[] = [
  { city: 'Austin', state: 'TX', postcode: '78701' },
  { city: 'Denver', state: 'CO', postcode: '80202' },
  { city: 'Portland', state: 'OR', postcode: '97205' },
  { city: 'Seattle', state: 'WA', postcode: '98101' },
]
export const COUNTRY = 'United States'

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24)
const round = (n: number) => Math.round(n * 100) / 100
const amountOf = (text: string) => Number(text.replace(/[^0-9.]/g, ''))

/** The gear an order can hold, cheapest first. */
const GEAR = [...GEAR_INDEXES].map((index) => ({ index, product: CATALOGUE[index]! })).sort((a, b) => a.product.price - b.product.price)

/** The fewest lines that reach the net: the dearest item under it, then the cheapest that covers the rest. */
function linesFor(net: number): OrderLine[] {
  const picks: (typeof GEAR)[number][] = []
  let left = net
  while (left > 0 && picks.length < 3) {
    const under = [...GEAR].reverse().find((g) => g.product.price <= left)
    const pick = picks.length === 0 && under ? under : (GEAR.find((g) => g.product.price >= left) ?? GEAR[GEAR.length - 1]!)
    picks.push(pick)
    left = round(left - pick.product.price)
  }
  const lines = new Map<number, OrderLine>()
  for (const { index, product } of picks) {
    const line = lines.get(index) ?? { productId: 7001 + index, name: product.name, sku: slug(product.name), price: product.price, qty: 0, total: 0 }
    line.qty += 1
    line.total = round(line.price * line.qty)
    lines.set(index, line)
  }
  return [...lines.values()]
}

/** A made-up gateway reference: the same order, the same reference. */
function transactionIdOf(seed: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789'
  let state = seed * 9301 + 49297
  let out = 'pi_3'
  for (let k = 0; k < 24; k++) {
    state = (state * 1103515245 + 12345) % 2147483648
    out += chars[state % chars.length]
  }
  return out
}

/** The order with this id, or the first order when there is none. */
export function findOrder(id: string | number): OrderRow {
  return orderRows.find((row) => String(row.id) === String(id)) ?? orderRows[0]!
}

export function orderDetail(row: OrderRow): OrderDetail {
  const customer = person((row.contactId - 100_000) / 37)
  const total = amountOf(row.net)
  const lines = linesFor(total)
  const subtotal = round(lines.reduce((sum, line) => sum + line.total, 0))
  const address = CITIES[row.number % CITIES.length]!
  const paid = row.payment === 'Paid' ? total : 0
  return {
    row,
    customer,
    lines,
    itemCount: lines.reduce((sum, line) => sum + line.qty, 0),
    subtotal,
    discount: round(subtotal - total),
    tax: round(total / 11),
    total,
    address,
    shippingLine: [
      customer.name, customer.phone, address.city, address.state, address.postcode,
      address.city.toUpperCase(), address.state, address.postcode, COUNTRY,
    ].join(', '),
    transactionId: transactionIdOf(row.number),
    capturedAt: paid ? new Date(row.added + 60_000) : null,
    paid,
    pending: round(total - paid),
    draftNumber: row.number + 239,
  }
}

/** "about 9 hours ago", the live timeline's words, from the sample today. */
export function timeAgo(at: number): string {
  const minutes = Math.max(1, Math.round((SAMPLE_TODAY.getTime() - at) / 60_000))
  const hours = Math.round(minutes / 60)
  const days = Math.round(minutes / 1440)
  if (minutes < 45) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`
  if (minutes < 90) return 'about 1 hour ago'
  if (hours < 24) return `about ${hours} hours ago`
  if (days < 2) return '1 day ago'
  if (days < 30) return `${days} days ago`
  const months = Math.round(days / 30)
  return months < 2 ? 'about 1 month ago' : `${months} months ago`
}
