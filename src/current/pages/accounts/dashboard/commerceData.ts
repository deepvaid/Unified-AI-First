// Dashboard › Commerce's figures (docs/current-app/specs/dashboard-commerce.md): one row a day for each
// store, and every card's figures worked out from those rows, so they agree with each other: the
// statuses add up to the orders, net revenue is gross sales less discounts and refunds, the average
// order is net revenue over the orders, gross profit is net revenue less the cost of goods.
//
// The Online Store's days are the demo business's web orders (src/business/orders.ts) and POS's its
// in-store sales (src/business/storeSales.ts); both hold 60 days, so days 60 to 89 ("Last 90 days")
// are drawn a day at a time from the revenue each store aims for and the shape of its own 60 days.
// The other web stores (the target app's demo stores) hold no orders here: their 90 days are drawn
// from a profile each (size, average order, discounts, refunds, cost of goods).
// Pure TS.
import { webOrderFacts } from '@/business/orders'
import { BUSINESS, webRevenueTarget } from '@/business/profile'
import { CATALOGUE, isVehicle } from '@/business/catalogue'
import { seeded } from '@/business/random'
import { STORES, STORE_PRODUCTS, storeRevenueTarget, storeSaleFacts } from '@/business/storeSales'
import { WEB_STORES, type WebStore } from '../../../kit/stores'
import { cents, dateAgo, dollars, monD } from './data'

export type CommerceStore = 'online' | 'pos' | WebStore['key']

export interface CommerceStoreOption {
  value: CommerceStore
  title: string
  /** Online stores list first in the picker, then the in-store register. */
  kind: 'online' | 'in_store'
  /** The web store's sales channel, whose storefront Open store opens. */
  channelId?: string
}

/**
 * The account's stores: its own Online Store and POS, and the web stores Sales Channels lists
 * (kit/stores.ts, the target app's demo stores), so the picker has the stores a merchant with several
 * sites would.
 */
export const COMMERCE_STORES: CommerceStoreOption[] = [
  { value: 'online', title: 'Online Store', kind: 'online' },
  ...WEB_STORES.map((store) => ({ value: store.key, title: store.title, kind: 'online' as const, channelId: store.channelId })),
  { value: 'pos', title: 'POS', kind: 'in_store' },
]

export type CommerceRange = 7 | 30 | 90
export const COMMERCE_RANGES: { value: CommerceRange; title: string }[] = [
  { value: 7, title: 'Last 7 days' },
  { value: 30, title: 'Last 30 days' },
  { value: 90, title: 'Last 90 days' },
]

const HISTORY = 90

export interface CommerceDay {
  daysAgo: number
  completed: number
  inTransit: number
  pending: number
  canceled: number
  /** Before discounts and refunds, in dollars. */
  gross: number
  discounts: number
  refunds: number
  refundCount: number
  /** What the goods sold cost the shop. */
  cogs: number
  /** Buyers placing their first order, and orders from buyers who had bought before. */
  newCustomers: number
  returningCustomers: number
}

const blank = (daysAgo: number): CommerceDay => ({
  daysAgo, completed: 0, inTransit: 0, pending: 0, canceled: 0, gross: 0, discounts: 0, refunds: 0, refundCount: 0, cogs: 0, newCustomers: 0, returningCustomers: 0,
})

const ordersOf = (d: CommerceDay) => d.completed + d.inTransit + d.pending + d.canceled
const netOf = (d: CommerceDay) => d.gross - d.discounts - d.refunds
const round2 = (n: number) => Math.round(n * 100) / 100

/** A product with no cost price on file: the share of its price catalogue.ts says such a product costs. */
const webCost = (index: number) => {
  const item = CATALOGUE[index]!
  return item.cost ?? item.price * (isVehicle(item) ? 0.7 : 0.5)
}

function onlineHistory(): CommerceDay[] {
  const days = Array.from({ length: BUSINESS.historyDays }, (_, d) => blank(d))
  const seen = new Set<number>()
  // Oldest first, so a buyer's first order is the one that makes them new.
  for (const order of [...webOrderFacts()].sort((a, b) => b.daysAgo - a.daysAgo || a.minute - b.minute)) {
    const day = days[order.daysAgo]!
    if (order.status === 'Cancelled') {
      day.canceled++
      continue
    }
    if (order.status === 'Processing' || order.status === 'On Hold') day.pending++
    else if (order.status === 'Completed' && order.fulfilment === 'Shipped' && order.daysAgo < 3) day.inTransit++
    else day.completed++
    day.gross += order.total
    if (order.status === 'Refunded') {
      day.refunds += order.total
      day.refundCount++
    } else {
      day.cogs += order.lines.reduce((sum, line) => sum + webCost(line.product) * line.qty, 0)
    }
    if (order.customer !== null) {
      if (seen.has(order.customer)) day.returningCustomers++
      else {
        seen.add(order.customer)
        day.newCustomers++
      }
    }
  }
  return days
}

function posHistory(): CommerceDay[] {
  const days = Array.from({ length: BUSINESS.historyDays }, (_, d) => blank(d))
  const seen = new Set<string>()
  for (const sale of [...storeSaleFacts()].sort((a, b) => b.daysAgo - a.daysAgo || a.minute - b.minute)) {
    const day = days[sale.daysAgo]!
    if (sale.status === 'voided') {
      day.canceled++
      continue
    }
    if (sale.status === 'suspended') day.pending++
    else day.completed++
    // Shelf prices before the till's markdown; tax is not the shop's revenue.
    const shelf = sale.lines.reduce((sum, line) => sum + STORE_PRODUCTS[line.product]!.price * line.qty, 0)
    const markdown = (shelf * sale.discountPct) / 100
    day.gross += shelf
    day.discounts += markdown
    if (sale.status === 'refunded' || sale.status === 'partial_refund') {
      day.refunds += sale.status === 'refunded' ? shelf - markdown : (shelf - markdown) / 2
      day.refundCount++
    }
    if (sale.status !== 'refunded') day.cogs += sale.lines.reduce((sum, line) => sum + STORE_PRODUCTS[line.product]!.cost * line.qty, 0)
    if (sale.customerName) {
      if (seen.has(sale.customerName)) day.returningCustomers++
      else {
        seen.add(sale.customerName)
        day.newCustomers++
      }
    }
  }
  return days
}

/**
 * Days 60 to 89, which the demo business does not hold: each day's revenue is what the store aimed
 * for then (the 30 days before the last 60 ran at the same share again), and its orders, statuses,
 * refunds, cost of goods and buyers follow the store's own days 30 to 59.
 */
function olderDays(store: CommerceStore, known: CommerceDay[]): CommerceDay[] {
  const ref = known.slice(30, 60)
  const total = (key: keyof CommerceDay) => ref.reduce((sum, d) => sum + d[key], 0)
  // Rates per order that was not canceled, and per dollar of gross sales.
  const kept = ref.reduce((sum, d) => sum + ordersOf(d), 0) - total('canceled') || 1
  const perOrder = {
    canceled: total('canceled') / kept,
    pending: total('pending') / kept,
    refundCount: total('refundCount') / kept,
    newCustomers: total('newCustomers') / kept,
    returning: total('returningCustomers') / kept,
  }
  const perDollar = {
    discounts: total('discounts') / (total('gross') || 1),
    refunds: total('refunds') / (total('gross') || 1),
    cogs: total('cogs') / (total('gross') || 1),
  }
  const averageGross = total('gross') / kept
  const days: CommerceDay[] = []
  for (let daysAgo = BUSINESS.historyDays; daysAgo < HISTORY; daysAgo++) {
    const next = seeded(61031 + daysAgo * 389 + (store === 'pos' ? 7 : 0))
    const target = (store === 'online'
      ? webRevenueTarget(daysAgo)
      : STORES.reduce((sum, s) => sum + storeRevenueTarget(s, daysAgo), 0)) * BUSINESS.previousWindowShare
    const keptOrders = Math.max(0, Math.round((target / averageGross) * (0.9 + 0.2 * next())))
    const some = (rate: number) => Math.round(keptOrders * rate * (0.8 + 0.4 * next()))
    const day = blank(daysAgo)
    day.canceled = some(perOrder.canceled)
    day.pending = Math.min(keptOrders, some(perOrder.pending))
    day.completed = keptOrders - day.pending
    day.gross = round2(keptOrders * averageGross * (0.95 + 0.1 * next()))
    // A day's mix moves its discounts and cost of goods a little either way.
    day.discounts = round2(day.gross * perDollar.discounts * (0.7 + 0.6 * next()))
    day.refundCount = some(perOrder.refundCount)
    day.refunds = round2(day.refundCount ? day.gross * perDollar.refunds : 0)
    day.cogs = round2(day.gross * perDollar.cogs * (0.94 + 0.12 * next()))
    day.newCustomers = some(perOrder.newCustomers)
    day.returningCustomers = some(perOrder.returning)
    days.push(day)
  }
  return days
}

/**
 * What one of the other web stores is like: its size against the Online Store, its average order,
 * and what share of its sales go on discounts, refunds and the cost of goods. Its days follow the
 * Online Store's week and its two 30-day windows.
 */
interface StoreProfile {
  /** Its daily revenue as a share of the Online Store's. */
  size: number
  averageOrder: number
  discounts: number
  /** Orders refunded, of those kept. */
  refunds: number
  cogs: number
  canceled: number
  pending: number
  /** Orders from first-time buyers, of those kept. */
  newBuyers: number
  seed: number
}

const PROFILES: Record<WebStore['key'], StoreProfile> = {
  vitaheal: { size: 0.34, averageOrder: 58, discounts: 0.11, refunds: 0.02, cogs: 0.29, canceled: 0.02, pending: 0.04, newBuyers: 0.38, seed: 11 },
  northfold: { size: 0.52, averageOrder: 96, discounts: 0.14, refunds: 0.07, cogs: 0.42, canceled: 0.03, pending: 0.05, newBuyers: 0.47, seed: 23 },
  torqline: { size: 0.41, averageOrder: 142, discounts: 0.06, refunds: 0.04, cogs: 0.56, canceled: 0.02, pending: 0.06, newBuyers: 0.33, seed: 37 },
  lumos: { size: 0.29, averageOrder: 312, discounts: 0.09, refunds: 0.05, cogs: 0.48, canceled: 0.04, pending: 0.07, newBuyers: 0.58, seed: 41 },
  aurora: { size: 0.44, averageOrder: 168, discounts: 0.12, refunds: 0.06, cogs: 0.45, canceled: 0.03, pending: 0.05, newBuyers: 0.51, seed: 53 },
  daybloom: { size: 0.19, averageOrder: 47, discounts: 0.13, refunds: 0.02, cogs: 0.31, canceled: 0.02, pending: 0.04, newBuyers: 0.35, seed: 67 },
  hallonvik: { size: 0.23, averageOrder: 418, discounts: 0.04, refunds: 0.01, cogs: 0.52, canceled: 0.01, pending: 0.09, newBuyers: 0.18, seed: 79 },
}

function profileDays(profile: StoreProfile): CommerceDay[] {
  const days: CommerceDay[] = []
  for (let daysAgo = 0; daysAgo < HISTORY; daysAgo++) {
    const next = seeded(48271 + daysAgo * 211 + profile.seed * 7919)
    const window = daysAgo < BUSINESS.historyDays ? 1 : BUSINESS.previousWindowShare
    const target = webRevenueTarget(daysAgo) * window * profile.size
    const kept = Math.max(0, Math.round((target / profile.averageOrder) * (0.85 + 0.3 * next())))
    const some = (rate: number) => Math.round(kept * rate * (0.6 + 0.8 * next()))
    const day = blank(daysAgo)
    day.canceled = some(profile.canceled)
    // The last few days' orders are still being packed and shipped.
    day.pending = Math.min(kept, some(profile.pending * (daysAgo < 3 ? 3 : 1)))
    day.inTransit = daysAgo < 3 ? Math.round((kept - day.pending) * 0.4) : 0
    day.completed = kept - day.pending - day.inTransit
    day.gross = round2(kept * profile.averageOrder * (0.92 + 0.16 * next()))
    day.discounts = round2(day.gross * profile.discounts * (0.7 + 0.6 * next()))
    day.refundCount = some(profile.refunds)
    day.refunds = round2(day.refundCount * profile.averageOrder * (0.8 + 0.3 * next()))
    day.cogs = round2((day.gross - day.discounts) * profile.cogs * (0.94 + 0.12 * next()))
    day.newCustomers = Math.min(kept, some(profile.newBuyers))
    day.returningCustomers = kept - day.newCustomers
    days.push(day)
  }
  return days
}

const histories = new Map<CommerceStore, CommerceDay[]>()

/** The store's last 90 days, today first. */
export function commerceDays(store: CommerceStore): readonly CommerceDay[] {
  let days = histories.get(store)
  if (!days) {
    if (store === 'online' || store === 'pos') {
      const known = store === 'online' ? onlineHistory() : posHistory()
      days = [...known, ...olderDays(store, known)]
    } else {
      days = profileDays(PROFILES[store])
    }
    histories.set(store, days)
  }
  return days
}

// ─── Cards ─────────────────────────────────────────────────────────

export interface Stat {
  label: string
  value: string
  tone?: 'warning'
}

export interface Series {
  kind: 'series'
  unit: 'currency' | 'count' | 'percent'
  labels: string[]
  series: { name: string; data: number[] }[]
}

const count = (n: number) => Math.round(n).toLocaleString('en-US')
const pct = (n: number) => `${(n * 100).toFixed(1)}%`
const minus = (n: number) => `-${cents(n)}`
const sum = (days: readonly CommerceDay[], of: (d: CommerceDay) => number) => days.reduce((total, d) => total + of(d), 0)

/** Growth of a total against the same number of days before; "—" where those days are not held. */
function growth(store: CommerceStore, range: CommerceRange, of: (d: CommerceDay) => number): string {
  const days = commerceDays(store)
  if (range * 2 > days.length) return '—'
  const now = sum(days.slice(0, range), of)
  const before = sum(days.slice(range, range * 2), of)
  if (!before) return '—'
  const change = (now - before) / before
  return `${change >= 0 ? '+' : ''}${(change * 100).toFixed(1)}%`
}

/** Every card's figures for one store over one range. */
export function commerceCards(store: CommerceStore, range: CommerceRange) {
  // Oldest first, as the charts run.
  const days = commerceDays(store).slice(0, range).reverse()
  const labels = days.map((d) => monD(dateAgo(d.daysAgo)))
  const series = (unit: Series['unit'], lines: [name: string, of: (d: CommerceDay) => number][]): Series => ({
    kind: 'series',
    unit,
    labels,
    series: lines.map(([name, of]) => ({ name, data: days.map((d) => round2(of(d))) })),
  })

  const gross = sum(days, (d) => d.gross)
  const discounts = sum(days, (d) => d.discounts)
  const refunds = sum(days, (d) => d.refunds)
  const net = gross - discounts - refunds
  const completed = sum(days, (d) => d.completed)
  const inTransit = sum(days, (d) => d.inTransit)
  const pending = sum(days, (d) => d.pending)
  const canceled = sum(days, (d) => d.canceled)
  const orders = completed + inTransit + pending + canceled
  const cogs = sum(days, (d) => d.cogs)
  const profit = net - cogs
  const refundCount = sum(days, (d) => d.refundCount)
  const incomplete = pending + canceled
  const dailyNet = days.map(netOf)
  const peakNet = Math.max(0, ...dailyNet)
  const share = (n: number) => (orders ? n / orders : 0)

  const customers = (of: (d: CommerceDay) => number) => {
    const total = sum(days, of)
    return {
      total,
      footer: [
        { label: 'Avg per day', value: count(total / days.length) },
        { label: 'Peak day', value: count(Math.max(0, ...days.map(of))) },
        { label: 'Growth rate', value: growth(store, range, of) },
      ],
    }
  }
  const newCustomers = customers((d) => d.newCustomers)
  const returningCustomers = customers((d) => d.returningCustomers)

  return {
    netRevenue: {
      headline: cents(net),
      spark: dailyNet,
      footer: [
        { label: 'Gross sales', value: cents(gross) },
        { label: 'Discounts', value: minus(discounts), tone: 'warning' },
        { label: 'Refunds', value: minus(refunds), tone: 'warning' },
      ] as Stat[],
    },
    totalOrders: {
      kind: 'bar_list' as const,
      headline: { value: count(orders) },
      rows: ([['Completed', completed], ['In transit', inTransit], ['Pending', pending], ['Canceled', canceled]] as const).map(([label, n]) => ({
        label,
        value: count(n),
        pct: Math.round(share(n) * 1000) / 10,
      })),
    },
    averageOrder: {
      headline: dollars(orders ? net / orders : 0),
      spark: days.map((d) => (ordersOf(d) ? netOf(d) / ordersOf(d) : 0)),
      footer: [
        { label: 'Net revenue', value: dollars(net) },
        { label: 'Total orders', value: count(orders) },
      ] as Stat[],
    },
    salesTrend: {
      chart: series('currency', [['Revenue', netOf]]),
      footer: [
        { label: 'Peak day', value: dollars(peakNet) },
        { label: 'Avg daily revenue', value: dollars(net / days.length) },
      ] as Stat[],
    },
    incompleteOrders: {
      empty: incomplete === 0,
      donut: {
        kind: 'donut' as const,
        variant: 'ring' as const,
        centerValue: count(incomplete),
        centerCaption: 'Incomplete',
        segments: ([['Pending', pending], ['Canceled', canceled]] as const).map(([label, n]) => ({
          label,
          value: n,
          formattedValue: `${count(n)} · ${pct(incomplete ? n / incomplete : 0)}`,
        })),
      },
      footer: [
        { label: 'Incomplete orders', value: count(incomplete) },
        { label: 'Share of all orders', value: pct(share(incomplete)) },
      ] as Stat[],
    },
    orderSummary: {
      headline: count(orders),
      chart: series('count', [['Orders', ordersOf]]),
      footer: [
        { label: 'Completed', value: count(completed) },
        { label: 'Pending', value: count(pending) },
        { label: 'In transit', value: count(inTransit) },
      ] as Stat[],
    },
    salesBreakdown: {
      chart: series('currency', [['Net sales', netOf], ['Discounts', (d) => d.discounts], ['Refunds', (d) => d.refunds]]),
      footer: [
        { label: 'Net sales', value: cents(net) },
        { label: 'Discounts', value: cents(discounts) },
        { label: 'Refunds', value: cents(refunds) },
      ] as Stat[],
    },
    grossProfit: {
      headline: dollars(profit),
      chart: series('currency', [['Gross profit', (d) => netOf(d) - d.cogs]]),
      footer: [
        { label: 'Net revenue', value: dollars(net) },
        { label: 'Total COGS', value: dollars(cogs) },
        { label: 'Calculation', value: 'Revenue − COGS' },
      ] as Stat[],
    },
    grossMargin: {
      headline: pct(net ? profit / net : 0),
      chart: series('percent', [['Gross margin', (d) => (netOf(d) ? ((netOf(d) - d.cogs) / netOf(d)) * 100 : 0)]]),
      footer: [
        { label: 'Revenue', value: dollars(net) },
        { label: 'Gross profit', value: dollars(profit) },
      ] as Stat[],
    },
    newCustomers: {
      headline: count(newCustomers.total),
      chart: series('count', [['New Customers', (d) => d.newCustomers]]),
      footer: newCustomers.footer,
    },
    returningCustomers: {
      headline: count(returningCustomers.total),
      chart: series('count', [['Returning Customers', (d) => d.returningCustomers]]),
      footer: returningCustomers.footer,
    },
    refunds: {
      headline: dollars(refunds),
      caption: `${count(refundCount)} ${refundCount === 1 ? 'refund' : 'refunds'}`,
      chart: series('currency', [['Refunds', (d) => d.refunds]]),
      footer: [
        { label: 'Avg refund', value: refundCount ? dollars(refunds / refundCount) : '—' },
        { label: 'Refund rate', value: orders ? pct(refundCount / orders) : '—' },
      ] as Stat[],
    },
  }
}
