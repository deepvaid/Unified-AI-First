// What the shop's five stores sold at their registers over the last year: about nineteen sales a
// day between them, coming to the business's in-store revenue (src/business/profile.ts).
//
// The app used to hold 22 in-store sales spread over two months, while every store claimed thousands
// of dollars "today" and the Retail dashboard multiplied the web orders by 0.42 to get a revenue
// figure. The store (useCommerce) turns each fact into an order beside the 22 it has always had.
//
// The stores sell the register's own clothing range, as agreed (the web shop sells scooters).
//
// Everything is keyed by "days ago" (0 is today), like the web orders.
//
// Pure, and imports by relative `.ts` path so node:test can load it (tests/business/).

import { BUSINESS, WEEK_SHAPE } from './profile.ts'
import { seeded } from './random.ts'

export interface StoreProduct {
  sku: string
  name: string
  /** The shelf price, before tax. */
  price: number
  /** What the shop paid for it. */
  cost: number
  /** How often it is bought against the others. */
  demand: number
}

/** The register's range, with the prices and costs of the store's price list. */
export const STORE_PRODUCTS: readonly StoreProduct[] = [
  { sku: 'TEE-001-BLK-M', name: 'Classic crew tee — Black', price: 39, cost: 12, demand: 30 },
  { sku: 'TEE-001-WHT-M', name: 'Classic crew tee — White', price: 39, cost: 12, demand: 22 },
  { sku: 'CAP-001-NVY', name: 'Cap — Navy', price: 35, cost: 9, demand: 26 },
  { sku: 'HOOD-101-GRY-L', name: 'Pullover hoodie — Grey, L', price: 89, cost: 28, demand: 14 },
  { sku: 'JEAN-512-DRK-32', name: 'Slim denim — Dark, 32', price: 129, cost: 42, demand: 12 },
  { sku: 'SNEAK-A1-WHT-10', name: 'Court sneaker — White, 10', price: 159, cost: 58, demand: 8 },
  { sku: 'JACK-220-OLI-M', name: 'Field jacket — Olive, M', price: 219, cost: 78, demand: 5 },
  { sku: 'BAG-LTH-BLK', name: 'Leather tote — Black', price: 249, cost: 92, demand: 3 },
]

/** A register total is the shelf prices plus this much tax. */
export const STORE_TAX = 0.1

export interface Store {
  /** The location's id (useRetail). */
  id: string
  /** Its share of in-store revenue. The five add up to 1. */
  share: number
  registers: readonly string[]
  staff: readonly string[]
  /** Loyalty members whose home store this is (useContacts). */
  members: readonly string[]
}

export const STORES: readonly Store[] = [
  { id: 'loc-bondi', share: 0.24, registers: ['reg-bondi-1', 'reg-bondi-2', 'reg-bondi-3'], staff: ['assoc-1', 'assoc-3', 'assoc-2'], members: ['Hannah Cole', "Liam O'Connor", 'Mia Tan', 'Zoe Patel'] },
  { id: 'loc-chadstone', share: 0.18, registers: ['reg-chad-1', 'reg-chad-2'], staff: ['assoc-4', 'assoc-2'], members: ['Aria Singh', 'Lucas Chen', 'Ivy Nguyen'] },
  { id: 'loc-auckland', share: 0.09, registers: ['reg-auck-1', 'reg-auck-2'], staff: ['assoc-6'], members: [] },
  { id: 'loc-robson', share: 0.13, registers: ['reg-robson-1', 'reg-robson-2'], staff: ['assoc-9'], members: ['Olivia Tremblay', 'Arjun Gill'] },
  { id: 'loc-soho', share: 0.36, registers: ['reg-soho-1', 'reg-soho-2', 'reg-soho-3'], staff: ['assoc-7', 'assoc-8'], members: ['Henry Adler', 'Maya Diaz', 'Owen Castillo'] },
]

export type StoreSaleStatus = 'completed' | 'refunded' | 'partial_refund' | 'voided' | 'suspended'
export type StoreTender = 'card' | 'cash' | 'tap_to_pay' | 'gift_card' | 'split'

export interface StoreSaleFact {
  /** 0 is today. */
  daysAgo: number
  /** Minutes after midnight, store time. */
  minute: number
  locationId: string
  registerId: string
  staffId: string
  /** A loyalty member, or undefined for a walk-in customer. */
  customerName?: string
  tender: StoreTender
  status: StoreSaleStatus
  /** Index into STORE_PRODUCTS, and how many. */
  lines: Array<{ product: number; qty: number }>
  /** A markdown at the till on the whole sale, in percent (0 for most). */
  discountPct: number
  /** Shelf prices less the markdown, and that plus tax: what was rung up. */
  subtotal: number
  gross: number
}

const cents = (amount: number): number => Math.round(amount * 100) / 100

function weighted<T>(options: readonly (readonly [T, number])[], at: number): T {
  let left = at * options.reduce((sum, [, weight]) => sum + weight, 0)
  for (const [option, weight] of options) {
    left -= weight
    if (left <= 0) return option
  }
  return options[options.length - 1]![0]
}

const PRODUCT_WEIGHTS = STORE_PRODUCTS.map((product, index) => [index, product.demand] as const)
const TENDERS: readonly (readonly [StoreTender, number])[] = [['card', 45], ['tap_to_pay', 30], ['cash', 20], ['gift_card', 3], ['split', 2]]

/** What the store `store` aims to ring up `daysAgo` days ago, tax included. */
export function storeRevenueTarget(store: Store, daysAgo: number): number {
  const window = daysAgo >= 30 && daysAgo < 60 ? BUSINESS.previousWindowShare : 1
  return (BUSINESS.storeRevenue30d / 30) * store.share * window * WEEK_SHAPE[daysAgo % 7]!
}

let built: StoreSaleFact[] | null = null

/** Every generated in-store sale of the last year, newest day first; within a day, by store then time. */
export function storeSaleFacts(): readonly StoreSaleFact[] {
  if (built) return built
  const facts: StoreSaleFact[] = []
  STORES.forEach((store, storeIndex) => {
    // A small store rings up two or three sales a day, so a day lands well over or under its figure.
    // What it was over or under is carried to the next day, oldest day first, and the month comes out right.
    let carried = 0
    for (let daysAgo = BUSINESS.historyDays - 1; daysAgo >= 0; daysAgo--) {
      // The seed was picked so that today reads as an ordinary good day against yesterday (sales, sales
      // count and basket each a few percent up): with twenty-odd sales a day, most seeds swing one of
      // them by a third, and that swing would sit on Retail's home page for good.
      const next = seeded(40053 + daysAgo * 613 + storeIndex * 7919)
      next()
      const target = storeRevenueTarget(store, daysAgo) + carried
      const day: StoreSaleFact[] = []
      let taken = 0
      // Sales are rung up until the store has had its day; one that would overshoot by more than it
      // undershoots is not made, and after a few of those the doors close. No day passes without a sale.
      for (let misses = 0; misses < 8 && (target - taken > 20 || !day.length);) {
        const count = next() < 0.65 ? 1 : next() < 0.8 ? 2 : 3
        const lines: StoreSaleFact['lines'] = []
        for (let i = 0; i < count; i++) {
          const product = weighted(PRODUCT_WEIGHTS, next())
          const held = lines.find((line) => line.product === product)
          if (held) held.qty += 1
          else lines.push({ product, qty: next() < 0.9 ? 1 : 2 })
        }
        const discountPct = next() < 0.1 ? weighted([[10, 5], [15, 3], [20, 2]] as const, next()) : 0
        const subtotal = cents(lines.reduce((sum, line) => sum + STORE_PRODUCTS[line.product]!.price * line.qty, 0) * (1 - discountPct / 100))
        const gross = cents(subtotal * (1 + STORE_TAX))
        const fate = next()
        // A refund is for a sale of an earlier day; a sale is only parked while the customer is in the shop.
        const status: StoreSaleStatus = fate < 0.015 ? 'voided'
          : fate < 0.035 && daysAgo > 0 ? 'refunded'
            : fate < 0.05 && daysAgo > 0 ? 'partial_refund'
              : fate < 0.06 && daysAgo === 0 ? 'suspended' : 'completed'
        const adds = saleTotal({ status, gross })
        if (adds > 0 && day.length && taken + adds / 2 > target) { misses++; continue }
        taken += adds
        day.push({
          daysAgo,
          // The stores trade from 9 in the morning to 8 at night.
          minute: 9 * 60 + Math.floor(next() * 11 * 60),
          locationId: store.id,
          registerId: store.registers[Math.floor(next() * store.registers.length)]!,
          staffId: store.staff[Math.floor(next() * store.staff.length)]!,
          customerName: store.members.length && next() < 0.3 ? store.members[Math.floor(next() * store.members.length)] : undefined,
          tender: weighted(TENDERS, next()),
          status,
          lines,
          discountPct,
          subtotal,
          gross,
        })
      }
      carried = target - taken
      day.sort((a, b) => a.minute - b.minute)
      facts.push(...day)
    }
  })
  // Newest day first, like the web orders.
  facts.sort((a, b) => a.daysAgo - b.daysAgo)
  built = facts
  return facts
}

/** The sales rung up by `now`: a sale of today timed later than the clock has not happened yet. */
export function storeSalesSoFar(now: Date): readonly StoreSaleFact[] {
  const minute = now.getHours() * 60 + now.getMinutes()
  return storeSaleFacts().filter((sale) => sale.daysAgo > 0 || sale.minute <= minute)
}

/**
 * What a sale comes to on the books, as the store records it: its total, nothing for one voided at the
 * register, and a refund in full as a minus (the money went back).
 */
export function saleTotal(sale: Pick<StoreSaleFact, 'status' | 'gross'>): number {
  return sale.status === 'voided' ? 0 : sale.status === 'refunded' ? -sale.gross : sale.gross
}
