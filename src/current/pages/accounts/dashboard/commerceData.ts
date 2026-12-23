// Dashboard › Commerce's figures (docs/current-app/specs/dashboard-commerce.md): one row a day for each
// store, and every card's figures worked out from those rows, so they agree with each other: the
// statuses add up to the orders, net revenue is gross sales less discounts and refunds, the average
// order is net revenue over the orders, gross profit is net revenue less the cost of goods.
//
// The Online Store's days are the demo business's web orders (src/business/orders.ts) and POS's its
// in-store sales (src/business/storeSales.ts): the year the business holds.
// The other web stores (the target app's demo stores) hold no orders here: their days are drawn
// from a profile each (size, average order, discounts, refunds, cost of goods).
// Every store also has the year before, a little smaller, so any range can be compared with the
// period before it or with the same dates a year earlier.
// Pure TS.
import { webOrderFacts } from '@/business/orders'
import { BUSINESS, webRevenueTarget } from '@/business/profile'
import { CATALOGUE, isVehicle } from '@/business/catalogue'
import { seeded } from '@/business/random'
import { STORE_PRODUCTS, storeSalesSoFar } from '@/business/storeSales'
import { isoDate } from '../../../kit/seed'
import { WEB_STORES, type WebStore } from '../../../kit/stores'
import { TODAY, cents, dateAgo, daysAgoOf, dollars, monD } from './data'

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

// ─── The date filter ───────────────────────────────────────────────

export type CommercePreset =
  | 'today' | 'yesterday' | 'last_7_days' | 'last_30_days' | 'last_90_days'
  | 'month_to_date' | 'quarter_to_date' | 'year_to_date' | 'custom'
/** The ranges the date menu offers; a hairline parts one group from the next. */
export const COMMERCE_PRESETS: { value: CommercePreset; title: string; group: string }[] = [
  { value: 'today', title: 'Today', group: 'day' },
  { value: 'yesterday', title: 'Yesterday', group: 'day' },
  { value: 'last_7_days', title: 'Last 7 days', group: 'last' },
  { value: 'last_30_days', title: 'Last 30 days', group: 'last' },
  { value: 'last_90_days', title: 'Last 90 days', group: 'last' },
  { value: 'month_to_date', title: 'Month to date', group: 'to_date' },
  { value: 'quarter_to_date', title: 'Quarter to date', group: 'to_date' },
  { value: 'year_to_date', title: 'Year to date', group: 'to_date' },
  { value: 'custom', title: 'Custom range', group: 'custom' },
]

export type CommerceGrain = 'daily' | 'weekly' | 'monthly'
export const COMMERCE_GRAINS: { value: CommerceGrain; title: string }[] = [
  { value: 'daily', title: 'Daily' },
  { value: 'weekly', title: 'Weekly' },
  { value: 'monthly', title: 'Monthly' },
]

export type CommerceComparison = 'none' | 'previous_period' | 'previous_year'
export const COMMERCE_COMPARISONS: { value: CommerceComparison; title: string }[] = [
  { value: 'none', title: 'No comparison' },
  { value: 'previous_period', title: 'Previous period' },
  { value: 'previous_year', title: 'Previous year' },
]

/** What the dashboard shows: a range of days ("2026-12-15"), how the charts group them, and what they are set against. */
export interface CommerceFilters {
  preset: CommercePreset
  start: string
  end: string
  grain: CommerceGrain
  comparison: CommerceComparison
}

/** The year the business holds, and the year before it for comparisons. */
const YEAR = BUSINESS.historyDays
const HISTORY = YEAR * 2
/** Last year's sales against this year's: the shop has grown. */
const LAST_YEAR_SHARE = 0.84

/** The first and last day a range can take. */
export const EARLIEST_DAY = isoDate(dateAgo(YEAR - 1))
export const LATEST_DAY = isoDate(TODAY)

/** The days a preset covers; a custom range keeps the dates it was given. */
export function presetDates(preset: Exclude<CommercePreset, 'custom'>): { start: string; end: string } {
  const range = (start: Date, end = TODAY) => ({ start: isoDate(start), end: isoDate(end) })
  switch (preset) {
    case 'today': return range(TODAY)
    case 'yesterday': return range(dateAgo(1), dateAgo(1))
    case 'last_7_days': return range(dateAgo(6))
    case 'last_30_days': return range(dateAgo(29))
    case 'last_90_days': return range(dateAgo(89))
    case 'month_to_date': return range(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1))
    case 'quarter_to_date': return range(new Date(TODAY.getFullYear(), Math.floor(TODAY.getMonth() / 3) * 3, 1))
    case 'year_to_date': return range(new Date(TODAY.getFullYear(), 0, 1))
  }
}

export function commerceFilters(preset: Exclude<CommercePreset, 'custom'>, grain: CommerceGrain = 'daily', comparison: CommerceComparison = 'previous_period'): CommerceFilters {
  return { preset, ...presetDates(preset), grain, comparison }
}

/** A span of days, counted in days ago: `from` is its last day, `to` its first. */
export interface Span {
  from: number
  to: number
}

/**
 * The days a filter shows, kept inside the year held, and the days they are set against: the same
 * dates a year earlier, or the same number of days straight before (also what growth is measured
 * against when the filter compares with nothing).
 */
export function commerceWindow(filters: CommerceFilters): { shown: Span; before: Span; days: number } {
  const held = (iso: string) => {
    const daysAgo = daysAgoOf(new Date(`${iso}T00:00:00`))
    return Number.isFinite(daysAgo) ? Math.min(YEAR - 1, Math.max(0, daysAgo)) : 0
  }
  const a = held(filters.start)
  const b = held(filters.end)
  const shown = { from: Math.min(a, b), to: Math.max(a, b) }
  const days = shown.to - shown.from + 1
  const last = dateAgo(shown.from)
  const yearBack = daysAgoOf(new Date(last.getFullYear() - 1, last.getMonth(), last.getDate())) - shown.from
  const back = filters.comparison === 'previous_year' ? yearBack : days
  return { shown, before: { from: shown.from + back, to: shown.to + back }, days }
}

const RANGE_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short' })
const MONTH_YEAR = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' })

/** "Nov 16 – Dec 15, 2026", "Dec 15, 2026", or both years when the span crosses one. */
export function spanText(span: Span): string {
  const start = dateAgo(span.to)
  const end = dateAgo(span.from)
  if (span.from === span.to) return RANGE_DATE.format(end)
  return `${start.getFullYear() === end.getFullYear() ? monD(start) : RANGE_DATE.format(start)} – ${RANGE_DATE.format(end)}`
}

/** The filter's name on its button: the preset, or a custom range's dates. */
export function filtersTitle(filters: CommerceFilters): string {
  return filters.preset === 'custom' ? spanText(commerceWindow(filters).shown) : COMMERCE_PRESETS.find((p) => p.value === filters.preset)!.title
}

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

/** Each count of `total` shared over `weights` in whole numbers that still add up (largest remainder). */
function share(total: number, weights: readonly number[]): number[] {
  const raw = weights.map((w) => total * w)
  const parts = raw.map(Math.floor)
  const left = raw.map((value, i) => ({ i, rest: value - parts[i]! })).sort((x, y) => y.rest - x.rest)
  for (let k = 0, short = total - parts.reduce((sum, n) => sum + n, 0); k < short; k++) parts[left[k]!.i]!++
  return parts
}

const COUNTS = ['completed', 'inTransit', 'pending', 'canceled', 'refundCount', 'newCustomers', 'returningCustomers'] as const
const MONEY = ['gross', 'discounts', 'refunds', 'cogs'] as const

/** Several days as one. */
function together(days: readonly CommerceDay[]): CommerceDay {
  const all = blank(days[0]?.daysAgo ?? 0)
  for (const d of days) for (const key of [...COUNTS, ...MONEY]) all[key] += d[key]
  return all
}

/**
 * The year before the one the business holds: each day follows the same weekday a year on, a little
 * smaller, with its orders all settled.
 */
function yearBefore(known: readonly CommerceDay[], seed: number): CommerceDay[] {
  return Array.from({ length: YEAR }, (_, i) => {
    const daysAgo = YEAR + i
    // 51 weeks back from a day past the last week, whose orders are still being packed.
    const from = known[7 + (daysAgo % 357)]!
    const next = seeded(69069 + daysAgo * 131 + seed * 7919)
    // The first number of neighbouring seeds is nearly the same; the second is not.
    next()
    const size = LAST_YEAR_SHARE * (0.92 + 0.16 * next())
    const some = (n: number) => Math.round(n * size)
    const then = blank(daysAgo)
    then.completed = some(from.completed + from.inTransit)
    then.pending = some(from.pending)
    then.canceled = some(from.canceled)
    then.refundCount = some(from.refundCount)
    then.newCustomers = some(from.newCustomers)
    then.returningCustomers = some(from.returningCustomers)
    then.gross = round2(from.gross * size)
    then.discounts = round2(from.discounts * size)
    then.refunds = from.refundCount ? round2((from.refunds / from.refundCount) * then.refundCount) : 0
    then.cogs = round2(from.cogs * size)
    return then
  })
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
  for (const sale of [...storeSalesSoFar(new Date())].sort((a, b) => b.daysAgo - a.daysAgo || a.minute - b.minute)) {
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
    const target = webRevenueTarget(daysAgo) * (daysAgo < YEAR ? 1 : LAST_YEAR_SHARE) * profile.size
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

/** The store's days, today first: the year held, then the year before. */
export function commerceDays(store: CommerceStore): readonly CommerceDay[] {
  let days = histories.get(store)
  if (!days) {
    if (store === 'online' || store === 'pos') {
      const known = store === 'online' ? onlineHistory() : posHistory()
      days = [...known, ...yearBefore(known, store === 'online' ? 3 : 5)]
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
  series: { name: string; data: number[]; isComparison?: boolean }[]
}

/** A figure against the days it is compared with ("+4.2%"), and whether the move is good news. */
export interface Change {
  text: string
  good: boolean
}

const count = (n: number) => Math.round(n).toLocaleString('en-US')
const pct = (n: number) => `${(n * 100).toFixed(1)}%`
const minus = (n: number) => `-${cents(n)}`

/** A figure against what it was: a percent, or points for a share; none where there was nothing before. */
function changeOf(now: number, then: number, as: { points?: boolean; lowerIsBetter?: boolean } = {}): Change | undefined {
  if (!as.points && !then) return undefined
  const moved = Math.round((as.points ? now - then : (now - then) / then) * 1000) / 10
  return { text: `${moved >= 0 ? '+' : ''}${moved.toFixed(1)}${as.points ? ' pts' : '%'}`, good: as.lowerIsBetter ? moved <= 0 : moved >= 0 }
}

/** A span's totals, and the figures worked out from them. */
function figures(days: readonly CommerceDay[]) {
  const all = together(days)
  const net = netOf(all)
  const orders = ordersOf(all)
  return {
    ...all,
    net,
    orders,
    profit: net - all.cogs,
    incomplete: all.pending + all.canceled,
    average: orders ? net / orders : 0,
    margin: net ? (net - all.cogs) / net : 0,
  }
}

// How a day's sales fall over its hours: quiet overnight, a late-morning and an evening peak.
const HOUR_WEIGHTS = [0.6, 0.4, 0.3, 0.25, 0.25, 0.35, 0.6, 1.1, 1.9, 2.8, 3.4, 3.7, 3.6, 3.3, 3.1, 3.0, 3.2, 3.6, 4.1, 4.4, 4.0, 3.2, 2.1, 1.2]
const HOUR_SHARES = HOUR_WEIGHTS.map((weight) => weight / HOUR_WEIGHTS.reduce((total, w) => total + w, 0))
const HOUR_LABELS = HOUR_SHARES.map((_, hour) => `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`)

/** One day as its 24 hours: orders in whole numbers, and the money with the orders it came from. */
function hours(d: CommerceDay): CommerceDay[] {
  const counts = COUNTS.map((key) => share(d[key], HOUR_SHARES))
  const kept = (row: CommerceDay) => row.completed + row.inTransit + row.pending
  return HOUR_SHARES.map((weight, hour) => {
    const row = blank(d.daysAgo)
    COUNTS.forEach((key, k) => (row[key] = counts[k]![hour]!))
    const part = kept(d) ? kept(row) / kept(d) : weight
    row.gross = d.gross * part
    row.discounts = d.discounts * part
    row.cogs = d.cogs * part
    row.refunds = d.refundCount ? d.refunds * (row.refundCount / d.refundCount) : d.refunds * part
    return row
  })
}

type Unit = 'hour' | 'day' | 'week' | 'month'
const EVERY: Record<Unit, string> = { hour: 'hourly', day: 'daily', week: 'weekly', month: 'monthly' }

/**
 * A range cut into a chart's points: its hours when it is one day, else its days, weeks (from
 * Sunday) or months. `cut` cuts any span of the same length at the same places, so the days a range
 * is compared with line up with it point for point.
 */
function points(days: readonly CommerceDay[], grain: CommerceGrain): { unit: Unit; labels: string[]; cut: (span: readonly CommerceDay[]) => CommerceDay[] } {
  if (days.length === 1) return { unit: 'hour', labels: HOUR_LABELS, cut: (span) => hours(span[0]!) }
  const groups: CommerceDay[][] = []
  let last = ''
  for (const d of days) {
    const date = dateAgo(d.daysAgo)
    const key = grain === 'monthly' ? `${date.getFullYear()}-${date.getMonth()}` : grain === 'weekly' ? `${d.daysAgo + date.getDay()}` : `${d.daysAgo}`
    if (key !== last) groups.push([])
    last = key
    groups[groups.length - 1]!.push(d)
  }
  const month = dateAgo(days[0]!.daysAgo).getFullYear() === dateAgo(days[days.length - 1]!.daysAgo).getFullYear() ? MONTH : MONTH_YEAR
  return {
    unit: grain === 'monthly' ? 'month' : grain === 'weekly' ? 'week' : 'day',
    labels: groups.map(([first]) => (grain === 'monthly' ? month.format(dateAgo(first!.daysAgo)) : monD(dateAgo(first!.daysAgo)))),
    cut: (span) => {
      let at = 0
      return groups.map((group) => {
        const rows = span.slice(at, at + group.length)
        at += group.length
        return together(rows)
      })
    },
  }
}

/** Every card's figures for one store under one date filter. */
export function commerceCards(store: CommerceStore, filters: CommerceFilters) {
  const all = commerceDays(store)
  const window = commerceWindow(filters)
  // Oldest first, as the charts run.
  const span = (s: Span) => all.slice(s.from, s.to + 1).reverse()
  const days = span(window.shown)
  const before = span(window.before)
  const comparing = filters.comparison !== 'none'
  const { unit, labels, cut } = points(days, filters.grain)
  const rows = cut(days)
  const rowsBefore = comparing ? cut(before) : null
  const beforeName = filters.comparison === 'previous_year' ? 'Previous year' : 'Previous period'
  const series = (as: Series['unit'], lines: [name: string, of: (d: CommerceDay) => number][]): Series => ({
    kind: 'series',
    unit: as,
    labels,
    series: [
      ...lines.map(([name, of]) => ({ name, data: rows.map((d) => round2(of(d))) })),
      // A chart of one line also draws the days it is compared with.
      ...(rowsBefore && lines.length === 1 ? [{ name: beforeName, data: rowsBefore.map((d) => round2(lines[0]![1](d))), isComparison: true }] : []),
    ],
  })

  const now = figures(days)
  const then = figures(before)
  /** The change a card shows, when the filter compares with something. */
  const change = (of: (f: typeof now) => number, as?: Parameters<typeof changeOf>[2]) => (comparing ? changeOf(of(now), of(then), as) : undefined)
  const ofOrders = (n: number) => (now.orders ? n / now.orders : 0)
  const peakNet = Math.max(0, ...rows.map(netOf))

  const customers = (of: (d: CommerceDay) => number) => ({
    headline: count(of(now)),
    change: change(of),
    footer: [
      { label: `Avg per ${unit}`, value: count(of(now) / rows.length) },
      { label: `Peak ${unit}`, value: count(Math.max(0, ...rows.map(of))) },
      { label: 'Growth rate', value: changeOf(of(now), of(then))?.text ?? '—' },
    ] as Stat[],
  })
  const ordersChange = change((f) => f.orders)

  return {
    netRevenue: {
      headline: cents(now.net),
      change: change((f) => f.net),
      spark: rows.map(netOf),
      footer: [
        { label: 'Gross sales', value: cents(now.gross) },
        { label: 'Discounts', value: minus(now.discounts), tone: 'warning' },
        { label: 'Refunds', value: minus(now.refunds), tone: 'warning' },
      ] as Stat[],
    },
    totalOrders: {
      kind: 'bar_list' as const,
      headline: { value: count(now.orders), delta: ordersChange?.text, deltaPositive: ordersChange?.good },
      rows: ([['Completed', now.completed], ['In transit', now.inTransit], ['Pending', now.pending], ['Canceled', now.canceled]] as const).map(([label, n]) => ({
        label,
        value: count(n),
        pct: Math.round(ofOrders(n) * 1000) / 10,
      })),
    },
    averageOrder: {
      headline: dollars(now.average),
      change: change((f) => f.average),
      spark: rows.map((d) => (ordersOf(d) ? netOf(d) / ordersOf(d) : 0)),
      footer: [
        { label: 'Net revenue', value: dollars(now.net) },
        { label: 'Total orders', value: count(now.orders) },
      ] as Stat[],
    },
    salesTrend: {
      subtitle: `${EVERY[unit][0]!.toUpperCase()}${EVERY[unit].slice(1)} revenue`,
      chart: series('currency', [['Revenue', netOf]]),
      footer: [
        { label: `Peak ${unit}`, value: dollars(peakNet) },
        { label: `Avg ${EVERY[unit]} revenue`, value: dollars(now.net / rows.length) },
      ] as Stat[],
    },
    incompleteOrders: {
      empty: now.incomplete === 0,
      donut: {
        kind: 'donut' as const,
        variant: 'ring' as const,
        centerValue: count(now.incomplete),
        centerCaption: 'Incomplete',
        segments: ([['Pending', now.pending], ['Canceled', now.canceled]] as const).map(([label, n]) => ({
          label,
          value: n,
          formattedValue: `${count(n)} · ${pct(now.incomplete ? n / now.incomplete : 0)}`,
        })),
      },
      footer: [
        { label: 'Incomplete orders', value: count(now.incomplete) },
        { label: 'Share of all orders', value: pct(ofOrders(now.incomplete)) },
      ] as Stat[],
    },
    orderSummary: {
      headline: count(now.orders),
      change: ordersChange,
      chart: series('count', [['Orders', ordersOf]]),
      footer: [
        { label: 'Completed', value: count(now.completed) },
        { label: 'Pending', value: count(now.pending) },
        { label: 'In transit', value: count(now.inTransit) },
      ] as Stat[],
    },
    salesBreakdown: {
      chart: series('currency', [['Net sales', netOf], ['Discounts', (d) => d.discounts], ['Refunds', (d) => d.refunds]]),
      footer: [
        { label: 'Net sales', value: cents(now.net) },
        { label: 'Discounts', value: cents(now.discounts) },
        { label: 'Refunds', value: cents(now.refunds) },
      ] as Stat[],
    },
    grossProfit: {
      headline: dollars(now.profit),
      change: change((f) => f.profit),
      chart: series('currency', [['Gross profit', (d) => netOf(d) - d.cogs]]),
      footer: [
        { label: 'Net revenue', value: dollars(now.net) },
        { label: 'Total COGS', value: dollars(now.cogs) },
        { label: 'Calculation', value: 'Revenue − COGS' },
      ] as Stat[],
    },
    grossMargin: {
      headline: pct(now.margin),
      change: change((f) => f.margin, { points: true }),
      chart: series('percent', [['Gross margin', (d) => (netOf(d) ? ((netOf(d) - d.cogs) / netOf(d)) * 100 : 0)]]),
      footer: [
        { label: 'Revenue', value: dollars(now.net) },
        { label: 'Gross profit', value: dollars(now.profit) },
      ] as Stat[],
    },
    newCustomers: { ...customers((d) => d.newCustomers), chart: series('count', [['New Customers', (d) => d.newCustomers]]) },
    returningCustomers: { ...customers((d) => d.returningCustomers), chart: series('count', [['Returning Customers', (d) => d.returningCustomers]]) },
    refunds: {
      headline: dollars(now.refunds),
      change: change((f) => f.refunds, { lowerIsBetter: true }),
      caption: `${count(now.refundCount)} ${now.refundCount === 1 ? 'refund' : 'refunds'}`,
      chart: series('currency', [['Refunds', (d) => d.refunds]]),
      footer: [
        { label: 'Avg refund', value: now.refundCount ? dollars(now.refunds / now.refundCount) : '—' },
        { label: 'Refund rate', value: now.orders ? pct(now.refundCount / now.orders) : '—' },
      ] as Stat[],
    },
  }
}
