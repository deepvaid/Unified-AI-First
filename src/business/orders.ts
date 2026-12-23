// The web orders Scooter Village took over the last year: what each one was for and what it came
// to. The store (useCommerce) turns each fact into a full order (customer, address, statuses).
//
// There used to be exactly one web order a day, 60 in all, with totals typed into a table and line
// items that did not add up to them. Those 60 stay as each day's first order, because tickets, the
// fulfilment queue and Maropay point at them by id; around them the day is filled until it reaches the
// revenue the business takes (src/business/profile.ts), with baskets drawn from the catalogue.
//
// Everything is keyed by "days ago", never by the calendar, so the history is the same on every load
// and simply moves on a day each day.
//
// Pure, and imports by relative `.ts` path so node:test can load it (tests/business/).

import { BUSINESS, webRevenueTarget } from './profile.ts'
import { CATALOGUE, GEAR_INDEXES, VEHICLE_INDEXES } from './catalogue.ts'
import { seeded } from './random.ts'

export interface OrderLineFact {
  /** Index into CATALOGUE (the product id is 1000 + this). */
  product: number
  qty: number
  /** The unit price charged, in dollars. */
  price: number
}

export const ORDER_STATUSES = ['Processing', 'Completed', 'Cancelled', 'Refunded', 'On Hold'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export const FULFILMENT_STATUSES = ['Not Ready', 'Ready For Fulfillment', 'Shipped', 'Return Requested', 'Cancelled', 'Unapproved'] as const
export type FulfilmentStatus = (typeof FULFILMENT_STATUSES)[number]

export interface OrderFact {
  /** The order's id: 1–60 for the anchors (as they have always been), 61 upward for the rest. */
  id: number
  /** "#100000" for the oldest order of the history, counting up in the order they were placed. */
  number: string
  /** Where the order has got to, and its parcel. */
  status: OrderStatus
  fulfilment: FulfilmentStatus
  /** 0 is today. */
  daysAgo: number
  /** Minutes after midnight the order was placed. */
  minute: number
  /** One of the 60 orders tickets, the fulfilment queue and Maropay point at. */
  anchor: boolean
  /** Who bought it, as an index into the contacts (src/business/contacts.ts). Null: the store's own named shopper. */
  customer: number | null
  lines: OrderLineFact[]
  subtotal: number
  shipping: number
  total: number
}

/**
 * The totals the 60 anchor orders have always had, by days ago. Kept as they are:
 * a ticket's "your $1,180 order" and a Maropay payment for one of them must still be true.
 */
export const ANCHOR_TOTALS: readonly number[] = [
  1180, 1040, 1120, 890, 760, 820, 940,
  680, 590, 520, 610, 700, 640, 560,
  620, 730, 850, 960, 1040, 900, 810,
  720, 640, 560, 480, 520, 610, 680,
  740, 820,
  760, 700, 640, 580, 620, 690, 730,
  660, 590, 540, 500, 560, 620, 580,
  520, 480, 540, 610, 680, 720, 650,
  590, 540, 490, 450, 500, 560, 610,
  560, 520,
]

/** The number of the oldest order in the history. Checkout's own orders start at #20000 (Maropay). */
const FIRST_ORDER_NUMBER = 100_000

/** Orders over this are sent free; under it shipping is one of two flat rates. */
const FREE_SHIPPING_FROM = 150
/**
 * About one web order in six includes a scooter or an e-bike; the rest are gear, parts and servicing.
 * Tuned so the average order lands near BUSINESS.averageWebOrder (tests/business/ holds it there).
 */
const VEHICLE_ORDER_SHARE = 0.162
/** Regular customers are this many of the first contacts, and place this share of the orders. */
const REGULARS = 900
const REGULAR_ORDER_SHARE = 0.34

const cents = (amount: number): number => Math.round(amount * 100) / 100

/** A product index drawn from `indexes` by how often each is bought. */
function draw(indexes: readonly number[], next: () => number): number {
  const total = indexes.reduce((sum, index) => sum + CATALOGUE[index]!.demand, 0)
  let at = next() * total
  for (const index of indexes) {
    at -= CATALOGUE[index]!.demand
    if (at <= 0) return index
  }
  return indexes[indexes.length - 1]!
}

/** A basket: one vehicle with perhaps an add-on, or one to three items of gear. */
function basket(next: () => number): OrderLineFact[] {
  const lines: OrderLineFact[] = []
  const add = (product: number, qty: number): void => {
    const held = lines.find((line) => line.product === product)
    if (held) held.qty += qty
    else lines.push({ product, qty, price: CATALOGUE[product]!.price })
  }
  if (next() < VEHICLE_ORDER_SHARE) {
    add(draw(VEHICLE_INDEXES, next), 1)
    if (next() < 0.55) add(draw(GEAR_INDEXES, next), 1)
    return lines
  }
  const count = next() < 0.5 ? 1 : next() < 0.72 ? 2 : 3
  for (let i = 0; i < count; i++) add(draw(GEAR_INDEXES, next), next() < 0.82 ? 1 : 2)
  return lines
}

function priced(lines: OrderLineFact[], next: () => number): Pick<OrderFact, 'lines' | 'subtotal' | 'shipping' | 'total'> {
  const subtotal = cents(lines.reduce((sum, line) => sum + line.price * line.qty, 0))
  const shipping = subtotal >= FREE_SHIPPING_FROM ? 0 : next() < 0.7 ? 4.99 : 7.99
  return { lines, subtotal, shipping, total: cents(subtotal + shipping) }
}

/** The least an anchor order paid for delivery; the most is this plus the cheapest product. */
const ANCHOR_SHIPPING_FROM = 4.99

/**
 * An anchor's lines: a scooter or two and gear at their catalogue prices, filled until what is left of the
 * total it has always had is a delivery charge. (Its lines used to be any products at any prices, and
 * did not add up to the total.)
 */
function anchorOrder(daysAgo: number): Pick<OrderFact, 'lines' | 'subtotal' | 'shipping' | 'total'> {
  const next = seeded(7001 + daysAgo * 31)
  // The first number of nearby seeds is nearly the same; without this every anchor picks the same scooter.
  next()
  const total = ANCHOR_TOTALS[daysAgo]!
  const lines: OrderLineFact[] = []
  let left = total
  /** The dearest few of `indexes` that still fit, one of them picked. */
  const add = (indexes: readonly number[], among: number): boolean => {
    const fits = indexes
      .filter((index) => CATALOGUE[index]!.price <= left - ANCHOR_SHIPPING_FROM)
      // No more than two of anything: three spare batteries is a basket nobody places.
      .filter((index) => (lines.find((line) => line.product === index)?.qty ?? 0) < 2)
      .sort((x, y) => CATALOGUE[y]!.price - CATALOGUE[x]!.price)
      .slice(0, among)
    if (!fits.length) return false
    const product = fits[Math.floor(next() * fits.length)]!
    const held = lines.find((line) => line.product === product)
    if (held) held.qty++
    else lines.push({ product, qty: 1, price: CATALOGUE[product]!.price })
    left = cents(left - CATALOGUE[product]!.price)
    return true
  }
  add(VEHICLE_INDEXES, 4)
  // A large order is two riders kitted out at once.
  if (left > 420) add(VEHICLE_INDEXES, 2)
  while (add(GEAR_INDEXES, 4)) { /* until nothing more fits */ }
  return { lines, subtotal: cents(total - left), shipping: left, total }
}

/** A refund follows a delivery: it is given back this many days after the order. */
export const REFUNDED_AFTER_DAYS = 3

/**
 * Where a generated order has got to. Nearly all are paid, packed and sent within two days; a few are
 * cancelled, sent back or held. (The anchors cycle through every state instead, so each state has an
 * order to show; tickets are written about particular ones.)
 */
function progress(id: number, daysAgo: number): Pick<OrderFact, 'status' | 'fulfilment'> {
  const next = seeded(id * 7919 + 13)
  next()
  const fate = next()
  if (fate < 0.025) return { status: 'Cancelled', fulfilment: 'Cancelled' }
  // So nothing from the last few days has one yet.
  if (fate < 0.055 && daysAgo >= REFUNDED_AFTER_DAYS) return { status: 'Refunded', fulfilment: next() < 0.4 ? 'Return Requested' : 'Shipped' }
  if (fate < 0.065 && daysAgo <= 5) return { status: 'On Hold', fulfilment: 'Unapproved' }
  const sent = daysAgo >= 3 || (daysAgo === 2 && next() < 0.85) || (daysAgo === 1 && next() < 0.5)
  if (sent) return { status: 'Completed', fulfilment: 'Shipped' }
  return { status: 'Processing', fulfilment: daysAgo === 0 && next() < 0.6 ? 'Not Ready' : 'Ready For Fulfillment' }
}

let built: OrderFact[] | null = null

/** Every web order of the last year, newest day first; within a day, the anchor then by time. */
export function webOrderFacts(): readonly OrderFact[] {
  if (built) return built
  const facts: OrderFact[] = []
  let nextId = ANCHOR_TOTALS.length + 1
  for (let daysAgo = 0; daysAgo < BUSINESS.historyDays; daysAgo++) {
    const next = seeded(90001 + daysAgo * 977)
    // The anchor is the day's first order; it has always been order id daysAgo + 1, and the store dates it itself.
    const anchor: OrderFact | null = daysAgo < ANCHOR_TOTALS.length ? {
      id: daysAgo + 1, number: '', daysAgo, minute: 0, anchor: true, customer: null,
      status: ORDER_STATUSES[daysAgo % ORDER_STATUSES.length]!,
      fulfilment: FULFILMENT_STATUSES[daysAgo % FULFILMENT_STATUSES.length]!,
      ...anchorOrder(daysAgo),
    } : null
    const day: OrderFact[] = []
    const target = webRevenueTarget(daysAgo)
    let taken = anchor?.total ?? 0
    // Orders are drawn until the day is full. One that would overshoot the day by more than it
    // undershoots is not placed (a $1,899 e-bike at closing time); after a few of those the day is done.
    for (let misses = 0; misses < 12 && target - taken > 10;) {
      const order = priced(basket(next), next)
      if (taken + order.total / 2 > target) { misses++; continue }
      taken += order.total
      day.push({
        id: 0, number: '', daysAgo, anchor: false, status: 'Completed', fulfilment: 'Shipped',
        // Trading runs from about 8 in the morning to 11 at night.
        minute: 8 * 60 + Math.floor(next() * 15 * 60),
        customer: next() < REGULAR_ORDER_SHARE ? Math.floor(next() * REGULARS) : Math.floor(next() * BUSINESS.contacts),
        ...order,
      })
    }
    day.sort((a, b) => a.minute - b.minute)
    for (const order of day) {
      // Reserve checkout IDs (20000+) and keep historical orders below POS (100000).
      if (nextId === 10_000) nextId = 30_000
      order.id = nextId++
      Object.assign(order, progress(order.id, daysAgo))
    }
    if (anchor) facts.push(anchor)
    facts.push(...day)
  }
  // Order numbers count up in the order the orders were placed, as a shop's do: the oldest is #100000.
  // (They used to follow the ids, so today's first order had the lowest number of all.)
  const placed = [...facts].sort((a, b) => b.daysAgo - a.daysAgo || a.minute - b.minute || a.id - b.id)
  placed.forEach((order, i) => { order.number = `#${FIRST_ORDER_NUMBER + i}` })
  built = facts
  return facts
}
