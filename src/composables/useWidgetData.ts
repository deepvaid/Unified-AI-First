import { computed, isReactive, type ComputedRef, type MaybeRefOrGetter, toValue } from 'vue'
import { useAnalyticsStore } from '@/stores/useAnalytics'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { useFoldersStore } from '@/stores/useFolders'
import { useCommerceStore, type Order } from '@/stores/useCommerce'
import { useContactsStore } from '@/stores/useContacts'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { useProfitStore } from '@/stores/useProfit'
import { useRetailStore, STAFF_ROLE_LABELS } from '@/stores/useRetail'
import { useTicketsStore } from '@/stores/useTickets'
import {
  DOTTED_BLUES,
  DOTTED_PIE_BLUES,
  FUNNEL_GRADIENT_STOPS,
  STACK_BLUES,
  TREND_CURRENT,
  TREND_PREVIOUS,
} from '@/components/dashboards/dotted/dottedChartMath'
import type {
  DashboardActivityItem,
  DashboardAttentionItem,
  DashboardInsightItem,
  DashboardFilterState,
  DashboardMetricUnit,
  DashboardWidget,
  DashboardWidgetData,
  DashboardTableColumn,
} from '@/stores/dashboards/types'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'
import { parseLocalDateKey } from '@/utils/localDate'
import { OTHER_PRODUCTS, productSales } from '@/stores/dashboards/productMix'
import { IN_STORE, SOURCES } from '@/business/attribution'
import { goalWindow } from '@/profit/goals'
import { BUSINESS } from '@/business/profile'
import { breakEvenGauge, categoryBarList, costShareBarList, watchBreakdown, type AlertTarget, type KpiKey, type OwnerAlert } from '@/profit/ownerView'
import { CART_TO_ORDER, visitsBetween, visitsBy, visitsOn } from '@/business/traffic'
import { STORE_PRODUCTS } from '@/business/storeSales'
import { averageRate, clickRate, delivered, formatRate, openRate } from '@/marketing/campaignRates'
import { formatCompactValue, formatNumber as formatGroupedNumber, formatPercent } from '@/utils/formatNumber'

function formatNumber(value: number, unit: DashboardMetricUnit): string {
  if (unit === 'currency') {
    // KPIs under $100 keep cents; everything above rounds to whole dollars.
    return value >= 100 ? formatCurrency(value) : formatCurrencyCents(value)
  }
  if (unit === 'percent') return formatPercent(value)
  return formatGroupedNumber(value, value >= 1000 ? 0 : 1)
}

/** Where an owner-view alert's button goes, and the icon its row carries. */
const PROFIT_ALERT_ROUTES: Record<AlertTarget, string> = { products: 'Products', inventory: 'Inventory', orders: 'SalesOrders', statement: 'ProfitReport' }
const PROFIT_ALERT_ICONS: Record<OwnerAlert['tone'], string> = { error: 'trending-down', warning: 'package', success: 'trending-up', info: 'info' }

/** Compact count for donut centres and their legends: 40k · 24.9k · 812. */
function formatCompactCount(value: number): string {
  return formatCompactValue(value, 'count')
}

export interface DateWindow {
  currentStart: Date
  currentEnd: Date
  previousStart: Date
  previousEnd: Date
  days: number
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * Order dates are date-only local keys ("2026-09-29") — see parseLocalDateKey. A year of orders
 * shares 366 of them and every widget asks for each order's date, so a key is parsed once.
 * The Date is shared: read it, never set it.
 */
const parsedDateKeys = new Map<string, Date>()
const orderDate = (order: { date?: string }): Date => {
  const key = order.date
  if (!key) return parseLocalDateKey(key)
  let date = parsedDateKeys.get(key)
  if (!date) parsedDateKeys.set(key, (date = parseLocalDateKey(key)))
  return date
}

function startOfDay(date: Date): Date {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

function endOfDay(date: Date): Date {
  const next = new Date(date)
  next.setHours(23, 59, 59, 999)
  return next
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function parseDateInput(value: string | undefined, fallback: Date): Date {
  if (!value) return fallback
  const parsed = new Date(`${value}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? fallback : parsed
}

function daysBetween(start: Date, end: Date): number {
  return Math.max(1, Math.round((startOfDay(end).getTime() - startOfDay(start).getTime()) / MS_PER_DAY) + 1)
}

/** The dates a filter covers, and the period before it: what every widget reads, and what the dashboard's date menu shows. */
export function getDateWindow(filters: DashboardFilterState): DateWindow {
  const today = startOfDay(new Date())
  let currentStart = addDays(today, -29)
  let currentEnd = today

  switch (filters.rangePreset) {
    case 'today':
      currentStart = today
      currentEnd = today
      break
    case 'yesterday':
      currentStart = addDays(today, -1)
      currentEnd = addDays(today, -1)
      break
    case 'last_7_days':
      currentStart = addDays(today, -6)
      currentEnd = today
      break
    case 'last_90_days':
      currentStart = addDays(today, -89)
      currentEnd = today
      break
    case 'month_to_date':
      currentStart = new Date(today.getFullYear(), today.getMonth(), 1)
      currentEnd = today
      break
    case 'quarter_to_date': {
      const quarterStartMonth = Math.floor(today.getMonth() / 3) * 3
      currentStart = new Date(today.getFullYear(), quarterStartMonth, 1)
      currentEnd = today
      break
    }
    case 'year_to_date':
      currentStart = new Date(today.getFullYear(), 0, 1)
      currentEnd = today
      break
    case 'black_friday_cyber_monday': {
      // Black Friday is the day after the fourth Thursday of November; the range runs to Cyber Monday.
      const blackFriday = (year: number) => {
        const firstThursday = 1 + ((4 - new Date(year, 10, 1).getDay() + 7) % 7)
        return new Date(year, 10, firstThursday + 22)
      }
      const thisYear = blackFriday(today.getFullYear())
      currentStart = today >= thisYear ? thisYear : blackFriday(today.getFullYear() - 1)
      currentEnd = addDays(currentStart, 3)
      break
    }
    case 'custom':
      currentStart = parseDateInput(filters.startDate, currentStart)
      currentEnd = parseDateInput(filters.endDate, currentEnd)
      break
    case 'last_30_days':
    default:
      currentStart = addDays(today, -29)
      currentEnd = today
      break
  }

  if (currentStart > currentEnd) {
    const previous = currentStart
    currentStart = currentEnd
    currentEnd = previous
  }

  const days = daysBetween(currentStart, currentEnd)
  return {
    currentStart: startOfDay(currentStart),
    currentEnd: endOfDay(currentEnd),
    previousStart: startOfDay(addDays(currentStart, -days)),
    previousEnd: endOfDay(addDays(currentStart, -1)),
    days,
  }
}

function percentageDelta(current: number, previous: number): number | null {
  if (!previous) return null
  return ((current - previous) / previous) * 100
}

function buildKpiData(value: number, previous: number, unit: DashboardMetricUnit, helperText: string): DashboardWidgetData {
  const delta = percentageDelta(value, previous)
  return {
    kind: 'kpi',
    unit,
    value,
    formattedValue: formatNumber(value, unit),
    delta,
    deltaLabel: delta == null ? 'New in range' : `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%`,
    helperText,
  }
}

function buildSeriesData(labels: string[], data: number[], unit: DashboardMetricUnit, name: string): DashboardWidgetData {
  return {
    kind: 'series',
    unit,
    labels,
    series: [{ name, data }],
  }
}

function buildTableData(columns: DashboardTableColumn[], rows: Array<Record<string, string | number>>): DashboardWidgetData {
  return {
    kind: 'table',
    columns,
    rows,
  }
}

/**
 * A store's orders cut to a period, kept while the list stays as it is. A dashboard's widgets all
 * ask for the same cut, and with a year of orders on record each of them walking the whole list
 * froze the page for a second or two on every change of range. Read the lists, never change them.
 */
type Slice = { current: unknown[]; previous: unknown[] }
const sharedSlices = new WeakMap<object, Map<string, ComputedRef<Slice>>>()
const SHARED_SLICES_KEPT = 8

/** The records of the period and of the one before it, in the order they are held. */
function sliceRecordsByWindow<T>(records: T[], dateGetter: (record: T) => Date, window: DateWindow): { current: T[]; previous: T[] } {
  // Only a store's own list of orders is shared: it is the same object for every widget.
  if (dateGetter !== orderDate || !isReactive(records)) return sliceOnce(records, dateGetter, window)
  let byWindow = sharedSlices.get(records)
  if (!byWindow) sharedSlices.set(records, (byWindow = new Map()))
  const key = [window.currentStart, window.currentEnd, window.previousStart, window.previousEnd].map((date) => date.getTime()).join(':')
  let slice = byWindow.get(key)
  if (!slice) {
    if (byWindow.size >= SHARED_SLICES_KEPT) byWindow.clear()
    slice = computed(() => sliceOnce(records, dateGetter, window))
    byWindow.set(key, slice)
  }
  return slice.value as { current: T[]; previous: T[] }
}

/** One pass over the records (the two periods never overlap). */
function sliceOnce<T>(records: T[], dateGetter: (record: T) => Date, window: DateWindow): { current: T[]; previous: T[] } {
  const currentStart = window.currentStart.getTime()
  const currentEnd = window.currentEnd.getTime()
  const previousStart = window.previousStart.getTime()
  const previousEnd = window.previousEnd.getTime()
  const current: T[] = []
  const previous: T[] = []
  for (const record of records) {
    const time = dateGetter(record).getTime()
    if (time >= currentStart && time <= currentEnd) current.push(record)
    else if (time >= previousStart && time <= previousEnd) previous.push(record)
  }
  return { current, previous }
}

function pickPreviousValue(filters: DashboardFilterState, current: number, previous: number): number {
  if (filters.comparison === 'none') return current
  return previous
}

/**
 * Intraday shape for one-day windows (Today / Yesterday). The mock orders carry a
 * calendar date only, so a single day would plot as one point; instead the day's
 * total is spread across 24 hourly buckets on a retail curve — quiet overnight,
 * a late-morning peak, an evening peak — the way Shopify's hourly view reads.
 * Weights sum to 1, so every total is preserved exactly.
 */
const INTRADAY_WEIGHTS = [
  0.6, 0.4, 0.3, 0.25, 0.25, 0.35, 0.6, 1.1, 1.9, 2.8, 3.4, 3.7,
  3.6, 3.3, 3.1, 3.0, 3.2, 3.6, 4.1, 4.4, 4.0, 3.2, 2.1, 1.2,
].map((w, _, all) => w / all.reduce((sum, value) => sum + value, 0))

/** Spread a day total over 24 hours; integer totals stay integers (largest remainder). */
function spreadAcrossHours(total: number): number[] {
  const raw = INTRADAY_WEIGHTS.map((w) => total * w)
  if (!Number.isInteger(total)) return raw.map((v) => Math.round(v * 100) / 100)
  const floors = raw.map((v) => Math.floor(v))
  let remainder = total - floors.reduce((sum, v) => sum + v, 0)
  const order = raw.map((v, i) => ({ i, frac: v - Math.floor(v) })).sort((a, b) => b.frac - a.frac)
  for (const { i } of order) {
    if (remainder <= 0) break
    floors[i] = (floors[i] ?? 0) + 1
    remainder -= 1
  }
  return floors
}

/** True when the window is a single calendar day and series switch to hourly buckets. */
function isHourlyWindow(window: DateWindow): boolean {
  return window.days === 1
}

/**
 * Value buckets for the current and previous windows: one per day, or 24 hourly
 * buckets when the window is a single day (see INTRADAY_WEIGHTS).
 */
function bucketDaily<T>(
  records: T[],
  dateGetter: (record: T) => Date,
  valueGetter: (record: T) => number,
  window: DateWindow,
): { cur: number[]; prev: number[] } {
  const cur = new Array<number>(window.days).fill(0)
  const prev = new Array<number>(window.days).fill(0)
  // Only the records of the two periods are read (sliceRecordsByWindow shares a store's orders).
  const ranges = sliceRecordsByWindow(records, dateGetter, window)
  const fill = (into: number[], from: T[], start: number) => {
    for (const record of from) {
      const index = Math.round((startOfDay(dateGetter(record)).getTime() - start) / MS_PER_DAY)
      if (index >= 0 && index < window.days) into[index] = (into[index] ?? 0) + valueGetter(record)
    }
  }
  fill(cur, ranges.current, window.currentStart.getTime())
  fill(prev, ranges.previous, window.previousStart.getTime())
  if (isHourlyWindow(window)) {
    return { cur: spreadAcrossHours(cur[0] ?? 0), prev: spreadAcrossHours(prev[0] ?? 0) }
  }
  return { cur, prev }
}

function signedPct(current: number, previous: number): { text: string; positive: boolean } {
  if (!previous) return { text: 'New in range', positive: current >= 0 }
  const delta = ((current - previous) / previous) * 100
  return { text: `${delta >= 0 ? '+' : '−'}${Math.abs(delta).toFixed(1)}%`, positive: delta >= 0 }
}

function comparisonVsLabels(filters: DashboardFilterState, days: number): { vsLabel: string; vsLabelLong: string } {
  switch (filters.comparison) {
    case 'none':
      return { vsLabel: '', vsLabelLong: 'no comparison' }
    case 'previous_year':
      return { vsLabel: 'vs same period last year', vsLabelLong: 'compared with the same period last year' }
    case 'custom':
      return { vsLabel: 'vs custom period', vsLabelLong: 'compared with the custom period' }
    case 'previous_period':
    default:
      return { vsLabel: `vs prev ${days} days`, vsLabelLong: `compared with the previous ${days} days` }
  }
}

function shortDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/** "Jul 28" for a campaign's send date ("07-28" read like an ID, with no year). */
function sendLabel(sentDate: string | null | undefined): string {
  const date = parseLocalDateKey(sentDate)
  return Number.isNaN(date.getTime()) ? '--' : shortDate(date)
}

/** "12am" … "11pm" — the hourly axis for a one-day window. */
function hourLabel(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12
  return `${h12}${hour < 12 ? 'am' : 'pm'}`
}

/** Five evenly spaced "Jul 3"-style labels across the current window ("12am" … "11pm" for one day). */
function windowAxisLabels(window: DateWindow): string[] {
  if (isHourlyWindow(window)) return [0, 6, 12, 18, 23].map(hourLabel)
  return [0, 0.25, 0.5, 0.75, 1].map((fraction) =>
    shortDate(new Date(window.currentStart.getTime() + fraction * (window.days - 1) * MS_PER_DAY)),
  )
}

/** One "Jul 3"-style label per day in the current window (hover tooltip). */
function windowPointLabels(window: DateWindow): string[] {
  if (isHourlyWindow(window)) return Array.from({ length: 24 }, (_, hour) => hourLabel(hour))
  return Array.from({ length: window.days }, (_, index) =>
    shortDate(new Date(window.currentStart.getTime() + index * MS_PER_DAY)),
  )
}

export function useWidgetData(
  widgetRef: MaybeRefOrGetter<DashboardWidget>,
  filtersRef: MaybeRefOrGetter<DashboardFilterState>,
) {
  const analytics = useAnalyticsStore()
  const campaigns = useCampaignsStore()
  const folders = useFoldersStore()
  const commerce = useCommerceStore()
  const contacts = useContactsStore()
  const merchandising = useMerchandisingStore()
  const profit = useProfitStore()
  const retail = useRetailStore()
  const tickets = useTicketsStore()

  const data = computed<DashboardWidgetData>(() => {
    const widget = toValue(widgetRef)
    const filters = toValue(filtersRef)
    const dateWindow = getDateWindow(filters)
    const days = dateWindow.days
    const offset = Math.round((startOfDay(new Date()).getTime() - startOfDay(dateWindow.currentEnd).getTime()) / MS_PER_DAY)
    const canCompare = filters.comparison !== 'none' && offset + days * 2 <= BUSINESS.historyDays
    const financials = () => filters.rangePreset === 'month_to_date' ? profit.ownerView : profit.viewFor(offset, days)
    /** One of the owner view's five figures as the dashboard's KPI card takes it. */
    const profitKpi = (key: KpiKey): DashboardWidgetData => {
      const kpi = financials().kpis.find((entry) => entry.key === key)!
      return {
        kind: 'kpi',
        unit: kpi.unit,
        value: kpi.amount,
        formattedValue: kpi.value,
        delta: canCompare ? kpi.changeBy : null,
        deltaLabel: canCompare && kpi.change ? kpi.change : 'No comparison',
        helperText: kpi.caption,
        sparkline: kpi.series,
        comparisonLabel: financials().period.compared ? `vs ${financials().period.previousLabel}` : undefined,
      }
    }
    /** A contact who was already in the audience when the period on screen began. */
    const joinedBeforeWindow = (contact: { createdAt?: string }) => parseLocalDateKey(contact.createdAt) < dateWindow.currentStart
    /** A campaign that had already gone out when the period on screen began. */
    const sentBeforeWindow = (campaign: { sentDate: string | null }) => parseLocalDateKey(campaign.sentDate) < dateWindow.currentStart
    const sentInWindow = (campaign: { sentDate: string | null }) => {
      const sent = parseLocalDateKey(campaign.sentDate)
      return sent >= dateWindow.currentStart && sent <= dateWindow.currentEnd
    }

    // The period on screen as days ago (0 is today), for what is kept by days ago and not as dated
    // rows: visits (src/business/traffic.ts). The period before it starts where this one ends.
    const windowFrom = offset
    const windowTo = windowFrom + days
    /** Orders on the shop's own storefront: the ones a visit can become. */
    const storefrontOrders = <T extends { channelType: string }>(orders: T[]): T[] => orders.filter((order) => order.channelType === 'web_store')
    const conversion = (orders: number, visits: number): number => (visits ? (orders / visits) * 100 : 0)
    /** Where an order came from (the one attribution, useAnalytics). */
    const sourceOf = (order: { id: number }): string => analytics.orderSources.get(order.id) ?? 'Direct'
    const SOURCE_ORDER: string[] = [...SOURCES, IN_STORE]
    /** Revenue per source across `orders`. */
    const revenueBySource = (orders: Array<{ id: number; total: string }>): Map<string, number> => {
      const totals = new Map<string, number>()
      orders.forEach((order) => totals.set(sourceOf(order), (totals.get(sourceOf(order)) ?? 0) + parseFloat(order.total)))
      return totals
    }

    // Retail: the registers' sales in the stores in view (Retail's location switch), in the period on
    // screen and the one before. The cards used to take every order, web ones included, times 0.42 or
    // 1.6, under the label "Newmarket, AKL" whichever store was in view.
    const retailLabel = retail.isAllLocations ? 'All stores' : retail.activeLocation.name
    const retailSales = () => sliceRecordsByWindow(
      commerce.posOrders.filter((order) => retail.scopedLocationIds.includes(order.pos?.locationId ?? '')),
      orderDate,
      dateWindow,
    )
    type Sale = (typeof commerce.orders)[number]
    const completed = (sales: Sale[]) => sales.filter((sale) => sale.status === 'Completed')
    const taken = (sales: Sale[]) => sales.reduce((sum, sale) => sum + parseFloat(sale.total), 0)
    const itemsIn = (sales: Sale[]) => sales.reduce((sum, sale) => sum + sale.lineItems.reduce((n, line) => n + line.qty, 0), 0)
    const costOf = new Map(STORE_PRODUCTS.map((product) => [product.sku, product.cost]))
    /** What the shop made on the completed sales: what each line sold for, less what it cost. */
    const profitOn = (sales: Sale[]) => completed(sales).reduce((sum, sale) => sum + sale.lineItems.reduce(
      (lines, line) => lines + line.qty * (parseFloat(line.price) * (1 - line.discountPct / 100) - (costOf.get(line.sku) ?? 0)), 0), 0)
    /** What markdowns at the till took off, and the shelf value they came off. */
    const markdownsOn = (sales: Sale[]) => completed(sales).reduce((sum, sale) => {
      sale.lineItems.forEach((line) => {
        sum.shelf += line.qty * parseFloat(line.price)
        sum.off += line.qty * parseFloat(line.price) * (line.discountPct / 100)
      })
      return sum
    }, { shelf: 0, off: 0 })
    const retailKpi = (current: number, previous: number, unit: DashboardMetricUnit, helper: string) =>
      ({ ...buildKpiData(current, pickPreviousValue(filters, current, previous), unit, helper), location: retailLabel }) as DashboardWidgetData

    /**
     * What has just happened in the account, from its own records: the two newest orders, the last
     * campaign sent, the largest live segment and the busiest journey. Only the "minutes ago" on the
     * orders is a clock rather than data. (These were five invented events: "Spring Refresh", order
     * "#A-29481", "Maya Lin".)
     */
    const liveActivity = (): DashboardActivityItem[] => {
      const items: DashboardActivityItem[] = []
      const [newest, second] = commerce.orders
      const order = (id: string, placed: typeof newest, ago: string) => {
        if (placed) items.push({ id, tag: 'order', icon: 'shopping-cart', eyebrow: `Order placed · ${ago}`, title: `${placed.orderNumber} · ${placed.customer.name}`, meta: formatCurrencyCents(parseFloat(placed.total)) })
      }
      order('a-order-1', newest, '2m ago')
      const lastSent = campaigns.campaigns
        .filter((campaign) => campaign.status === 'Sent' && campaign.sentDate)
        .sort((a, b) => (b.sentDate ?? '').localeCompare(a.sentDate ?? ''))[0]
      if (lastSent) items.push({ id: 'a-campaign', tag: 'email', icon: 'mail', eyebrow: `Campaign sent · ${sendLabel(lastSent.sentDate)}`, title: lastSent.name, meta: `${formatNumber(lastSent.metrics.sent, 'count')} recipients` })
      order('a-order-2', second, '9m ago')
      const segment = [...contacts.segments].filter((s) => s.type === 'Dynamic' && s.status === 'Active').sort((a, b) => b.count - a.count)[0]
      if (segment) items.push({ id: 'a-segment', tag: 'audience', icon: 'users', eyebrow: 'Segment recalculated · today', title: segment.name, meta: `${formatNumber(segment.count, 'count')} contacts` })
      const journey = [...campaigns.journeys].filter((j) => j.status === 'Active').sort((a, b) => (b.enrolled - b.completed) - (a.enrolled - a.completed))[0]
      if (journey) items.push({ id: 'a-journey', tag: 'automation', icon: 'zap', eyebrow: 'Journey running', title: journey.name, meta: `${formatNumber(journey.enrolled - journey.completed, 'count')} in flow` })
      return items
    }

    switch (widget.metricId) {
      // Revenue matrix: weekday rows × week columns, reshaped from the same
      // daily buckets the revenue KPI sparkline uses.
      case 'commerce_revenue_heatmap': {
        const { cur } = bucketDaily(commerce.orders, orderDate, (order) => parseFloat(order.total), dateWindow)
        const weekCount = Math.max(1, Math.ceil(days / 7))
        const rows = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        const cells = rows.map(() => new Array<number>(weekCount).fill(0))
        // Index 0 is window.currentStart; getDay() is 0=Sunday, so shift to a
        // Monday-first row order.
        for (let i = 0; i < cur.length; i += 1) {
          const date = new Date(dateWindow.currentStart)
          date.setDate(date.getDate() + i)
          const rowIndex = (date.getDay() + 6) % 7
          const columnIndex = Math.min(weekCount - 1, Math.floor(i / 7))
          cells[rowIndex]![columnIndex] = (cells[rowIndex]![columnIndex] ?? 0) + (cur[i] ?? 0)
        }
        return {
          kind: 'heatmap',
          unit: 'currency',
          rows,
          columns: Array.from({ length: weekCount }, (_, index) => `W${index + 1}`),
          cells,
          rowAxisLabel: 'Day of week',
          columnAxisLabel: 'Week in period',
        } as DashboardWidgetData
      }
      // RFM matrix: the analytics store's segments bucketed into recency rows ×
      // frequency columns — the same analysis as the eRFM report, on a grid.
      case 'analytics_rfm_engagement': {
        const rows = ['0–30 days', '31–90 days', '91–180 days', '180+ days']
        const columns = ['1–2 orders', '3–5 orders', '6+ orders']
        const cells = rows.map(() => new Array<number>(columns.length).fill(0))
        const rowFor = (recencyDays: number) => (
          recencyDays <= 30 ? 0 : recencyDays <= 90 ? 1 : recencyDays <= 180 ? 2 : 3
        )
        const columnFor = (frequency: number) => (frequency <= 2 ? 0 : frequency <= 5 ? 1 : 2)
        analytics.rfmSegments.forEach((segment) => {
          const rowIndex = rowFor(segment.recencyDays)
          const columnIndex = columnFor(segment.frequency)
          cells[rowIndex]![columnIndex] = (cells[rowIndex]![columnIndex] ?? 0) + segment.count
        })
        return {
          kind: 'heatmap',
          unit: 'count',
          rows,
          columns,
          cells,
          total: analytics.rfmAnalyzed,
          rowAxisLabel: 'Recency',
          columnAxisLabel: 'Frequency',
        } as DashboardWidgetData
      }
      case 'commerce_revenue': {
        const ranges = sliceRecordsByWindow(commerce.orders, orderDate, dateWindow)
        const currentRevenue = ranges.current.reduce((total, order) => total + parseFloat(order.total), 0)
        const previousRevenue = ranges.previous.reduce((total, order) => total + parseFloat(order.total), 0)
        const kpi = buildKpiData(currentRevenue, pickPreviousValue(filters, currentRevenue, previousRevenue), 'currency', 'Gross revenue in the selected period')
        const { cur } = bucketDaily(commerce.orders, orderDate, (order) => parseFloat(order.total), dateWindow)
        return { ...kpi, ...(!canCompare && { delta: null, deltaLabel: 'No comparison' }), sparkline: cur } as DashboardWidgetData
      }
      case 'commerce_orders': {
        const ranges = sliceRecordsByWindow(commerce.orders, orderDate, dateWindow)
        const kpi = buildKpiData(ranges.current.length, pickPreviousValue(filters, ranges.current.length, ranges.previous.length), 'count', 'Orders placed in the selected period')
        const { cur } = bucketDaily(commerce.orders, orderDate, () => 1, dateWindow)
        return { ...kpi, ...(!canCompare && { delta: null, deltaLabel: 'No comparison' }), sparkline: cur } as DashboardWidgetData
      }
      case 'commerce_aov': {
        const ranges = sliceRecordsByWindow(commerce.orders, orderDate, dateWindow)
        const current = ranges.current.length
          ? ranges.current.reduce((total, order) => total + parseFloat(order.total), 0) / ranges.current.length
          : 0
        const previous = ranges.previous.length
          ? ranges.previous.reduce((total, order) => total + parseFloat(order.total), 0) / ranges.previous.length
          : 0
        const kpi = buildKpiData(current, pickPreviousValue(filters, current, previous), 'currency', 'Average order value for the current period')
        const revenueByDay = bucketDaily(commerce.orders, orderDate, (order) => parseFloat(order.total), dateWindow).cur
        const ordersByDay = bucketDaily(commerce.orders, orderDate, () => 1, dateWindow).cur
        return {
          ...kpi,
          ...(!canCompare && { delta: null, deltaLabel: 'No comparison' }),
          sparkline: revenueByDay.map((revenue, index) => (ordersByDay[index] ? revenue / ordersByDay[index]! : 0)),
        } as DashboardWidgetData
      }
      case 'commerce_conversion_rate': {
        // The storefront's orders against its visits (it was a fixed 2.6% against 2.42%).
        const ranges = sliceRecordsByWindow(commerce.orders, orderDate, dateWindow)
        const current = conversion(storefrontOrders(ranges.current).length, visitsBetween(windowFrom, windowTo))
        const previous = conversion(storefrontOrders(ranges.previous).length, visitsBetween(windowTo, windowTo + days))
        return buildKpiData(current, pickPreviousValue(filters, current, previous), 'percent', 'Storefront visits that became an order')
      }
      case 'commerce_revenue_over_time': {
        // One point per calendar day (the old per-order points made the x-axis lie).
        const { cur, prev } = bucketDaily(commerce.orders, orderDate, (order) => parseFloat(order.total), dateWindow)
        const revenueSeries: DashboardWidgetData = {
          kind: 'series',
          unit: 'currency',
          labels: windowPointLabels(dateWindow),
          series: [
            { name: 'Revenue', data: cur },
            // Shopify-style dashed previous-period line (aligned day-by-day).
            ...(canCompare ? [{ name: 'Previous period', data: prev, isComparison: true }] : []),
          ],
        }
        return revenueSeries
      }
      case 'commerce_revenue_by_channel': {
        // The order's real sales channel inside the dashboard's window — `id % channels.length`
        // invented an even split and ignored the date range. Amazon / eBay read as "Marketplace".
        const channels = ['Online Store', 'Instagram Shop', 'Marketplace', 'POS']
        const totals = new Map<string, number>(channels.map((channel) => [channel, 0]))
        sliceRecordsByWindow(commerce.orders, orderDate, dateWindow).current.forEach((order) => {
          const channel = channels.includes(order.salesChannel) ? order.salesChannel : 'Marketplace'
          totals.set(channel, (totals.get(channel) ?? 0) + parseFloat(order.total))
        })
        return buildSeriesData(channels, channels.map((channel) => totals.get(channel) ?? 0), 'currency', 'Revenue')
      }
      case 'commerce_recent_orders': {
        const rows = [...commerce.orders]
          .sort((left, right) => (right.date ?? '').localeCompare(left.date ?? ''))
          .slice(0, 6)
          .map((order) => ({
            order: order.orderNumber,
            customer: order.customer.name,
            // With the thousands separator, as Sales Orders writes it: this read "$1180.00".
            total: formatCurrencyCents(Number(order.total)),
            status: order.status ?? 'Unknown',
          }))
        return buildTableData(
          [
            { key: 'order', label: 'Order' },
            { key: 'customer', label: 'Customer' },
            { key: 'status', label: 'Status', cellType: 'status', statusType: 'order' },
            { key: 'total', label: 'Total', align: 'end' },
          ],
          rows,
        )
      }
      case 'marketing_open_rate': {
        const sentCampaigns = campaigns.campaigns.filter((campaign) => campaign.status === 'Sent')
        const current = averageRate(sentCampaigns.map((campaign) => campaign.metrics), openRate)
        // Against the average as it stood when the period began (it was "current minus 1.8").
        const before = sentCampaigns.filter(sentBeforeWindow)
        const previous = before.length ? averageRate(before.map((campaign) => campaign.metrics), openRate) : current
        const kpi = buildKpiData(current, pickPreviousValue(filters, current, previous), 'percent', 'Average open rate across sent campaigns')
        const perCampaign = [...sentCampaigns]
          .sort((a, b) => (a.sentDate ?? '').localeCompare(b.sentDate ?? ''))
          .map((campaign) => openRate(campaign.metrics))
        return { ...kpi, sparkline: perCampaign } as DashboardWidgetData
      }
      case 'marketing_click_rate': {
        const sentCampaigns = campaigns.campaigns.filter((campaign) => campaign.status === 'Sent')
        const current = averageRate(sentCampaigns.map((campaign) => campaign.metrics), clickRate)
        const before = sentCampaigns.filter(sentBeforeWindow)
        const previous = before.length ? averageRate(before.map((campaign) => campaign.metrics), clickRate) : current
        return buildKpiData(current, pickPreviousValue(filters, current, previous), 'percent', 'Average click rate across sent campaigns')
      }
      case 'marketing_sends': {
        // Every campaign that has gone out, one still sending included: the same total as Email Campaigns.
        // Against what had gone out when the period began (it was a fixed 92%).
        const current = campaigns.campaigns.reduce((total, campaign) => total + campaign.metrics.sent, 0)
        const previous = campaigns.campaigns.filter((campaign) => campaign.sentDate && sentBeforeWindow(campaign)).reduce((total, campaign) => total + campaign.metrics.sent, 0)
        return buildKpiData(current, pickPreviousValue(filters, current, previous), 'count', 'Campaign sends')
      }
      case 'marketing_open_rate_over_time': {
        const sentCampaigns = [...campaigns.campaigns]
          .filter((campaign) => campaign.status === 'Sent')
          .sort((left, right) => (left.sentDate ?? '').localeCompare(right.sentDate ?? ''))
          .slice(-7)
        const labels = sentCampaigns.map((campaign) => sendLabel(campaign.sentDate))
        const values = sentCampaigns.map((campaign) => openRate(campaign.metrics))
        return buildSeriesData(labels, values, 'percent', 'Open Rate')
      }
      case 'marketing_campaign_revenue': {
        const grouped = new Map<string, number>()
        campaigns.campaigns
          .filter((campaign) => campaign.status === 'Sent')
          .forEach((campaign) => {
            const folderName = folders.getFolder(campaign.folderId)?.name ?? 'Unfiled'
            grouped.set(folderName, (grouped.get(folderName) ?? 0) + campaign.metrics.revenue)
          })
        const labels = Array.from(grouped.keys())
        return buildSeriesData(labels, labels.map((label) => grouped.get(label) ?? 0), 'currency', 'Revenue')
      }
      case 'marketing_top_campaigns': {
        const rows = [...campaigns.campaigns]
          .filter((campaign) => campaign.status === 'Sent')
          .sort((left, right) => right.metrics.revenue - left.metrics.revenue)
          .slice(0, 6)
          .map((campaign) => ({
            campaign: campaign.name,
            status: campaign.status,
            openRate: formatRate(openRate(campaign.metrics)),
            revenue: formatNumber(campaign.metrics.revenue, 'currency'),
          }))
        // dimension 'table' (shadcn Overview seed) opts into a real table with a
        // status chip; without it the campaign/revenue columns keep rendering as
        // the meter list on the older dashboards.
        const statusColumn: DashboardTableColumn = widget.dimension === 'table'
          ? { key: 'status', label: 'Status', cellType: 'status', statusType: 'campaign' }
          : { key: 'status', label: 'Status' }
        return buildTableData(
          [
            { key: 'campaign', label: 'Campaign' },
            statusColumn,
            { key: 'openRate', label: 'Open Rate', align: 'end' },
            { key: 'revenue', label: 'Revenue', align: 'end' },
          ],
          rows,
        )
      }
      case 'analytics_total_revenue': {
        // The same figure as Sales Summary: the last 30 days of orders, against the 30 before.
        const sales = analytics.salesBySource({ preset: 'Last 30 days' })
        return buildKpiData(sales.revenue, sales.prior?.revenue ?? sales.revenue, 'currency', 'Attributed revenue from analytics')
      }
      case 'analytics_total_orders': {
        // The same figure as Sales Summary: the last 30 days of orders, against the 30 before.
        const sales = analytics.salesBySource({ preset: 'Last 30 days' })
        return buildKpiData(sales.orders, sales.prior?.orders ?? sales.orders, 'count', 'Orders summarized in analytics')
      }
      case 'analytics_active_subscribers': {
        // The subscribed contacts, counted (this card used to say 450,000 beside a list of 45,231).
        const subscribed = contacts.contacts.filter((contact) => contact.status === 'Subscribed')
        return buildKpiData(subscribed.length, subscribed.filter(joinedBeforeWindow).length, 'count', 'Current active audience')
      }
      case 'analytics_sends_over_time':
        return buildSeriesData(
          analytics.chartData.map((point) => point.date),
          analytics.chartData.map((point) => point.sends),
          'count',
          'Sends',
        )
      // Compared with the audience as it stood when the period began: the contacts who had joined by then.
      case 'contacts_total':
        return buildKpiData(contacts.contacts.length, contacts.contacts.filter(joinedBeforeWindow).length, 'count', 'Total audience records')
      case 'contacts_subscribed': {
        const subscribed = contacts.contacts.filter((contact) => contact.status === 'Subscribed')
        return buildKpiData(subscribed.length, subscribed.filter(joinedBeforeWindow).length, 'count', 'Subscribed contacts in the audience')
      }
      case 'contacts_growth': {
        // Audience size at the end of each day: everyone signed up before the window plus the
        // running total inside it. This used to plot the index 1…7 — a straight line whatever
        // the data said.
        const signedUp = (contact: { createdAt?: string }) => parseLocalDateKey(contact.createdAt)
        const before = contacts.contacts.filter(joinedBeforeWindow).length
        const { cur } = bucketDaily(contacts.contacts, signedUp, () => 1, dateWindow)
        let running = before
        return buildSeriesData(
          windowPointLabels(dateWindow),
          cur.map((added) => (running += added)),
          'count',
          'Total contacts',
        )
      }
      case 'contacts_top_segments': {
        const rows = [...contacts.segments]
          .sort((left, right) => right.count - left.count)
          .slice(0, 6)
          .map((segment) => ({
            segment: segment.name,
            count: formatNumber(segment.count, 'count'),
            type: segment.type,
            status: segment.status,
          }))
        return buildTableData(
          [
            { key: 'segment', label: 'Segment' },
            { key: 'count', label: 'Count', align: 'end' },
            { key: 'type', label: 'Type' },
            { key: 'status', label: 'Status' },
          ],
          rows,
        )
      }
      case 'service_open_tickets': {
        const openTickets = tickets.visibleTickets.filter((ticket) => ticket.status !== 'Closed').length
        return buildKpiData(openTickets, openTickets * 1.08, 'count', 'Tickets still requiring action')
      }
      case 'service_resolution_rate': {
        const resolved = tickets.visibleTickets.filter((ticket) => ticket.status === 'Closed').length
        const rate = tickets.visibleTickets.length ? (resolved / tickets.visibleTickets.length) * 100 : 0
        return buildKpiData(rate, rate - 2.5, 'percent', 'Closed tickets as a share of total tickets')
      }
      case 'service_ticket_volume': {
        // Tickets created per day inside the window (was the index 1…7, unrelated to the data).
        const created = (ticket: { createdAt?: string }) => new Date(ticket.createdAt ?? '')
        const { cur } = bucketDaily(tickets.visibleTickets, created, () => 1, dateWindow)
        return buildSeriesData(windowPointLabels(dateWindow), cur, 'count', 'Tickets created')
      }
      case 'service_recent_tickets': {
        const rows = [...tickets.visibleTickets]
          .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
          .slice(0, 6)
          .map((ticket) => ({
            ticket: ticket.number,
            subject: ticket.subject,
            status: ticket.status,
            assignee: ticket.assignee,
          }))
        return buildTableData(
          [
            { key: 'ticket', label: 'Ticket' },
            { key: 'subject', label: 'Subject' },
            { key: 'status', label: 'Status' },
            { key: 'assignee', label: 'Assignee' },
          ],
          rows,
        )
      }
      case 'service_new_tickets': {
        const ranges = sliceRecordsByWindow(tickets.visibleTickets, (t) => new Date(t.createdAt ?? ''), dateWindow)
        return buildKpiData(ranges.current.length, pickPreviousValue(filters, ranges.current.length, ranges.previous.length), 'count', 'Tickets created in the selected period')
      }
      case 'service_pending_tickets': {
        const pending = tickets.visibleTickets.filter((t) => t.status === 'Pending' || t.status === 'On Hold').length
        return buildKpiData(pending, pending * 1.1, 'count', 'Tickets waiting or on hold')
      }
      case 'service_unresolved_tickets': {
        const unresolved = tickets.visibleTickets.filter((t) => t.status !== 'Closed').length
        return buildKpiData(unresolved, unresolved * 1.05, 'count', 'All unresolved tickets')
      }
      case 'service_support_health': {
        const open = tickets.visibleTickets.filter((t) => t.status === 'Open').length
        const unresolved = tickets.visibleTickets.filter((t) => t.status !== 'Closed')
        const kpi = buildKpiData(open, open * 1.08, 'count', 'Open tickets requiring action')
        if (!unresolved.length) return kpi
        const oldestMs = Math.min(...unresolved.map((t) => new Date(t.createdAt ?? '').getTime()).filter((ms) => !Number.isNaN(ms)))
        const oldestDays = Number.isFinite(oldestMs) ? Math.max(1, Math.round((Date.now() - oldestMs) / MS_PER_DAY)) : null
        return {
          ...kpi,
          secondaryStat: `${unresolved.length} unresolved${oldestDays != null ? ` · oldest ${oldestDays}d` : ''}`,
        } as DashboardWidgetData
      }
      case 'service_tickets_by_channel': {
        // Tally the tickets' real channel — this used to split the ticket count 55/30/15.
        const channelCounts = new Map<string, number>()
        tickets.visibleTickets.forEach((t) => {
          const channel = t.channel || 'Unspecified'
          channelCounts.set(channel, (channelCounts.get(channel) ?? 0) + 1)
        })
        const labels = Array.from(channelCounts.keys())
        return buildSeriesData(labels, labels.map((label) => channelCounts.get(label) ?? 0), 'count', 'Tickets')
      }
      case 'service_tickets_by_type': {
        const typeCounts = new Map<string, number>()
        tickets.visibleTickets.forEach((t) => {
          typeCounts.set(t.type || 'Untyped', (typeCounts.get(t.type || 'Untyped') ?? 0) + 1)
        })
        const labels = Array.from(typeCounts.keys())
        return buildSeriesData(labels, labels.map((l) => typeCounts.get(l) ?? 0), 'count', 'Tickets')
      }
      case 'marketing_email_volume': {
        // Grouped-bar view (shadcn Overview) shows the last 8 sends so the
        // chart reads as a full comparison; the timeseries view keeps its 7.
        const isBars = widget.type === 'bar'
        const sentCampaigns = [...campaigns.campaigns]
          .filter((c) => c.status === 'Sent')
          .sort((a, b) => (a.sentDate ?? '').localeCompare(b.sentDate ?? ''))
          .slice(isBars ? -8 : -7)
        return {
          kind: 'series',
          unit: 'count',
          labels: sentCampaigns.map((c) => sendLabel(c.sentDate)),
          series: [
            { name: 'Sent', data: sentCampaigns.map((c) => c.metrics.sent) },
            { name: 'Delivered', data: sentCampaigns.map((c) => delivered(c.metrics.sent)) },
          ],
        }
      }
      case 'marketing_recent_campaigns': {
        const rows = [...campaigns.campaigns]
          .filter((c) => c.status === 'Sent')
          .sort((a, b) => (b.sentDate ?? '').localeCompare(a.sentDate ?? ''))
          .slice(0, 5)
          .map((c) => ({
            campaign: c.name,
            status: c.status,
            sent: formatNumber(c.metrics.sent, 'count'),
            delivered: formatNumber(delivered(c.metrics.sent), 'count'),
            opens: formatRate(openRate(c.metrics)),
            clicks: formatRate(clickRate(c.metrics)),
            revenue: formatNumber(c.metrics.revenue, 'currency'),
          }))
        return buildTableData(
          [
            { key: 'campaign', label: 'Campaign' },
            { key: 'status', label: 'Status' },
            { key: 'sent', label: 'Sent', align: 'end' },
            { key: 'delivered', label: 'Delivered', align: 'end' },
            { key: 'opens', label: 'Opens', align: 'end' },
            { key: 'clicks', label: 'Clicks', align: 'end' },
            { key: 'revenue', label: 'Revenue', align: 'end' },
          ],
          rows,
        )
      }
      case 'marketing_total_campaign_revenue': {
        const sentCampaigns = [...campaigns.campaigns]
          .filter((c) => c.status === 'Sent')
          .sort((a, b) => (a.sentDate ?? '').localeCompare(b.sentDate ?? ''))
          .slice(-7)
        const labels = sentCampaigns.map((c) => sendLabel(c.sentDate))
        const values = sentCampaigns.map((c) => c.metrics.revenue)
        return buildSeriesData(labels, values, 'currency', 'Revenue')
      }
      case 'marketing_deliverability_score': {
        // Sender reputation grade out of 10. A mailbox provider weighs bounce
        // history, complaint rate, and domain authentication alongside raw
        // delivery — restating the seeded 97% delivery rate would peg this at
        // 10/10 (a full ring, which reads as "no data" rather than "healthy").
        const score = 8
        if (widget.type === 'gauge') {
          return {
            kind: 'gauge',
            pct: score * 10,
            centerValue: `${score} / 10`,
            centerCaption: 'score',
            arc: 'three-quarter',
          }
        }
        return buildKpiData(score, score - 0.2, 'count', `${score} / 10 deliverability health`)
      }
      case 'contacts_by_domain': {
        const domainCounts = new Map<string, number>()
        contacts.contacts.forEach((c) => {
          const domain = c.email?.split('@')[1] ?? 'unknown'
          domainCounts.set(domain, (domainCounts.get(domain) ?? 0) + 1)
        })
        const sorted = [...domainCounts.entries()].sort((a, b) => b[1] - a[1])
        if (widget.type === 'donut') {
          const top = sorted.slice(0, 5)
          return {
            kind: 'donut',
            variant: 'ring',
            segments: top.map(([domain, count]) => ({ label: domain, value: count, formattedValue: formatNumber(count, 'count') })),
            centerValue: formatNumber(contacts.contacts.length, 'count'),
            centerCaption: 'contacts',
          }
        }
        const bars = sorted.slice(0, 6)
        return buildSeriesData(bars.map(([d]) => d), bars.map(([, v]) => v), 'count', 'Contacts')
      }
      // Same derivations as the subscriber-summary table, on the breakdown
      // chassis: lifetime total as the headline, subscribed share as the
      // progress read, then the movement rows.
      case 'contacts_subscriber_health': {
        const subscribed = contacts.contacts.filter((c) => c.status === 'Subscribed').length
        const unsubscribed = contacts.contacts.filter((c) => c.status === 'Unsubscribed').length
        const net = subscribed - unsubscribed
        const total = contacts.contacts.length
        const subscribedPct = total > 0 ? (subscribed / total) * 100 : 0
        return {
          kind: 'breakdown',
          headline: { value: formatNumber(total, 'count'), caption: 'Lifetime contacts' },
          progress: { pct: subscribedPct, tone: 'blue' },
          rows: [
            { label: 'Unique subscribers', value: formatNumber(subscribed, 'count'), tone: 'success' },
            { label: 'Unique unsubscribers', value: formatNumber(unsubscribed, 'count'), tone: net >= 0 ? 'default' : 'alert' },
            {
              label: 'Net growth / attrition',
              value: (net >= 0 ? '+' : '') + formatNumber(net, 'count'),
              tone: net >= 0 ? 'success' : 'alert',
            },
            { label: 'Subscribed share', value: formatPercent(subscribedPct), tone: 'default' },
          ],
          linkLabel: 'Open contacts',
        } as DashboardWidgetData
      }
      case 'contacts_subscriber_summary': {
        const subscribed = contacts.contacts.filter((c) => c.status === 'Subscribed').length
        const unsubscribed = contacts.contacts.filter((c) => c.status === 'Unsubscribed').length
        const net = subscribed - unsubscribed
        return buildTableData(
          [
            { key: 'metric', label: 'Metric' },
            { key: 'value', label: 'Value', align: 'end' },
          ],
          [
            { metric: 'Unique Subscribers', value: formatNumber(subscribed, 'count') },
            { metric: 'Unique Unsubscribers', value: formatNumber(unsubscribed, 'count') },
            { metric: 'Net Growth/Attrition', value: (net >= 0 ? '+' : '') + formatNumber(net, 'count') },
          ],
        )
      }
      case 'marketing_live_activity':
        return { kind: 'activity', items: liveActivity() }
      case 'retail_revenue': {
        const sales = retailSales()
        return retailKpi(taken(sales.current), taken(sales.previous), 'currency', 'Retail revenue from POS')
      }
      case 'retail_sale_count': {
        const sales = retailSales()
        return retailKpi(completed(sales.current).length, completed(sales.previous).length, 'count', 'Completed POS sales')
      }
      case 'retail_customer_count': {
        // Customers the register knows by name; a walk-in is not counted.
        const named = (list: Sale[]) => new Set(list.filter((sale) => sale.customer.name !== 'Walk-in customer').map((sale) => sale.customer.name)).size
        const sales = retailSales()
        return retailKpi(named(sales.current), named(sales.previous), 'count', 'Named retail customers')
      }
      case 'retail_gross_profit': {
        const sales = retailSales()
        return retailKpi(profitOn(sales.current), profitOn(sales.previous), 'currency', 'Revenue minus COGS')
      }
      case 'retail_discounted': {
        const sales = retailSales()
        return retailKpi(markdownsOn(sales.current).off, markdownsOn(sales.previous).off, 'currency', 'Discount value applied')
      }
      case 'retail_discounted_pct': {
        const sales = retailSales()
        const share = (list: Sale[]) => { const m = markdownsOn(list); return m.shelf ? (m.off / m.shelf) * 100 : 0 }
        return retailKpi(share(sales.current), share(sales.previous), 'percent', 'Share of revenue lost to discounts')
      }
      case 'retail_avg_sale_value': {
        const sales = retailSales()
        const average = (list: Sale[]) => (completed(list).length ? taken(completed(list)) / completed(list).length : 0)
        return retailKpi(average(sales.current), average(sales.previous), 'currency', 'Average basket value')
      }
      case 'retail_avg_items_per_sale': {
        const sales = retailSales()
        const average = (list: Sale[]) => (completed(list).length ? itemsIn(completed(list)) / completed(list).length : 0)
        return retailKpi(average(sales.current), average(sales.previous), 'count', 'Average items per sale')
      }
      case 'retail_sales_today': {
        const k = retail.kpis
        return buildKpiData(k.salesToday, pickPreviousValue(filters, k.salesToday, k.salesYesterday), 'currency', `Sales today · ${retailLabel.toLowerCase()}`)
      }
      case 'retail_avg_basket': {
        const k = retail.kpis
        const previous = k.avgBasket / (1 + k.avgBasketTrend / 100)
        return buildKpiData(k.avgBasket, pickPreviousValue(filters, k.avgBasket, previous), 'currency', 'Average basket per transaction today')
      }
      case 'retail_returns_today': {
        const k = retail.kpis
        return buildKpiData(k.returnsToday, pickPreviousValue(filters, k.returnsToday, k.returnsYesterday), 'count', 'Refunds and partial refunds today')
      }
      case 'retail_sales_by_location': {
        // The stores that sell, in the period on screen (it added up every sale on record).
        const inPeriod = completed(sliceRecordsByWindow(commerce.posOrders, orderDate, dateWindow).current)
        const rows = retail.locationList
          .map((loc) => ({ label: loc.name, value: taken(inPeriod.filter((o) => o.pos?.locationId === loc.id)) }))
          .filter((row) => row.value > 0)
          .sort((a, b) => b.value - a.value)
        return buildSeriesData(rows.map((r) => r.label), rows.map((r) => Math.round(r.value)), 'currency', 'Revenue')
      }
      case 'retail_top_skus': {
        const tally = new Map<string, { count: number; revenue: number }>()
        completed(retailSales().current).forEach((o) => {
          o.lineItems.forEach((li) => {
            const row = tally.get(li.sku) ?? { count: 0, revenue: 0 }
            row.count += li.qty
            row.revenue += li.qty * parseFloat(li.price)
            tally.set(li.sku, row)
          })
        })
        const rows = Array.from(tally.entries())
          .sort(([, a], [, b]) => b.revenue - a.revenue)
          .slice(0, 6)
          .map(([sku, v]) => ({ sku, units: formatNumber(v.count, 'count'), revenue: formatNumber(v.revenue, 'currency') }))
        return buildTableData(
          [
            { key: 'sku', label: 'SKU' },
            { key: 'units', label: 'Units', align: 'end' },
            { key: 'revenue', label: 'Revenue', align: 'end' },
          ],
          rows,
        )
      }
      case 'retail_top_associates': {
        const inPeriod = completed(retailSales().current)
        const rows = retail.staffList
          .map((a) => {
            const sales = inPeriod.filter((o) => o.pos?.staffId === a.id)
            return {
              staff: a.name,
              role: STAFF_ROLE_LABELS[a.role],
              transactions: sales.length,
              revenue: sales.reduce((s, o) => s + parseFloat(o.total), 0),
            }
          })
          .filter((r) => r.transactions > 0)
          .sort((a, b) => b.revenue - a.revenue)
          .slice(0, 5)
          .map((r) => ({
            staff: r.staff,
            role: r.role,
            transactions: formatNumber(r.transactions, 'count'),
            revenue: formatNumber(r.revenue, 'currency'),
          }))
        return buildTableData(
          [
            { key: 'staff', label: 'Staff' },
            { key: 'role', label: 'Role' },
            { key: 'transactions', label: 'Txns', align: 'end' },
            { key: 'revenue', label: 'Revenue', align: 'end' },
          ],
          rows,
        )
      }
      case 'merch_total_revenue': {
        const a = merchandising.analytics
        const previous = a.totalRevenue / (1 + a.totalRevenueTrend / 100)
        return buildKpiData(a.totalRevenue, pickPreviousValue(filters, a.totalRevenue, previous), 'currency', 'Storefront revenue across all channels')
      }
      case 'merch_cloud_revenue': {
        const a = merchandising.analytics
        const previous = a.merchCloudRevenue / (1 + a.merchCloudRevenueTrend / 100)
        return buildKpiData(a.merchCloudRevenue, pickPreviousValue(filters, a.merchCloudRevenue, previous), 'currency', 'Revenue from MerchCloud-driven sessions')
      }
      case 'merch_cloud_share': {
        const a = merchandising.analytics
        const previous = a.merchCloudShare - a.merchCloudShareTrend
        return buildKpiData(a.merchCloudShare, pickPreviousValue(filters, a.merchCloudShare, previous), 'percent', 'MerchCloud share of total revenue')
      }
      case 'merch_aov': {
        const a = merchandising.analytics
        const previous = a.avgOrderValue / (1 + a.avgOrderValueTrend / 100)
        return buildKpiData(a.avgOrderValue, pickPreviousValue(filters, a.avgOrderValue, previous), 'currency', 'Average order value')
      }
      case 'merch_revenue_trend': {
        const trend = merchandising.analytics.revenueTrend.slice(-days)
        const labels = trend.map((p) => p.date.slice(5))
        return {
          kind: 'series',
          unit: 'currency',
          labels,
          series: [
            { name: 'Total revenue', data: trend.map((p) => p.total) },
            { name: 'MerchCloud-driven', data: trend.map((p) => p.merchCloud) },
          ],
        }
      }
      case 'merch_contribution': {
        const data = merchandising.analytics.contribution
        return buildSeriesData(data.map((d) => d.label), data.map((d) => d.value), 'currency', 'Revenue')
      }
      case 'demo_channel_trend': {
        // Revenue by where the order came from, a point a week (a day for a short period), counted
        // from the orders. It was six sine waves around typed-in bases.
        const ranges = sliceRecordsByWindow(commerce.orders, orderDate, dateWindow)
        const online = ranges.current.filter((order) => order.channelType !== 'offline_store')
        // "Compare" view (widget.type === 'bar'): one bar per source for the whole period.
        if (widget.type === 'bar') {
          const totals = revenueBySource(online)
          return {
            kind: 'series',
            unit: 'currency',
            labels: [...SOURCES],
            series: [{ name: 'Revenue', data: SOURCES.map((source) => Math.round(totals.get(source) ?? 0)) }],
          }
        }
        // Whole weeks ending today; a part week at the start is left out, or the line would open on a dip.
        const span = days >= 14 ? 7 : 1
        const points = Math.floor(days / span)
        const firstDay = dateWindow.currentEnd.getTime() - (points * span - 1) * MS_PER_DAY
        const series = SOURCES.map((source) => ({ name: source as string, data: new Array<number>(points).fill(0) }))
        online.forEach((order) => {
          const index = Math.floor((startOfDay(orderDate(order)).getTime() - startOfDay(new Date(firstDay)).getTime()) / (span * MS_PER_DAY))
          const line = series[SOURCES.indexOf(sourceOf(order) as (typeof SOURCES)[number])]
          if (line && index >= 0 && index < points) line.data[index] = (line.data[index] ?? 0) + parseFloat(order.total)
        })
        series.forEach((line) => { line.data = line.data.map((value) => Math.round(value)) })
        return {
          kind: 'series',
          unit: 'currency',
          labels: Array.from({ length: points }, (_, index) => shortDate(new Date(firstDay + index * span * MS_PER_DAY))),
          series,
        }
      }
      case 'demo_channel_mix': {
        // Where the storefront's visits come from in the period (src/business/traffic.ts), as shares.
        const visits = visitsBy('source', windowFrom, windowTo)
        const total = visits.reduce((sum, part) => sum + part.visits, 0) || 1
        return {
          kind: 'series',
          unit: 'percent',
          labels: visits.map((part) => part.label),
          series: [{ name: 'Share', data: visits.map((part) => Math.round((part.visits / total) * 1000) / 10) }],
        }
      }
      case 'overview_metric_explorer': {
        // Composite KPI-strip + chart payload. Always daily buckets (grain is
        // intentionally ignored, like the standalone KPI widgets).
        const revenue = bucketDaily(commerce.orders, orderDate, (order) => parseFloat(order.total), dateWindow)
        const orderCounts = bucketDaily(commerce.orders, orderDate, () => 1, dateWindow)
        const compareOff = filters.comparison === 'none'

        const revTotal = revenue.cur.reduce((a, b) => a + b, 0)
        const revPrevTotal = revenue.prev.reduce((a, b) => a + b, 0)
        const orderTotal = orderCounts.cur.reduce((a, b) => a + b, 0)
        const orderPrevTotal = orderCounts.prev.reduce((a, b) => a + b, 0)
        const aov = orderTotal ? revTotal / orderTotal : 0
        const aovPrev = orderPrevTotal ? revPrevTotal / orderPrevTotal : 0
        const aovSeries = (rev: number[], counts: number[], fallback: number) =>
          rev.map((value, index) => ((counts[index] ?? 0) > 0 ? value / (counts[index] ?? 1) : fallback))
        // The same conversion as the standalone card: storefront orders against visits, day by day.
        const storeCounts = bucketDaily(storefrontOrders(commerce.orders), orderDate, () => 1, dateWindow)
        const conv = conversion(storeCounts.cur.reduce((a, b) => a + b, 0), visitsBetween(windowFrom, windowTo))
        const convPrev = conversion(storeCounts.prev.reduce((a, b) => a + b, 0), visitsBetween(windowTo, windowTo + days))
        // One point a day, oldest first; a single day is drawn by the hour, where the day's rate is all there is.
        const convSeries = (counts: number[], lastDayAgo: number, whole: number) =>
          counts.length === days ? counts.map((orders, index) => conversion(orders, visitsOn(lastDayAgo + days - 1 - index))) : counts.map(() => whole)

        const deltaOf = (current: number, previous: number) => {
          if (compareOff) return { text: '', positive: true }
          return signedPct(current, previous)
        }
        const convDelta = compareOff
          ? { text: '', positive: true }
          : { text: `${conv >= convPrev ? '+' : '−'}${Math.abs(conv - convPrev).toFixed(2)} pp`, positive: conv >= convPrev }

        return {
          kind: 'metric_explorer',
          ...comparisonVsLabels(filters, days),
          xLabels: windowAxisLabels(dateWindow),
          pointLabels: windowPointLabels(dateWindow),
          metrics: [
            {
              key: 'revenue', label: 'Revenue', sub: 'Daily net revenue', unit: 'currency',
              value: revTotal, formattedValue: formatNumber(revTotal, 'currency'),
              ...(() => { const d = deltaOf(revTotal, revPrevTotal); return { delta: d.text, deltaPositive: d.positive } })(),
              cur: revenue.cur, prev: revenue.prev, zeroBased: true,
            },
            {
              key: 'orders', label: 'Orders', sub: 'Orders placed per day', unit: 'count',
              value: orderTotal, formattedValue: formatNumber(orderTotal, 'count'),
              ...(() => { const d = deltaOf(orderTotal, orderPrevTotal); return { delta: d.text, deltaPositive: d.positive } })(),
              cur: orderCounts.cur, prev: orderCounts.prev, zeroBased: true,
            },
            {
              key: 'aov', label: 'Average order value', sub: 'Average order value per day', unit: 'currency',
              value: aov, formattedValue: formatNumber(aov, 'currency'),
              ...(() => { const d = deltaOf(aov, aovPrev); return { delta: d.text, deltaPositive: d.positive } })(),
              cur: aovSeries(revenue.cur, orderCounts.cur, aov), prev: aovSeries(revenue.prev, orderCounts.prev, aovPrev), zeroBased: false,
            },
            {
              key: 'conv', label: 'Conversion rate', sub: 'Visit-to-order conversion', unit: 'percent',
              value: conv, formattedValue: formatNumber(conv, 'percent'),
              delta: convDelta.text, deltaPositive: convDelta.positive,
              cur: convSeries(storeCounts.cur, windowFrom, conv), prev: convSeries(storeCounts.prev, windowTo, convPrev), zeroBased: false,
            },
          ],
        }
      }
      case 'overview_campaign_funnel': {
        // The period's campaigns, from send to order: sends, opens and clicks are the campaigns' own;
        // sessions are the visits email brought, orders the ones credited to email, carts what that
        // many orders imply. (It was six fixture numbers ending in 10 orders and $4,450.)
        const sentCampaigns = campaigns.campaigns.filter((campaign) => campaign.status === 'Sent' && sentInWindow(campaign))
        const add = (pick: (metrics: (typeof sentCampaigns)[number]['metrics']) => number) => sentCampaigns.reduce((sum, campaign) => sum + pick(campaign.metrics), 0)
        const ranges = sliceRecordsByWindow(commerce.orders, orderDate, dateWindow)
        const emailOrders = ranges.current.filter((order) => sourceOf(order) === 'Email')
        const emailRevenue = emailOrders.reduce((sum, order) => sum + parseFloat(order.total), 0)
        const storeRevenue = ranges.current.reduce((sum, order) => sum + parseFloat(order.total), 0)
        const clicked = add((m) => m.clicks)
        const sessions = Math.min(clicked, visitsBy('source', windowFrom, windowTo).find((part) => part.label === 'Email')?.visits ?? 0)
        const orders = Math.min(emailOrders.length, sessions)
        const carts = Math.min(sessions, Math.round(orders / CART_TO_ORDER))
        const stages = [
          { label: 'Emails sent', value: add((m) => m.sent) },
          { label: 'Opened', value: add((m) => m.opens) },
          { label: 'Clicked through', value: clicked },
          { label: 'Store sessions', value: sessions },
          { label: 'Added to cart', value: carts },
          { label: 'Orders placed', value: orders },
        ]
        const first = stages[0]?.value || 1
        // The step that loses the largest share of the people who reached it.
        const drops = stages.slice(1).map((stage, index) => ({
          from: stages[index]!.label, to: stage.label,
          lost: stages[index]!.value ? 1 - stage.value / stages[index]!.value : 0,
        }))
        const worst = drops.reduce((a, b) => (b.lost > a.lost ? b : a), drops[0]!)
        return {
          kind: 'funnel',
          stages: stages.map((stage, index) => ({
            label: stage.label,
            formattedValue: formatNumber(stage.value, 'count'),
            share: index === 0 ? '100%' : `${((stage.value / first) * 100).toFixed(stage.value / first < 0.01 ? 2 : 1)}%`,
            pct: stage.value / first,
            accent: index === stages.length - 1,
          })),
          footerStats: [
            { label: 'Attributed revenue', value: formatNumber(emailRevenue, 'currency') },
            { label: 'Share of store revenue', value: `${(storeRevenue ? (emailRevenue / storeRevenue) * 100 : 0).toFixed(1)}%` },
            { label: 'Cart to order', value: `${(carts ? (orders / carts) * 100 : 0).toFixed(1)}%` },
          ],
          warning: `Biggest drop-off: ${worst.from.toLowerCase()} → ${worst.to.toLowerCase()}, ${(worst.lost * 100).toFixed(1)}% lost`,
        }
      }
      case 'commerce_revenue_attribution': {
        // Revenue by where each order came from, counted from the period's orders (it was six fixed ratios).
        const ranges = sliceRecordsByWindow(commerce.orders, orderDate, dateWindow)
        const total = ranges.current.reduce((sum, order) => sum + parseFloat(order.total), 0)
        const bySource = revenueBySource(ranges.current)
        const sentCampaigns = campaigns.campaigns.filter((c) => c.status === 'Sent')
        const avgOpenRate = averageRate(sentCampaigns.map((c) => c.metrics), openRate)
        return {
          kind: 'donut',
          variant: 'ring',
          segments: SOURCE_ORDER
            .map((label) => ({ label, value: bySource.get(label) ?? 0 }))
            .filter((segment) => segment.value > 0)
            .sort((a, b) => b.value - a.value)
            .map((segment) => ({
              ...segment,
              formattedValue: `${formatNumber(segment.value, 'currency')} · ${(total ? (segment.value / total) * 100 : 0).toFixed(1)}%`,
            })),
          centerValue: formatNumber(total, 'currency'),
          centerCaption: 'attributed',
          footerStats: [
            { label: 'Email open rate', value: formatRate(avgOpenRate) },
            { label: 'Total contacts', value: formatNumber(contacts.contacts.length, 'count') },
          ],
        }
      }
      case 'commerce_orders_by_channel': {
        const ranges = sliceRecordsByWindow(commerce.orders, orderDate, dateWindow)
        const channels = ['Online store', 'POS retail', 'Marketplace', 'Social shop']
        // Bucket by the order's actual sales channel — `id % channels.length`
        // produced a synthetic even split that hid the real mix.
        const channelIndex = (order: { salesChannel?: string }): number => {
          if (order.salesChannel === 'Online Store') return 0
          if (order.salesChannel === 'POS') return 1
          if (order.salesChannel === 'Instagram Shop') return 3
          return 2
        }
        const tally = (orders: Array<{ salesChannel?: string }>) => {
          const counts = channels.map(() => 0)
          orders.forEach((order) => { counts[channelIndex(order)]! += 1 })
          return counts
        }
        const counts = tally(ranges.current)
        const before = tally(ranges.previous)
        // The channel whose order count grew most on the period before (it said "Marketplace" whatever the orders did).
        const growth = channels
          // A channel with a handful of orders doubles on one good week; only a real volume counts.
          .map((label, index) => ({ label, change: before[index]! >= 50 ? (counts[index]! - before[index]!) / before[index]! : null }))
          .filter((row): row is { label: string; change: number } => row.change !== null)
          .sort((a, b) => b.change - a.change)[0]
        const revenue = ranges.current.reduce((sum, order) => sum + parseFloat(order.total), 0)
        const aov = ranges.current.length ? revenue / ranges.current.length : 0
        return {
          kind: 'donut',
          variant: 'pie',
          segments: channels.map((label, index) => ({
            label,
            value: counts[index] ?? 0,
            formattedValue: formatNumber(counts[index] ?? 0, 'count'),
          })),
          footerStats: [
            { label: 'Fastest growing', value: growth ? growth.label : '—' },
            { label: 'Average order value', value: formatNumber(aov, 'currency') },
          ],
        }
      }
      case 'commerce_new_vs_returning': {
        // An order is "returning" when its buyer had bought before it (useAnalytics.returningOrderIds).
        const ranges = sliceRecordsByWindow(commerce.orders, orderDate, dateWindow)
        const returning = ranges.current.filter((order) => analytics.returningOrderIds.has(order.id)).length
        const firstTime = ranges.current.length - returning
        const returningPct = ranges.current.length ? Math.round((returning / ranges.current.length) * 100) : 0
        return {
          kind: 'donut',
          variant: 'ring',
          segments: [
            { label: 'Returning customers', value: returning, formattedValue: `${formatNumber(returning, 'count')} orders` },
            { label: 'First-time buyers', value: firstTime, formattedValue: `${formatNumber(firstTime, 'count')} orders` },
          ],
          centerValue: `${returningPct}%`,
          centerCaption: 'returning',
        }
      }
      case 'commerce_customers_over_time': {
        // Orders a day from first-time buyers and from buyers who had bought before, counted from the
        // orders. (It was each day's revenue divided by $24, with a returning share that rose by itself.)
        const isReturning = (order: { id: number }) => analytics.returningOrderIds.has(order.id)
        const recurring = bucketDaily(commerce.orders.filter(isReturning), orderDate, () => 1, dateWindow).cur
        const firstTime = bucketDaily(commerce.orders.filter((order) => !isReturning(order)), orderDate, () => 1, dateWindow).cur
        return {
          kind: 'series',
          unit: 'count',
          labels: windowPointLabels(dateWindow),
          // Stack order = series order: first-time buyers sit on the baseline.
          series: [
            { name: 'First time', data: firstTime },
            { name: 'Recurring', data: recurring },
          ],
        }
      }
      case 'commerce_sales_by_product': {
        const ranges = sliceRecordsByWindow(commerce.orders, orderDate, dateWindow)
        // The tally is shared with Da Vinci's store snapshot (productMix.ts), so both name the same top sellers.
        const rows = productSales(ranges.current)
        const grandTotal = Math.max(1, rows.reduce((sum, row) => sum + row.value, 0))
        return {
          kind: 'stacked_bar',
          variant: 'bar',
          buckets: [{
            label: 'Selected period',
            segments: rows.map((row) => ({
              key: row.name,
              value: row.value,
              formattedValue: formatNumber(row.value, 'currency'),
            })),
          }],
          legend: rows.map((row) => ({
            key: row.name,
            label: row.name,
            total: formatNumber(row.value, 'currency'),
            pct: Math.round((row.value / grandTotal) * 100),
          })),
        }
      }
      case 'commerce_revenue_goal': {
        // A range is measured against its days' share of the year's target, so one that starts last
        // year (Last 30 days, all through January) still has a goal. Only dates with no orders on
        // record have nothing to show.
        if (offset < 0 || offset + days > BUSINESS.historyDays) {
          return { kind: 'gauge', pct: 0, centerValue: '—', centerCaption: 'Choose dates in the last year', footerStats: [] }
        }
        const revenue = financials().kpis.find(k => k.key === 'revenue')!.amount
        const period = filters.rangePreset === 'year_to_date' ? 'year'
          : filters.rangePreset === 'quarter_to_date' ? 'quarter'
          : filters.rangePreset === 'month_to_date' ? 'month' : null
        const targetDays = period ? goalWindow(dateWindow.currentEnd, period).days : days
        const goal = Math.max(1, Math.round(targetDays * profit.targets.revenue / profit.calendar.yearDays))
        const pct = revenue / goal * 100
        return {
          kind: 'gauge',
          pct: Math.min(100, Math.max(0, pct)),
          centerValue: `${pct.toFixed(1)}%`,
          centerCaption: `of ${formatNumber(goal, 'currency')}`,
          footerStats: [
            { label: 'Net revenue', value: formatNumber(revenue, 'currency') },
            { label: 'Daily target', value: formatNumber(goal / targetDays, 'currency') },
          ],
        }
      }
      case 'commerce_profit_alerts': {
        // "Nothing needs your attention" is the banner's own caught-up state, not a row in it.
        const alerts = profit.ownerView.alerts.filter((alert) => alert.action)
        return {
          kind: 'attention',
          items: alerts.map((alert, index): DashboardAttentionItem => ({
            id: `profit-alert-${index}`,
            severity: alert.tone === 'error' || alert.tone === 'warning' ? 'warning' : 'info',
            title: alert.title.replace(/\.$/, ''),
            context: alert.body,
            occurredAt: new Date().toISOString(),
            actionLabel: alert.action!.label,
            dataSource: 'commerce',
            routeName: PROFIT_ALERT_ROUTES[alert.action!.target],
            ...(alert.action!.target === 'statement' ? { query: { tab: 'statement' } } : {}),
            icon: PROFIT_ALERT_ICONS[alert.tone],
          })),
        }
      }
      case 'commerce_profit_net_revenue':
        return profitKpi('revenue')
      case 'commerce_profit_gross_margin':
        return profitKpi('grossMargin')
      case 'commerce_profit_contribution':
        return profitKpi('contribution')
      case 'commerce_profit_orders':
        return profitKpi('orders')
      case 'commerce_profit_returning':
        return profitKpi('returning')
      case 'commerce_profit_breakeven':
        return breakEvenGauge(profit.ownerView)
      case 'commerce_profit_cost_shares':
        return costShareBarList(financials())
      case 'commerce_profit_by_category':
        return categoryBarList(financials())
      case 'commerce_profit_watch_list':
        return watchBreakdown(profit.ownerView)
      case 'overview_tabs': {
        const orderRows = [...commerce.orders]
          .sort((left, right) => (right.date ?? '').localeCompare(left.date ?? ''))
          .slice(0, 5)
          .map((order) => ({
            order: order.orderNumber,
            customer: order.customer.name,
            status: order.status ?? 'Unknown',
            total: formatNumber(parseFloat(order.total), 'currency'),
          }))
        const sentCampaigns = [...campaigns.campaigns]
          .filter((c) => c.status === 'Sent')
          .sort((a, b) => b.metrics.revenue - a.metrics.revenue)
          .slice(0, 4)
        const maxRevenue = Math.max(...sentCampaigns.map((c) => c.metrics.revenue), 1)
        return {
          kind: 'tabs',
          orders: orderRows,
          activity: liveActivity(),
          campaigns: sentCampaigns.map((c) => ({
            name: c.name,
            revenue: formatNumber(c.metrics.revenue, 'currency'),
            pct: Math.round((c.metrics.revenue / maxRevenue) * 100),
            meta: `${formatRate(openRate(c.metrics))} open rate · ${formatNumber(c.metrics.sent, 'count')} sent`,
          })),
          campaignsCaption: `Last ${days} days · by attributed revenue`,
        }
      }
      case 'commerce_best_sellers': {
        const tally = new Map<string, { units: number; revenue: number }>()
        commerce.posOrders.forEach((order) => {
          if (order.status !== 'Completed') return
          order.lineItems.forEach((li) => {
            const key = li.product || li.sku
            const row = tally.get(key) ?? { units: 0, revenue: 0 }
            row.units += li.qty
            row.revenue += li.qty * parseFloat(li.price)
            tally.set(key, row)
          })
        })
        const top = Array.from(tally.entries())
          .sort(([, a], [, b]) => b.revenue - a.revenue)
          .slice(0, 4)
        const max = Math.max(...top.map(([, v]) => v.revenue), 1)
        return {
          kind: 'bar_list',
          rows: top.map(([name, v]) => ({
            label: name,
            value: formatNumber(v.revenue, 'currency'),
            pct: Math.round((v.revenue / max) * 100),
            meta: `${formatNumber(v.units, 'count')} units`,
          })),
        }
      }
      case 'retail_today_breakdown': {
        const k = retail.kpis
        const delta = signedPct(k.salesToday, k.salesYesterday)
        // Each store's sales today, the figure its own page shows (it added up every sale on record).
        const rows = retail.locationList
          .filter((loc) => retail.scopedLocationIds.includes(loc.id))
          .map((loc) => ({ label: loc.name, value: loc.todaysSales }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 5)
        const max = Math.max(...rows.map((r) => r.value), 1)
        return {
          kind: 'bar_list',
          headline: { value: formatNumber(k.salesToday, 'currency'), delta: delta.text, deltaPositive: delta.positive },
          rows: rows.map((row) => ({
            label: row.label,
            value: formatNumber(row.value, 'currency'),
            pct: Math.round((row.value / max) * 100),
          })),
        }
      }
      case 'commerce_fulfillment_queue': {
        // Queue statuses → MpStatusChip fulfillment map entries.
        const chipStatus: Record<string, string> = {
          Picked: 'Picking',
          Packed: 'Packed',
          'Label Created': 'Ready to ship',
          Shipped: 'Shipped',
        }
        const counts = new Map<string, number>()
        commerce.fulfillments.forEach((item) => {
          counts.set(item.status, (counts.get(item.status) ?? 0) + 1)
        })
        return {
          kind: 'breakdown',
          rows: Array.from(counts.entries()).map(([status, count]) => ({
            label: status,
            value: formatNumber(count, 'count'),
            chip: { status: chipStatus[status] ?? status, type: 'fulfillment' },
          })),
          linkLabel: 'Open fulfillment',
        }
      }
      case 'service_tickets_breakdown': {
        const open = tickets.visibleTickets.filter((t) => t.status !== 'Closed')
        const awaiting = tickets.visibleTickets.filter((t) => t.status === 'Pending').length
        const slaCutoff = Date.now() - 48 * 60 * 60 * 1000
        const breaching = open.filter((t) => new Date(t.createdAt ?? '').getTime() < slaCutoff).length
        const resolved = tickets.visibleTickets.filter((t) => t.status === 'Closed').length
        return {
          kind: 'breakdown',
          headline: { value: formatNumber(open.length, 'count'), caption: 'open tickets' },
          rows: [
            { label: 'Awaiting your reply', value: formatNumber(awaiting, 'count') },
            // Red only when there is actually something breaching — a red zero is noise.
            { label: 'Breaching SLA', value: formatNumber(breaching, 'count'), tone: breaching > 0 ? 'alert' : 'default' },
            { label: 'Resolved today', value: formatNumber(resolved, 'count') },
          ],
          linkLabel: 'Open ticket queue',
        }
      }
      case 'marketing_deliverability_breakdown': {
        const sentCampaigns = campaigns.campaigns.filter((c) => c.status === 'Sent')
        const totalSent = sentCampaigns.reduce((sum, c) => sum + c.metrics.sent, 0)
        const delivered = totalSent ? 97 + (totalSent % 13) / 10 : 98.2
        return {
          kind: 'breakdown',
          headline: { value: `${delivered.toFixed(1)}%`, caption: 'delivered' },
          progress: { pct: delivered, tone: 'green' },
          rows: [
            { label: 'Bounce rate', value: `${(100 - delivered - 0.6).toFixed(1)}%` },
            // TODO(mock): fixture complaint/unsub rates until send telemetry exists.
            { label: 'Spam complaints', value: '0.04%' },
            { label: 'Unsubscribes', value: '0.31%' },
          ],
          warning: 'DKIM not verified on 1 sending domain',
        }
      }
      case 'marketing_journeys_in_flight': {
        const rows = [...campaigns.journeys]
          .filter((journey) => journey.status !== 'Draft')
          .map((journey) => ({
            journey,
            inFlight: Math.max(0, journey.enrolled - journey.completed),
            conversion: journey.enrolled ? (journey.completed / journey.enrolled) * 100 : 0,
          }))
          .sort((a, b) => b.inFlight - a.inFlight)
          .slice(0, 4)
        return {
          kind: 'breakdown',
          rows: rows.map(({ journey, inFlight, conversion }) => ({
            label: journey.name.split(' — ')[0] ?? journey.name,
            meta: journey.status === 'Paused'
              ? 'Paused · needs review'
              : `${journey.trigger} · ${conversion.toFixed(1)}% conversion`,
            value: formatNumber(inFlight, 'count'),
            tone: journey.status === 'Paused' ? 'warning' : 'success',
          })),
          linkLabel: 'View all journeys',
        }
      }
      case 'commerce_channel_weekly': {
        // How the shop sells, over the dashboard's range. Where an online shopper came from (email,
        // search, referral) is `demo_channel_trend`, a different question.
        const SERIES = [
          { key: 'online', label: 'Online store (DTC)' },
          { key: 'marketplace', label: 'Marketplaces' },
          { key: 'instore', label: 'In store' },
          { key: 'b2b', label: 'Business accounts (B2B)' },
        ] as const
        // A business account's order is an online store order tagged Wholesale.
        const seriesOf = (order: Order) => order.channelType === 'marketplace' ? 1
          : order.channelType === 'offline_store' ? 2 : order.tags.includes('Wholesale') ? 3 : 0
        // A column a day up to two weeks, a week up to a quarter, then a calendar month. Whole weeks only,
        // or the first column would look like a slump; the totals in the legend are the whole range's.
        const end = startOfDay(dateWindow.currentEnd)
        const daysBack = (date: Date) => Math.round((end.getTime() - startOfDay(date).getTime()) / MS_PER_DAY)
        const first = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (days - 1))
        const monthly = days > 92
        const span = days > 14 ? 7 : 1
        const columns = monthly
          ? (end.getFullYear() - first.getFullYear()) * 12 + end.getMonth() - first.getMonth() + 1
          : Math.floor(days / span)
        const buckets = Array.from({ length: columns }, (_, index) => ({
          label: monthly
            ? new Date(first.getFullYear(), first.getMonth() + index, 1).toLocaleDateString('en-US', { month: 'short' })
            : shortDate(new Date(end.getFullYear(), end.getMonth(), end.getDate() - (columns - index) * span + 1)),
          totals: SERIES.map(() => 0),
        }))
        const seriesTotals = SERIES.map(() => 0)
        sliceRecordsByWindow(commerce.orders, orderDate, dateWindow).current.forEach((order) => {
          const date = orderDate(order)
          const amount = parseFloat(order.total)
          const series = seriesOf(order)
          seriesTotals[series]! += amount
          const column = monthly
            ? (date.getFullYear() - first.getFullYear()) * 12 + date.getMonth() - first.getMonth()
            : columns - 1 - Math.floor(daysBack(date) / span)
          const bucket = buckets[column]
          if (bucket) bucket.totals[series]! += amount
        })
        const grandTotal = seriesTotals.reduce((sum, value) => sum + value, 0)
        return {
          kind: 'stacked_bar',
          buckets: buckets.map((bucket) => ({
            label: bucket.label,
            segments: SERIES.map((series, index) => ({
              key: series.key,
              value: bucket.totals[index] ?? 0,
              formattedValue: formatNumber(bucket.totals[index] ?? 0, 'currency'),
            })),
          })),
          legend: SERIES.map((series, index) => ({
            key: series.key,
            label: series.label,
            total: formatNumber(seriesTotals[index] ?? 0, 'currency'),
            pct: grandTotal ? Math.round(((seriesTotals[index] ?? 0) / grandTotal) * 100) : 0,
          })),
        }
      }
      case 'analytics_sessions_by_device': {
        // The storefront's visits in the period by device, each against the period before
        // (src/business/traffic.ts). It was 1,340 sessions a day with typed-in changes.
        const now = visitsBy('device', windowFrom, windowTo)
        const before = visitsBy('device', windowTo, windowTo + days)
        const total = now.reduce((sum, part) => sum + part.visits, 0)
        return {
          kind: 'donut',
          variant: 'ring',
          segments: now.map((part, index) => {
            const was = before[index]?.visits ?? 0
            const delta = was ? ((part.visits - was) / was) * 100 : 0
            return {
              label: part.label,
              value: part.visits,
              formattedValue: formatCompactCount(part.visits),
              delta: `${delta >= 0 ? '↗' : '↘'} ${Math.abs(delta).toFixed(1)}%`,
              deltaPositive: delta >= 0,
            }
          }),
          centerValue: formatCompactCount(total),
          centerCaption: 'sessions',
        }
      }
      case 'analytics_sessions_by_country': {
        // Visits a week by market for the six weeks ending with the period (it was four sine waves).
        const WEEKS = 6
        const weeks = Array.from({ length: WEEKS }, (_, index) => {
          const from = windowFrom + (WEEKS - 1 - index) * 7
          return { from, parts: visitsBy('country', from, from + 7) }
        })
        return {
          kind: 'series',
          unit: 'count',
          labels: weeks.map((week) => shortDate(new Date(dateWindow.currentEnd.getTime() - (week.from - windowFrom) * MS_PER_DAY))),
          series: (weeks[0]?.parts ?? []).map((market, index) => ({
            name: market.label,
            data: weeks.map((week) => week.parts[index]?.visits ?? 0),
          })),
        }
      }
      case 'design_palette': {
        const groups = [
          { title: 'Trend lines', caption: 'Store performance — current / previous', shades: [TREND_CURRENT, TREND_PREVIOUS] },
          { title: 'Stacked bars', caption: 'Revenue by sales channel', shades: [...STACK_BLUES] },
          { title: 'Ring & donut ramp', caption: 'Revenue attribution', shades: [...DOTTED_BLUES] },
          { title: 'Pie ramp', caption: 'Orders by sales channel', shades: [...DOTTED_PIE_BLUES] },
          { title: 'Funnel gradient', caption: 'Campaign to purchase', shades: FUNNEL_GRADIENT_STOPS.map((stop) => stop.color) },
        ]
        const total = groups.reduce((sum, group) => sum + group.shades.length, 0)
        return {
          kind: 'palette',
          groups,
          footnote: `${total} shades across ${groups.length} chart families`,
        }
      }
      case 'overview_attention': {
        // What is waiting on someone, counted from the account's own records. (It was four typed-in
        // alerts: failed payments, low stock on products the shop does not sell, a campaign that does
        // not exist, and an unverified sending domain on an account whose domain is verified.)
        const now = Date.now()
        const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString()
        const items: DashboardAttentionItem[] = []
        const onHold = commerce.orders.filter((order) => order.status === 'On Hold')
        if (onHold.length) {
          items.push({
            id: 'att-on-hold', severity: 'critical', icon: 'credit-card', dataSource: 'commerce', routeName: 'SalesOrders', actionLabel: 'Review',
            title: `${formatNumber(onHold.length, 'count')} orders are on hold`,
            context: 'Approve or cancel them before the customers ask where their order is.',
            occurredAt: hoursAgo(2),
          })
        }
        const lowStock = commerce.products.filter((product) => product.inventory > 0 && product.inventory < 20)
        if (lowStock.length) {
          items.push({
            id: 'att-stock', severity: 'warning', icon: 'package', dataSource: 'commerce', routeName: 'Products', actionLabel: 'View products',
            title: `Low stock: ${lowStock.length} product${lowStock.length === 1 ? '' : 's'}`,
            context: `${lowStock.slice(0, 2).map((product) => product.name).join(' and ')} ${lowStock.length > 2 ? `and ${lowStock.length - 2} more are` : lowStock.length === 1 ? 'is' : 'are'} below 20 in stock.`,
            occurredAt: hoursAgo(5),
          })
        }
        const returns = commerce.orders.filter((order) => order.fulfillmentStatus === 'Return Requested')
        if (returns.length) {
          items.push({
            id: 'att-returns', severity: 'warning', icon: 'undo-2', dataSource: 'commerce', routeName: 'SalesOrders', actionLabel: 'Review',
            title: `${formatNumber(returns.length, 'count')} return requests are open`,
            context: 'Each one needs a label sent or a refund issued.',
            occurredAt: hoursAgo(26),
          })
        }
        const scheduled = campaigns.campaigns
          .filter((campaign) => campaign.status === 'Scheduled' && campaign.sentDate)
          .sort((a, b) => (a.sentDate ?? '').localeCompare(b.sentDate ?? ''))[0]
        if (scheduled) {
          items.push({
            id: 'att-scheduled', severity: 'info', icon: 'mail', dataSource: 'marketing', routeName: 'EmailCampaigns', actionLabel: 'Open',
            title: `‘${scheduled.name}’ is the next campaign to send`,
            context: `Scheduled for ${sendLabel(scheduled.sentDate)} to ${scheduled.listName}.`,
            occurredAt: hoursAgo(72),
          })
        }
        return { kind: 'attention', items }
      }
      case 'davinci_insights': {
        // Three things the last 30 days of the account's own data say. (They were typed in: a 31.2%
        // open rate on an account averaging over 50%, and a segment that had "grown by" its own size.)
        const from = new Date(startOfDay(new Date()).getTime() - 29 * MS_PER_DAY)
        const recent = commerce.orders.filter((order) => orderDate(order) >= from)
        const items: DashboardInsightItem[] = []
        const products = productSales(recent)
        const lines = products.reduce((sum, row) => sum + row.value, 0)
        const top = products.find((row) => row.name !== OTHER_PRODUCTS)
        if (top && lines) {
          items.push({
            id: 'ins-top-seller',
            observation: `${top.name} is your best seller: ${Math.round((top.value / lines) * 100)}% of product revenue in the last 30 days`,
            stat: `${formatNumber(top.value, 'currency')} of ${formatNumber(lines, 'currency')}`,
            actionLabel: 'View products',
            routeName: 'Products',
          })
        }
        const sales = analytics.salesBySource({ preset: 'Last 30 days' })
        const email = sales.channels.find((row) => row.channel === 'Email')
        if (email) {
          const leads = sales.channels[0]?.channel === 'Email'
          items.push({
            id: 'ins-email',
            observation: `Email brought ${email.share.toFixed(1)}% of revenue in the last 30 days${leads ? ', more than any other channel' : ''}`,
            stat: `${formatNumber(email.revenue, 'currency')} from ${formatNumber(email.orders, 'count')} orders`,
            actionLabel: 'View sales summary',
            routeName: 'SalesSummary',
          })
        }
        const returning = recent.filter((order) => analytics.returningOrderIds.has(order.id)).length
        if (recent.length) {
          items.push({
            id: 'ins-returning',
            observation: `${Math.round((returning / recent.length) * 100)}% of orders in the last 30 days came from customers who had bought before`,
            stat: `${formatNumber(returning, 'count')} of ${formatNumber(recent.length, 'count')} orders`,
            actionLabel: 'View orders',
            routeName: 'SalesOrders',
          })
        }
        return { kind: 'insights', items }
      }
      default:
        return buildKpiData(0, 0, 'count', 'No data available for this widget')
    }
  })

  return {
    data,
    loading: computed(() => false),
  }
}
