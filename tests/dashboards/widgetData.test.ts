// The dashboard's widgets as the app runs them: useWidgetData over the demo business's own records.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const window = Object.assign(new EventTarget(), { navigator: { maxTouchPoints: 0, userAgent: '' } })
setMaxListeners(0, window)
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, String(value)) },
    removeItem: (key: string) => { memory.delete(key) },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() { return memory.size },
    clear: () => memory.clear(),
  },
  window,
})

const { createPinia, setActivePinia } = await import('pinia')
const { useWidgetData, getDateWindow } = await import('@/composables/useWidgetData')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useCampaignsStore } = await import('@/stores/useCampaigns')
const { useRetailStore } = await import('@/stores/useRetail')
const { useProfitStore } = await import('@/stores/useProfit')
const { useAnalyticsStore } = await import('@/stores/useAnalytics')
const { averageRate, openRate } = await import('@/marketing/campaignRates')
const { localDateKey } = await import('@/utils/localDate')
type Filters = import('@/stores/dashboards/types').DashboardFilterState
type Data = import('@/stores/dashboards/types').DashboardWidgetData
type Metric = import('@/stores/dashboards/types').DashboardMetricId

setActivePinia(createPinia())
const commerce = useCommerceStore()

const filters = (change: Partial<Filters> = {}): Filters => ({ rangePreset: 'last_30_days', grain: 'daily', comparison: 'previous_period', ...change })
function read<K extends Data['kind']>(kind: K, metricId: Metric, change: Partial<Filters> = {}, type = 'kpi'): Extract<Data, { kind: K }> {
  const widget = { id: 'w', type, title: '', dataSource: 'commerce', metricId, layout: { x: 0, y: 0, w: 3, h: 4 }, drilldown: { routeName: '', label: '' } }
  const { data } = useWidgetData(widget as never, filters(change))
  assert.equal(data.value.kind, kind, metricId)
  return data.value as Extract<Data, { kind: K }>
}
const takenBetween = (from: Date, to: Date) => commerce.orders
  .filter((order) => order.date >= localDateKey(from) && order.date <= localDateKey(to))
  .reduce((sum, order) => sum + parseFloat(order.total), 0)
const near = (actual: number | undefined, expected: number, message?: string) => assert.ok(Math.abs((actual ?? NaN) - expected) < 0.01, `${message ?? ''} ${actual} against ${expected}`)

test('Previous year compares with last year\'s dates, or with nothing', () => {
  const today = read('kpi', 'commerce_revenue', { rangePreset: 'today', comparison: 'previous_year' })
  const lastYear = getDateWindow(filters({ rangePreset: 'today', comparison: 'previous_year' }))
  near(today.previousValue, takenBetween(lastYear.previousStart, lastYear.previousEnd))
  assert.notEqual(today.previousValue, read('kpi', 'commerce_revenue', { rangePreset: 'today' }).previousValue)
  assert.equal(read('kpi', 'commerce_revenue', { comparison: 'previous_year' }).delta, null)
})

test('the profit cards take last year\'s figure too', () => {
  const now = read('kpi', 'commerce_profit_orders', { rangePreset: 'today', comparison: 'previous_year' })
  assert.ok(now.previousValue! > 0 && now.delta !== null)
  assert.notEqual(now.delta, read('kpi', 'commerce_profit_orders', { rangePreset: 'today' }).delta)
})

test('with No comparison, no card shows a change', () => {
  const kpis: Metric[] = [
    'commerce_revenue', 'commerce_orders', 'commerce_aov', 'commerce_conversion_rate', 'marketing_open_rate', 'marketing_click_rate',
    'marketing_sends', 'marketing_deliverability_score', 'analytics_total_revenue', 'analytics_active_subscribers', 'contacts_total', 'contacts_subscribed',
    'service_open_tickets', 'service_resolution_rate', 'service_new_tickets', 'service_pending_tickets', 'service_unresolved_tickets', 'service_support_health',
    'retail_revenue', 'retail_sale_count', 'retail_customer_count', 'retail_gross_profit', 'retail_discounted', 'retail_discounted_pct', 'retail_avg_sale_value',
    'retail_avg_items_per_sale', 'retail_sales_today', 'retail_avg_basket', 'retail_returns_today', 'merch_total_revenue', 'merch_cloud_revenue', 'merch_cloud_share',
    'merch_aov', 'commerce_profit_net_revenue', 'commerce_profit_gross_margin', 'commerce_profit_contribution', 'commerce_profit_orders', 'commerce_profit_returning',
  ]
  for (const metric of kpis) assert.equal(read('kpi', metric, { comparison: 'none' }).delta, null, metric)
  assert.ok(read('donut', 'analytics_sessions_by_device', { comparison: 'none' }).segments.every((segment) => !segment.delta))
  assert.equal(read('series', 'commerce_revenue_over_time', { comparison: 'none' }, 'timeseries').series.length, 1)
})

test('a rate\'s change is in points and its earlier figure is the real one', () => {
  const { currentStart, previousStart, previousEnd } = getDateWindow(filters({ rangePreset: 'last_90_days' }))
  const rates = (from: Date, to: Date) => averageRate(useCampaignsStore().campaigns
    .filter((c) => c.status === 'Sent' && c.sentDate! >= localDateKey(from) && c.sentDate! <= localDateKey(to)).map((c) => c.metrics), openRate)
  const card = read('kpi', 'marketing_open_rate', { rangePreset: 'last_90_days' })
  const now = rates(currentStart, new Date())
  const before = rates(previousStart, previousEnd)
  near(card.value, now)
  near(card.previousValue, before)
  assert.ok(Math.abs(card.delta! - (now - before)) < 0.05)
})

test('campaign figures follow the dates', () => {
  for (const rangePreset of ['last_7_days', 'last_30_days', 'last_90_days'] as const) {
    const { currentStart, currentEnd } = getDateWindow(filters({ rangePreset }))
    const sent = useCampaignsStore().campaigns
      .filter((c) => c.sentDate && c.sentDate >= localDateKey(currentStart) && c.sentDate <= localDateKey(currentEnd))
      .reduce((sum, c) => sum + c.metrics.sent, 0)
    assert.equal(read('kpi', 'marketing_sends', { rangePreset }).value, sent, rangePreset)
  }
  // Nothing went out in an empty week: no rate, rather than 0%.
  const idle = read('kpi', 'marketing_open_rate', { rangePreset: 'custom', startDate: '2020-01-01', endDate: '2020-01-02' })
  assert.deepEqual([idle.formattedValue, idle.delta, idle.deltaLabel], ['—', null, 'No campaigns sent'])
})

test('sessions by device has no change where the data has no earlier period', () => {
  const month = read('donut', 'analytics_sessions_by_device')
  assert.ok(month.segments.every((segment) => segment.delta) && month.comparedWith === 'previous 30 days')
  const year = read('donut', 'analytics_sessions_by_device', { comparison: 'previous_year' })
  assert.ok(year.segments.every((segment) => !segment.delta) && !year.comparedWith)
})

test('Group by adds the days up into weeks and months', () => {
  const chart = (grain: Filters['grain']) => read('series', 'commerce_revenue_over_time', { grain }, 'timeseries')
  const daily = chart('daily')
  const weekly = chart('weekly')
  assert.deepEqual([daily.labels.length, weekly.labels.length, weekly.grain], [30, 4, 'weekly'])
  const last = daily.series[0]!.data.slice(-7).reduce((sum, value) => sum + value, 0)
  near(weekly.series[0]!.data.at(-1), last)
  assert.equal(weekly.series[1]!.data.length, 4)
  // The audience is a running total: a month ends where its last day did.
  const audience = read('series', 'contacts_growth', { grain: 'monthly', rangePreset: 'last_90_days' }, 'timeseries')
  near(audience.series[0]!.data.at(-1), read('series', 'contacts_growth', {}, 'timeseries').series[0]!.data.at(-1)!)
  near(audience.series[0]!.data.at(-1), read('kpi', 'contacts_total').value)
})

test('the month so far is one comparison across neighbouring cards', () => {
  const gross = read('kpi', 'commerce_revenue', { rangePreset: 'month_to_date' })
  const { previousStart, previousEnd } = getDateWindow(filters({ rangePreset: 'month_to_date' }))
  near(gross.previousValue, takenBetween(previousStart, previousEnd))
})

test('service cards invent no earlier count', () => {
  for (const metric of ['service_open_tickets', 'service_pending_tickets', 'service_unresolved_tickets', 'service_support_health', 'service_resolution_rate'] as const) {
    const card = read('kpi', metric)
    assert.deepEqual([card.delta, card.previousValue], [null, undefined], metric)
  }
})

test('the register\'s cards for today are compared with yesterday', () => {
  assert.equal(read('kpi', 'retail_sales_today').comparisonLabel, 'vs yesterday')
})

test('contacts by domain adds up to its centre', () => {
  const ring = read('donut', 'contacts_by_domain', {}, 'donut')
  const total = ring.segments.reduce((sum, segment) => sum + segment.value, 0)
  assert.equal(total.toLocaleString('en-US'), ring.centerValue)
  assert.equal(ring.segments.at(-1)!.label, 'Other')
})

test('analytics\' total revenue is the period\'s, and Sales Summary\'s for the same dates', () => {
  const card = read('kpi', 'analytics_total_revenue')
  assert.equal(Math.round(card.value), useAnalyticsStore().salesBySource({ preset: 'Last 30 days' }).revenue)
  assert.notEqual(card.value, read('kpi', 'analytics_total_revenue', { rangePreset: 'last_7_days' }).value)
})

test('a line has a name for every point', () => {
  for (const metric of ['commerce_revenue', 'commerce_aov', 'commerce_profit_net_revenue', 'marketing_open_rate'] as const) {
    for (const rangePreset of ['today', 'last_7_days', 'last_90_days', 'black_friday_cyber_monday', 'month_to_date'] as const) {
      const { sparkline, sparklineLabels } = read('kpi', metric, { rangePreset })
      assert.equal(sparkline?.length, sparklineLabels?.length, `${metric} ${rangePreset}`)
    }
  }
  assert.equal(read('kpi', 'commerce_revenue', { rangePreset: 'black_friday_cyber_monday' }).sparklineLabels!.length, 4)
})

test('Retail gross profit is the Profit report\'s figure for in-store sales, and follows its refund rule', () => {
  const card = () => read('kpi', 'retail_gross_profit').value!
  const profit = useProfitStore()
  const report = () => { const { revenue, cogs } = profit.groupsFor(0, 'channel').find((group) => group.label === 'POS')!.statement.detail; return revenue.net - cogs.known - cogs.estimated }
  near(card(), report())
  const paid = () => commerce.posOrders.find((order) => order.status === 'Completed' && order.paymentStatus === 'Paid' && order.lineItems.length === 1 && order.date >= localDateKey(new Date(Date.now() - 20 * 86_400_000)))!
  for (const restockAt of ['loc-bondi', undefined]) {
    const sale = paid()
    commerce.refundPosOrder(sale.id, { units: sale.lineItems.map((line) => line.qty), restockAt })
    near(card(), report(), restockAt ? 'back on the shelf' : 'not fit to sell')
  }
  // One store in view: its own row on the report, also for a sale with no cost price, estimated from every store's.
  commerce.addPosOrder({ locationId: 'loc-bondi', registerId: 'reg-bondi-1', staffId: 'assoc-1', total: 200, tender: 'card', itemCount: 1, lines: [{ sku: 'CUSTOM', name: 'Custom sale', qty: 1, price: 200 }] })
  const retail = useRetailStore()
  retail.setActiveLocation('loc-bondi')
  const bondi = profit.groupsFor(0, 'location').find((group) => group.label === 'Bondi Junction')!.statement.detail
  near(card(), bondi.revenue.net - bondi.cogs.known - bondi.cogs.estimated, 'Bondi Junction')
  retail.setActiveLocation('all')
})

test('a part refund at the till comes off every card that shows the store\'s sales', () => {
  const byStore = () => {
    const data = read('series', 'retail_sales_by_location', { rangePreset: 'today' })
    return data.series[0]!.data[data.labels.indexOf('Bondi Junction')] as number
  }
  const basket = () => read('kpi', 'retail_avg_sale_value', { rangePreset: 'today' }).value!
  const sales = () => read('kpi', 'retail_sale_count', { rangePreset: 'today' }).value!
  const revenue = () => read('kpi', 'retail_revenue', { rangePreset: 'today' }).value!
  const sale = commerce.addPosOrder({ locationId: 'loc-bondi', registerId: 'reg-bondi-1', staffId: 'assoc-1', total: 438, tender: 'card', itemCount: 2 })
  const profit = () => read('kpi', 'retail_gross_profit', { rangePreset: 'today' }).value!
  const [store, average, all, made] = [byStore(), basket(), revenue(), profit()]
  commerce.refundPosOrder(sale.id, { amount: 219 })
  near(byStore(), store - 219)
  near(basket(), average - 219 / sales())
  near(revenue(), all - 219)
  near(profit(), made - 219)
  near(revenue(), basket() * sales())
  // The rest of it: the sale is no longer one.
  commerce.refundPosOrder(sale.id)
  near(revenue(), all - 438)
  near(revenue(), basket() * sales())
})
