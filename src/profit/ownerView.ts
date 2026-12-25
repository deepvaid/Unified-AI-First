// The owner view: this month so far, against the same days last month. The figures behind the Profit
// report's Overview and the dashboard's profit widgets: five headline figures, break-even against the
// month's fixed costs, each cost as a share of revenue, gross profit by product category, a watch list
// and up to three things to act on.
// Both pages draw them with the dashboard's own widgets, so the last part of this file hands each over
// in the shape its widget takes.
//
// Pure, like the statement it is built on (./statement.ts), so node:test can load it (tests/profit/).
// The sales come in as the statement's facts with a little more on each (the day, the buyer, the
// product), and "today" is passed in.

import { BUSINESS, adSpendBetween } from '../business/profile.ts'
import type { PaidSource } from '../business/profile.ts'
import type { DashboardBarListData, DashboardBreakdownData, DashboardGaugeData } from '../stores/dashboards/types.ts'
import { formatCurrency } from '../utils/formatCurrency.ts'
import { operatingTotal } from './inputs.ts'
import type { ProfitInputs } from './inputs.ts'
import { amountOf, bookOf, buildStatement, costShares, netOf, shareOf, soldFor } from './statement.ts'
import type { LineKey, SaleFact, SaleLine } from './statement.ts'

// ── What a sale is, to this view ─────────────────────────────────────────────

export interface OwnerLine extends SaleLine {
  /** The product's category; null for a product outside the shop's catalogue. */
  category: string | null
  sku: string
  qty: number
}

export interface OwnerSale extends SaleFact {
  lines: OwnerLine[]
  lost?: OwnerLine[]
  /** Whole days back from today: 0 is today. */
  daysAgo: number
  /** Placed by someone who had bought before. */
  returning: boolean
  /** Paid for, then refunded in full or in part. */
  refunded: boolean
  /** A paid web or marketplace order that has not left the warehouse. */
  awaitingDispatch: boolean
}

/** A product on the shelf. */
export interface StockRow {
  sku: string
  label: string
  onHand: number
  price: number
  /** What the shop pays for one, or null with no cost price on file. */
  unitCost: number | null
}

// ── The period: this month so far, and the same days last month ──────────────

/** A run of days, as days ago: `from` (inclusive) to `to` (exclusive). */
export interface DayRange {
  from: number
  to: number
}

export interface OwnerPeriod {
  /** Days of the month so far, today included. */
  days: number
  daysInMonth: number
  /** The month so far. */
  current: DayRange
  /**
   * The days of this month and of last month that are compared: the same days of each, as far as last
   * month has them and the order history reaches. Null when no day qualifies.
   */
  compared: { current: DayRange; previous: DayRange } | null
  /** "Dec 1–9". */
  label: string
  /** The days of last month it is compared with: "Nov 1–9". */
  previousLabel: string
  /** "November". */
  previousMonth: string
}

const MONTH_SHORT = new Intl.DateTimeFormat('en-US', { month: 'short' })
const MONTH_LONG = new Intl.DateTimeFormat('en-US', { month: 'long' })
const span = (month: string, from: number, to: number): string => (from === to ? `${month} ${from}` : `${month} ${from}–${to}`)

export function ownerPeriod(today: Date, historyDays: number = BUSINESS.historyDays): OwnerPeriod {
  const days = today.getDate()
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  const lastMonthDays = new Date(today.getFullYear(), today.getMonth(), 0).getDate()
  // Day k of this month was `days - k` days ago; day k of last month `lastMonthDays + days - k`.
  const first = 1 + Math.max(0, lastMonthDays + days - historyDays)
  const last = Math.min(days, lastMonthDays)
  const compared = first <= last
    ? { current: { from: days - last, to: days - first + 1 }, previous: { from: lastMonthDays + days - last, to: lastMonthDays + days - first + 1 } }
    : null
  return {
    days,
    daysInMonth: new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate(),
    current: { from: 0, to: days },
    compared,
    label: span(MONTH_SHORT.format(today), 1, days),
    previousLabel: compared ? span(MONTH_SHORT.format(lastMonth), first, last) : MONTH_SHORT.format(lastMonth),
    previousMonth: MONTH_LONG.format(lastMonth),
  }
}

const within = (sales: readonly OwnerSale[], range: DayRange): OwnerSale[] => sales.filter((sale) => sale.daysAgo >= range.from && sale.daysAgo < range.to)
const sameRange = (a: DayRange, b: DayRange): boolean => a.from === b.from && a.to === b.to

// ── Headline figures ─────────────────────────────────────────────────────────

export type KpiKey = 'revenue' | 'grossMargin' | 'contribution' | 'orders' | 'returning'
export type KpiStatus = 'Strong' | 'On track' | 'Watch'

export interface OwnerKpi {
  key: KpiKey
  label: string
  /** "$61,240", "41.2%", "512". */
  value: string
  /** The figure as a number, a rate in percent: 61240, 41.2, 512. */
  amount: number
  unit: 'currency' | 'percent' | 'count'
  caption: string
  /** Against the same days last month: "+8.4%" for an amount, "−1.8 pts" for a rate. Null with nothing to compare. */
  change: string | null
  /** The change as a number: percent for an amount, points for a rate. */
  changeBy: number | null
  status: KpiStatus | null
  /** One figure a day over the last 30 days, oldest first; a rate in percent. */
  series: number[]
}

/** The statement's lines between net revenue and contribution profit: what selling itself costs. */
const SELLING_COSTS: readonly LineKey[] = ['cogs', 'paymentFees', 'marketplaceFees', 'shipping', 'marketing']

/** One of those costs for the month so far, on its own. */
export interface CostHead {
  key: LineKey
  /** The statement's own name for the line: "Cost of goods". */
  label: string
  /** What it took, in whole dollars. */
  amount: number
  /** Its share of net revenue, 0 to 1. */
  share: number
}

interface Figures {
  revenue: number
  grossMargin: number
  contribution: number
  margin: number
  orders: number
  aov: number
  returning: number
  costs: CostHead[]
}

/** What the ads cost over a run of days, or null with no ad account connected. */
export type AdSpendFor = (from: number, to: number) => Record<PaidSource, number> | null

/** `scope`'s figures. Estimates use `all`, the period the scope is a part of, as the statement does. */
function figuresOf(scope: readonly OwnerSale[], range: DayRange, inputs: ProfitInputs, spendFor: AdSpendFor, all: readonly OwnerSale[] = scope): Figures {
  const statement = buildStatement(scope, all, inputs, { whole: true, adSpend: spendFor(range.from, range.to) })
  const { revenue } = statement
  const orders = statement.detail.revenue.orders
  const fromReturning = scope.reduce((sum, sale) => sum + (sale.returning ? netOf(sale) : 0), 0)
  return {
    revenue,
    grossMargin: revenue > 0 ? (revenue + amountOf(statement, 'cogs')) / revenue : 0,
    contribution: statement.contribution,
    margin: statement.margin,
    orders,
    aov: orders > 0 ? revenue / orders : 0,
    returning: revenue > 0 ? fromReturning / revenue : 0,
    costs: statement.lines
      .filter((line) => SELLING_COSTS.includes(line.key) && line.amount !== null)
      .map((line) => ({ key: line.key, label: line.label, amount: -line.amount!, share: -(shareOf(statement, line.amount) ?? 0) })),
  }
}

const percent = (share: number): string => `${(share * 100).toFixed(1)}%`
/** "+8.4", "−1.8": a true minus sign. */
const signed = (amount: number): string => `${amount < 0 ? '−' : '+'}${Math.abs(amount).toFixed(1)}`

interface KpiRule {
  key: KpiKey
  label: string
  unit: OwnerKpi['unit']
  /** A share (compared in points) or an amount (compared in percent). */
  rate: boolean
  of: (figures: Figures) => number
  show: (figures: Figures) => string
  caption: (figures: Figures) => string
  /** A rise of this much is strong; a fall past `watch` is one to watch. Percent for an amount, points for a rate. */
  strong: number
  watch: number
}

export const KPI_RULES: readonly KpiRule[] = [
  { key: 'revenue', label: 'Net revenue', unit: 'currency', rate: false, of: (f) => f.revenue, show: (f) => formatCurrency(f.revenue), caption: () => 'After refunds and sales tax', strong: 10, watch: -2 },
  { key: 'grossMargin', label: 'Gross margin', unit: 'percent', rate: true, of: (f) => f.grossMargin, show: (f) => percent(f.grossMargin), caption: () => 'Revenue less cost of goods', strong: 1, watch: -1 },
  { key: 'contribution', label: 'Contribution profit', unit: 'currency', rate: false, of: (f) => f.contribution, show: (f) => formatCurrency(f.contribution), caption: (f) => `${percent(f.margin)} of revenue, after shipping, fees and ads`, strong: 10, watch: -2 },
  { key: 'orders', label: 'Orders', unit: 'count', rate: false, of: (f) => f.orders, show: (f) => f.orders.toLocaleString('en-US'), caption: (f) => `Average order value ${formatCurrency(f.aov)}`, strong: 10, watch: -2 },
  { key: 'returning', label: 'Returning-customer revenue', unit: 'percent', rate: true, of: (f) => f.returning, show: (f) => percent(f.returning), caption: () => 'Share of revenue from repeat buyers', strong: 2, watch: -2 },
]

/** How a change reads against a figure's own thresholds. */
export function statusOf(rule: Pick<KpiRule, 'strong' | 'watch'>, changeBy: number): KpiStatus {
  return changeBy >= rule.strong ? 'Strong' : changeBy < rule.watch ? 'Watch' : 'On track'
}

// ── Break-even ───────────────────────────────────────────────────────────────

/** The month's first days say too little about how it will end. */
export const PROJECT_FROM_DAY = 4

export interface BreakEven {
  /** What the business costs to run for the month, whatever it sells. */
  fixedCosts: number
  /** Contribution profit so far this month. */
  covered: number
  /** `covered` over `fixedCosts`; past 1 once the month has paid for itself. */
  coveredShare: number
  /** How much of the month has gone, 0 to 1. */
  monthShare: number
  daysLeft: number
  /** Where the month ends at this pace: its share of fixed costs, and what is left after them. Null in the first days. */
  projection: { share: number; left: number } | null
}

// ── Gross profit by category ─────────────────────────────────────────────────

export const IN_STORE_RANGE = 'In-store range'
export const OTHER_PRODUCTS = 'Other products'
/** What shoppers paid for delivery, less any part refund: in net revenue, on no product line. */
export const DELIVERY_ROW = 'Delivery and adjustments'

/** A category's margin has fallen when it lost this many points on last month. */
export const MARGIN_FALL = 2

export interface CategoryRow {
  label: string
  revenue: number
  grossProfit: number
  /** Gross profit over revenue, 0 to 1. */
  margin: number
  /** Points gained or lost against the same days last month; null when it did not sell then. */
  marginChange: number | null
}

interface CategoryTally {
  revenue: number
  cost: number
}

/** Revenue and cost of goods per category for `scope`, with the statement's own estimate where a line has no cost price. */
function tallyCategories(scope: readonly OwnerSale[]): Map<string, CategoryTally> {
  const shares = costShares(scope)
  const tally = new Map<string, CategoryTally>()
  for (const sale of scope) {
    for (const line of [...(sale.counts ? sale.lines : []), ...(sale.lost ?? [])]) {
      const label = line.category ?? (sale.kind === 'store' ? IN_STORE_RANGE : OTHER_PRODUCTS)
      const row = tally.get(label) ?? { revenue: 0, cost: 0 }
      row.revenue += line.revenue
      row.cost += line.cost ?? soldFor(line) * shares[bookOf(sale)]
      tally.set(label, row)
    }
  }
  return tally
}

const marginOf = (row: CategoryTally): number => (row.revenue > 0 ? (row.revenue - row.cost) / row.revenue : 0)

// ── Watch list ───────────────────────────────────────────────────────────────

const WINDOW_DAYS = 30
/** A KPI's line has a point a day up to this many days, then a point a week. */
const SERIES_DAILY_DAYS = 45
export const LOW_COVER_DAYS = 10
export const SLOW_COVER_DAYS = 90
export const OVERDUE_BUSINESS_DAYS = 2

export interface WatchList {
  /** Products that sell and have under LOW_COVER_DAYS of stock at the last 30 days' rate, the shortest cover first. */
  lowStock: { count: number; products: string[] }
  /** Stock that would last more than SLOW_COVER_DAYS, at cost. */
  slowStock: { count: number; value: number }
  /** Refunded orders over orders placed in the last 30 days, and the points moved on the 30 before. */
  refunds: { rate: number; change: number | null }
  /** Paid orders not sent after OVERDUE_BUSINESS_DAYS working days. */
  overdue: number
  /** Net revenue for each dollar of ads, this month so far; null with no ad spend. */
  adReturn: number | null
}

/** Working days (Monday to Friday) after the day `daysAgo` days ago, up to and including today. */
export function businessDaysSince(today: Date, daysAgo: number): number {
  let count = 0
  for (let back = 0; back < daysAgo; back++) {
    const weekday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back).getDay()
    if (weekday !== 0 && weekday !== 6) count++
  }
  return count
}

function refundRate(placed: readonly OwnerSale[]): number | null {
  return placed.length ? placed.filter((sale) => sale.refunded).length / placed.length : null
}

function buildWatch(sales: readonly OwnerSale[], stock: readonly StockRow[], period: OwnerPeriod, revenue: number, today: Date, spendFor: AdSpendFor): WatchList {
  const recent = within(sales, { from: 0, to: WINDOW_DAYS })
  const sold = new Map<string, number>()
  for (const sale of recent) {
    if (!sale.counts) continue
    for (const line of sale.lines) sold.set(line.sku, (sold.get(line.sku) ?? 0) + line.qty)
  }
  const onlineCostShare = costShares(recent).online

  const cover = stock.map((row) => {
    const perDay = (sold.get(row.sku) ?? 0) / WINDOW_DAYS
    return { row, days: perDay > 0 ? row.onHand / perDay : Infinity }
  })
  const low = cover.filter((entry) => entry.days < LOW_COVER_DAYS).sort((a, b) => a.days - b.days || a.row.label.localeCompare(b.row.label))
  const slow = cover.filter((entry) => entry.row.onHand > 0 && entry.days > SLOW_COVER_DAYS)

  const rate = refundRate(recent)
  const before = refundRate(within(sales, { from: WINDOW_DAYS, to: WINDOW_DAYS * 2 }))
  const spend = Object.values(spendFor(period.current.from, period.current.to) ?? {}).reduce((sum, amount) => sum + amount, 0)

  return {
    lowStock: { count: low.length, products: low.map((entry) => entry.row.label) },
    slowStock: { count: slow.length, value: Math.round(slow.reduce((sum, { row }) => sum + row.onHand * (row.unitCost ?? row.price * onlineCostShare), 0)) },
    refunds: { rate: rate ?? 0, change: rate === null || before === null ? null : (rate - before) * 100 },
    overdue: sales.filter((sale) => sale.awaitingDispatch && businessDaysSince(today, sale.daysAgo) > OVERDUE_BUSINESS_DAYS).length,
    adReturn: spend > 0 ? revenue / spend : null,
  }
}

// ── What to act on ───────────────────────────────────────────────────────────

/** Where an alert's link goes; the page that shows it knows the routes. */
export type AlertTarget = 'products' | 'inventory' | 'orders' | 'statement'

export interface OwnerAlert {
  tone: 'error' | 'warning' | 'success' | 'info'
  /** The finding, in one sentence. */
  title: string
  /** What follows from it. */
  body: string
  action: { label: string; target: AlertTarget } | null
}

/** "1.8 pts", "8.4%": a change without its sign, for a sentence that says "up" or "down". */
const unsigned = (change: string): string => change.slice(1)
const plural = (count: number, one: string, many: string): string => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`

/** Up to three: what is slipping, what needs a hand, what is going well. Always at least one. */
function pickAlerts(period: OwnerPeriod, kpis: readonly OwnerKpi[], breakEven: BreakEven | null, categories: readonly CategoryRow[], watch: WatchList): OwnerAlert[] {
  const alerts: OwnerAlert[] = []
  /** "30.1% this month so far, against Nov 1–9." */
  const soFar = (figure: string): string => `${figure} this month so far, against ${period.previousLabel}.`

  const fallen = categories
    .filter((row) => row.marginChange !== null && row.marginChange <= -MARGIN_FALL)
    .sort((a, b) => a.marginChange! - b.marginChange!)[0]
  const slipping = kpis.find((kpi) => kpi.status === 'Watch')
  if (fallen) {
    alerts.push({ tone: 'error', title: `Margin on ${fallen.label} fell ${Math.abs(fallen.marginChange!).toFixed(1)} pts on last month.`, body: soFar(percent(fallen.margin)), action: { label: 'See products', target: 'products' } })
  } else if (slipping) {
    alerts.push({ tone: 'error', title: `${slipping.label} is down ${unsigned(slipping.change!)} on last month.`, body: soFar(slipping.value), action: { label: 'Open the statement', target: 'statement' } })
  } else if (breakEven?.projection && breakEven.projection.share < 1) {
    alerts.push({ tone: 'error', title: `At this pace the month ends ${formatCurrency(-breakEven.projection.left)} short of fixed costs.`, body: `Contribution profit covers ${percent(breakEven.coveredShare)} of them so far.`, action: { label: 'Open the statement', target: 'statement' } })
  }

  if (watch.lowStock.count) {
    alerts.push({ tone: 'warning', title: `${plural(watch.lowStock.count, 'product has', 'products have')} under ${LOW_COVER_DAYS} days of stock.`, body: `${watch.lowStock.products[0]}${watch.lowStock.count > 1 ? ` and ${watch.lowStock.count - 1} more` : ''}.`, action: { label: 'See inventory', target: 'inventory' } })
  } else if (watch.overdue) {
    alerts.push({ tone: 'warning', title: `${plural(watch.overdue, 'order has', 'orders have')} waited more than ${OVERDUE_BUSINESS_DAYS} business days to ship.`, body: 'They are paid for and not yet sent.', action: { label: 'See orders', target: 'orders' } })
  }

  // The figure that rose the most against its own "strong" mark.
  const rising = kpis
    .filter((kpi) => kpi.changeBy !== null && kpi.changeBy > 0)
    .map((kpi) => ({ kpi, lift: kpi.changeBy! / KPI_RULES.find((rule) => rule.key === kpi.key)!.strong }))
    .sort((a, b) => b.lift - a.lift)[0]
  if (rising) {
    alerts.push({ tone: 'success', title: `${rising.kpi.label} is up ${unsigned(rising.kpi.change!)} on last month.`, body: soFar(rising.kpi.value), action: { label: 'Open the statement', target: 'statement' } })
  } else if (breakEven?.projection && breakEven.projection.share >= 1) {
    alerts.push({ tone: 'success', title: `At this pace the month ends ${formatCurrency(breakEven.projection.left)} above fixed costs.`, body: `Contribution profit covers ${percent(breakEven.coveredShare)} of them so far.`, action: { label: 'Open the statement', target: 'statement' } })
  }

  if (!alerts.length) alerts.push({ tone: 'info', title: 'Nothing needs your attention this month so far.', body: 'Margins, stock and orders are where they were last month.', action: null })
  return alerts
}

// ── The view ─────────────────────────────────────────────────────────────────

export interface OwnerView {
  period: OwnerPeriod
  kpis: OwnerKpi[]
  /** Null until the merchant has given the month's fixed costs. */
  breakEven: BreakEven | null
  /** What selling cost this month so far, a line each as the statement has them; with `left` they add up to net revenue. */
  costs: CostHead[]
  /** Contribution profit: what those costs leave of net revenue, and its share of it. */
  left: { amount: number; share: number }
  /** Gross profit by category, the largest first; they add up to net revenue and to `grossProfit`. */
  categories: CategoryRow[]
  /** Net revenue less cost of goods, this month so far, and its share of revenue. */
  grossProfit: number
  grossMargin: number
  watch: WatchList
  alerts: OwnerAlert[]
}

/**
 * The owner view for `today`, from every sale the account holds (`sales`, each with how many days ago
 * it was placed), what is on the shelf, and what the merchant has told the Profit report.
 */
export function buildOwnerView(sales: readonly OwnerSale[], stock: readonly StockRow[], inputs: ProfitInputs, today: Date, period = ownerPeriod(today), seriesDays = WINDOW_DAYS, spendFor: AdSpendFor = adSpendBetween): OwnerView {
  const month = within(sales, period.current)
  const now = figuresOf(month, period.current, inputs, spendFor)

  // Like for like: the same days of both months. Usually that is the whole month so far.
  const compared = period.compared
  const likeNow = compared ? (sameRange(compared.current, period.current) ? month : within(sales, compared.current)) : []
  const likeBefore = compared ? within(sales, compared.previous) : []
  const figuresNow = compared ? (likeNow === month ? now : figuresOf(likeNow, compared.current, inputs, spendFor)) : null
  const figuresBefore = compared ? figuresOf(likeBefore, compared.previous, inputs, spendFor) : null

  // One figure a day for the last 30 days, oldest first. A longer stretch (`seriesDays`: the
  // dashboard's range) is a point a week once a point a day would be too many, each week as its
  // average day, so the line and its peak stay figures for a day.
  const offset = period.current.from
  const step = seriesDays > SERIES_DAILY_DAYS ? 7 : 1
  const recent = within(sales, { from: offset, to: offset + seriesDays })
  const points: { figures: Figures; days: number }[] = []
  for (let from = 0; from < seriesDays; from += step) {
    const range = { from: offset + from, to: offset + Math.min(from + step, seriesDays) }
    points.unshift({ figures: figuresOf(within(recent, range), range, inputs, spendFor, recent), days: range.to - range.from })
  }

  const kpis = KPI_RULES.map((rule): OwnerKpi => {
    const before = figuresBefore ? rule.of(figuresBefore) : 0
    const current = figuresNow ? rule.of(figuresNow) : 0
    const changeBy = !figuresBefore || before <= 0 ? null : rule.rate ? (current - before) * 100 : ((current - before) / before) * 100
    const scale = rule.rate ? 100 : 1
    return {
      key: rule.key,
      label: rule.label,
      value: rule.show(now),
      amount: rule.of(now) * scale,
      unit: rule.unit,
      caption: rule.caption(now),
      change: changeBy === null ? null : `${signed(changeBy)}${rule.rate ? ' pts' : '%'}`,
      changeBy,
      status: changeBy === null ? null : statusOf(rule, changeBy),
      series: points.map(({ figures, days }) => (rule.of(figures) * scale) / (rule.rate ? 1 : days)),
    }
  })

  const fixedCosts = inputs.operating ? operatingTotal(inputs.operating) : 0
  const monthShare = period.days / period.daysInMonth
  const breakEven: BreakEven | null = fixedCosts > 0
    ? {
        fixedCosts,
        covered: now.contribution,
        coveredShare: now.contribution / fixedCosts,
        monthShare,
        daysLeft: period.daysInMonth - period.days,
        projection: period.days >= PROJECT_FROM_DAY
          ? { share: now.contribution / monthShare / fixedCosts, left: Math.round(now.contribution / monthShare - fixedCosts) }
          : null,
      }
    : null

  // Gross profit by category, with what is in net revenue but on no product line as a last row.
  const tally = tallyCategories(month)
  const tallyNow = likeNow === month ? tally : tallyCategories(likeNow)
  const tallyBefore = tallyCategories(likeBefore)
  const categories: CategoryRow[] = [...tally]
    .map(([label, row]) => {
      const before = tallyBefore.get(label)
      const like = tallyNow.get(label)
      return {
        label,
        revenue: row.revenue,
        grossProfit: row.revenue - row.cost,
        margin: marginOf(row),
        marginChange: before && like && before.revenue > 0 && like.revenue > 0 ? (marginOf(like) - marginOf(before)) * 100 : null,
      }
    })
    .sort((a, b) => b.grossProfit - a.grossProfit || a.label.localeCompare(b.label))
  const rest = now.revenue - categories.reduce((sum, row) => sum + row.revenue, 0)
  if (Math.abs(rest) >= 1) categories.push({ label: DELIVERY_ROW, revenue: rest, grossProfit: rest, margin: 1, marginChange: null })

  const watch = buildWatch(sales, stock, period, now.revenue, today, spendFor)
  return {
    period,
    kpis,
    breakEven,
    costs: now.costs,
    left: { amount: now.contribution, share: now.margin },
    categories,
    grossProfit: Math.round(now.revenue * now.grossMargin),
    grossMargin: now.grossMargin,
    watch,
    alerts: pickAlerts(period, kpis, breakEven, categories, watch),
  }
}

// ── As the dashboard's widgets draw them ─────────────────────────────────────

const wholePercent = (share: number): string => `${Math.round(share * 100)}%`

/** Break-even as the dashboard's goal gauge: the share of the month's fixed costs covered, with the pace under it. */
export function breakEvenGauge(view: OwnerView): DashboardGaugeData {
  const even = view.breakEven
  if (!even) return { kind: 'gauge', pct: 0, centerValue: '—', centerCaption: 'Add fixed costs', footerStats: [] }
  return {
    kind: 'gauge',
    pct: Math.max(0, Math.min(100, Math.round(even.coveredShare * 100))),
    centerValue: wholePercent(even.coveredShare),
    centerCaption: `of ${formatCurrency(even.fixedCosts)}`,
    footerStats: [
      { label: 'Month gone', value: wholePercent(even.monthShare) },
      { label: 'On pace to finish at', value: even.projection ? wholePercent(even.projection.share) : 'Too early' },
    ],
  }
}

/**
 * "Where each dollar goes": a bar per cost, each as long as its own share of net revenue, then what is
 * left. The bars do not build on one another, so a small cost reads as small.
 */
export function costShareBarList(view: OwnerView): DashboardBarListData {
  const row = (label: string, amount: number, share: number) => ({
    label,
    value: `${formatCurrency(amount)} · ${percent(share)}`,
    pct: Math.max(0, Math.min(100, share * 100)),
  })
  return {
    kind: 'bar_list',
    rows: [
      ...view.costs.map((cost) => row(cost.label, cost.amount, cost.share)),
      { ...row('Left as contribution profit', view.left.amount, view.left.share), meta: 'Before fixed costs and tax' },
    ],
  }
}

/** "Where your profit comes from": a bar per category, the largest gross profit the full width, each with its margin. */
export function categoryBarList(view: OwnerView): DashboardBarListData {
  const top = Math.max(...view.categories.map((row) => row.grossProfit), 1)
  return {
    kind: 'bar_list',
    rows: view.categories.map((row) => {
      const delivery = row.label === DELIVERY_ROW
      const fell = row.marginChange !== null && row.marginChange <= -MARGIN_FALL
      return {
        label: row.label,
        value: delivery || row.revenue <= 0 ? formatCurrency(row.grossProfit) : `${formatCurrency(row.grossProfit)} · ${percent(row.margin)}`,
        pct: Math.max(0, Math.min(100, (row.grossProfit / top) * 100)),
        ...(row.revenue <= 0 && !delivery ? { meta: 'Refunded; the goods did not go back into stock' } : delivery ? { meta: 'Charged to shoppers; what sending costs is under Shipping' } : fell ? { meta: `Margin down ${Math.abs(row.marginChange!).toFixed(1)} pts ${view.period.previousMonth ? 'on last month' : 'vs prior period'}` } : {}),
      }
    }),
  }
}

/** The watch list: a figure per row, the ones that need a look marked. */
export function watchBreakdown(view: OwnerView): DashboardBreakdownData {
  const { lowStock, slowStock, refunds, overdue, adReturn } = view.watch
  return {
    kind: 'breakdown',
    rows: [
      { label: 'Low on stock', meta: `Under ${LOW_COVER_DAYS} days of cover at the last 30 days’ rate`, value: plural(lowStock.count, 'product', 'products'), tone: lowStock.count ? 'alert' : 'default' },
      { label: 'Slow stock', meta: `More than ${SLOW_COVER_DAYS} days of cover · ${formatCurrency(slowStock.value)} at cost`, value: plural(slowStock.count, 'product', 'products'), tone: 'default' },
      {
        label: 'Refund rate',
        meta: refunds.change === null ? 'Last 30 days' : `Last 30 days · ${signed(refunds.change)} pts on the 30 before`,
        value: percent(refunds.rate),
        tone: refunds.change !== null && refunds.change >= 0.5 ? 'alert' : 'default',
      },
      { label: 'Orders overdue for dispatch', meta: `Paid, not sent after ${OVERDUE_BUSINESS_DAYS} business days`, value: overdue.toLocaleString('en-US'), tone: overdue ? 'alert' : 'default' },
      { label: 'Marketing efficiency', meta: 'Net revenue for each $1 of ads, this month', value: adReturn === null ? '—' : `${adReturn.toFixed(1)}×`, tone: 'default' },
    ],
  }
}
