// Widgets made in the builder, as the app runs them: the same figures as the ready-made cards, and kept
// with the dashboard.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
const window = Object.assign(new EventTarget(), { navigator: { maxTouchPoints: 0, userAgent: '' }, localStorage })
setMaxListeners(0, window)
Object.assign(globalThis, { localStorage, window })

const { createPinia, setActivePinia } = await import('pinia')
const { useWidgetData } = await import('@/composables/useWidgetData')
const { useWidgetFactsStore } = await import('@/stores/useWidgetFacts')
const { useDashboardsStore } = await import('@/stores/useDashboards')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useProfitStore } = await import('@/stores/useProfit')
const { useRefundsStore } = await import('@/stores/useRefunds')
const { allMetrics, getMetricDescriptor, getWidgetDescriptor } = await import('@/stores/dashboards/metricCatalog')
const { BUILDER_SOURCES, CHARTS, SOURCE_IDS, newQuery, settle, TIME } = await import('@/widgetBuilder/query')
const { figureText } = await import('@/widgetBuilder/run')
const { MAPPED_METRICS, queryFromDraft } = await import('@/widgetBuilder/fromMetric')
const { WIDGET_LIBRARY } = await import('@/stores/dashboards/widgetLibrary')
const { rowsOfWidget } = await import('@/stores/dashboards/widgetCsv')
const { datesFromQuery, reportQueryOf } = await import('@/utils/reportDates')
const { hasSketch, sketchOfWidget } = await import('@/stores/dashboards/widgetSketch')
type Filters = import('@/stores/dashboards/types').DashboardFilterState
type Widget = import('@/stores/dashboards/types').DashboardWidget
type Query = import('@/widgetBuilder/query').WidgetQuery

setActivePinia(createPinia())
const facts = useWidgetFactsStore()
const filters = (change: Partial<Filters> = {}): Filters => ({ rangePreset: 'last_30_days', grain: 'daily', comparison: 'previous_period', ...change })
const ask = (change: Partial<Query> & Pick<Query, 'source'>, dates = filters()) => facts.dataFor(settle({ ...newQuery(change.source), ...change }), dates)
// The cards round: a rate to a decimal, a profit figure to whole dollars.
const near = (actual: number | undefined | null, expected: number | undefined | null, message: string, slack = 0.06) => assert.ok(Math.abs((actual ?? 0) - (expected ?? 0)) <= slack, `${message}: ${actual} against ${expected}`)
const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0)

test('opened in the builder, a ready-made widget keeps its figures', () => {
  for (const metricId of MAPPED_METRICS) {
    const metric = getMetricDescriptor(metricId)!
    // A single day is always one of them: on the first of a month "this month so far" is one too.
    for (const dates of [filters(), filters({ rangePreset: 'last_90_days', grain: 'weekly' }), filters({ rangePreset: 'month_to_date' }), filters({ rangePreset: 'yesterday' }), filters({ comparison: 'none' })]) {
      const ready = useWidgetData({ metricId, type: metric.defaultWidgetType } as Widget, dates).data.value
      const query = queryFromDraft({ metricId, type: metric.defaultWidgetType })!
      const built = facts.dataFor(query, dates)
      const name = `${metricId} ${dates.rangePreset} ${dates.comparison}`
      if (ready.kind === 'kpi') {
        assert.ok(built.kind === 'kpi', name)
        near(built.value, ready.value, name, ready.unit === 'currency' ? 0.51 : 0.06)
        if (ready.formattedValue === '—') continue
        // The profit cards give the change alone, in whole dollars.
        if (ready.previousValue === undefined) near(Math.round(built.delta ?? 0), Math.round(ready.delta ?? 0), `${name} change`)
        else near(built.previousValue, ready.previousValue, `${name} before`)
      } else if (ready.kind === 'donut') {
        assert.ok(built.kind === 'donut', name)
// How many are named before the rest are one can differ; the whole cannot.
        const parts = (data: typeof ready) => data.segments.map((segment) => Math.round(segment.value)).filter(Boolean).sort((a, b) => b - a)
        if (built.segments.length === ready.segments.length) assert.deepEqual(parts(built), parts(ready), name)
        near(total(built.segments.map((segment) => segment.value)), total(ready.segments.map((segment) => segment.value)), name)
      } else if (ready.kind === 'series' && built.kind === 'series') {
        const own = (data: typeof ready) => data.series.filter((series) => !series.isComparison)
        if (query.by === TIME) {
          assert.deepEqual(built.labels, ready.labels, name)
          near(total(own(built).flatMap((series) => series.data)), total(own(ready).flatMap((series) => series.data)), name)
          own(ready)[0]!.data.forEach((_, at) => near(total(own(built).map((series) => series.data[at]!)), total(own(ready).map((series) => series.data[at]!)), `${name} point ${at}`))
        } else near(total(built.series[0]!.data), total(ready.series[0]!.data), name)
      }
    }
  }
})

test('gross profit by category is the "Where your profit comes from" card\'s', () => {
  const view = useProfitStore().viewFor(0, 30)
  const table = facts.tableFor(settle({ ...newQuery('products'), measures: ['revenue'], by: null }), filters())
  assert.equal(table.rows.length, 1)
  const built = ask({ source: 'products', measures: ['profit'], by: 'category', chart: 'bar' })
  assert.ok(built.kind === 'series')
  const named = view.categories.filter((row) => built.labels.includes(row.label))
  assert.ok(named.length >= 6, 'the categories have the card\'s names')
  for (const row of named) near(Math.round(built.series[0]!.data[built.labels.indexOf(row.label)]!), Math.round(row.grossProfit), row.label)
})

test('refunds by reason come to the Refunds report\'s total', () => {
  const report = useRefundsStore().report({ preset: 'Last 30 days' }, null)
  const built = ask({ source: 'refunds', measures: ['amount'], by: 'reason', chart: 'donut' })
  assert.ok(built.kind === 'donut')
  near(total(built.segments.map((segment) => segment.value)), report.totals.amount, 'refunded')
  const reasons = facts.valuesOf(newQuery('refunds'), 'reason', filters())
  assert.equal(reasons.length, 7)
  assert.equal(String(total(reasons.map(({ count }) => count))), facts.amountOf('refunds', newQuery('refunds'), filters()), 'each refund of the period is counted once')
})

test('every ready-made widget can be drawn on its card, and is named for what it shows', () => {
  for (const { id, title, type, metricId, query } of WIDGET_LIBRARY) {
    const data = useWidgetData({ metricId, type, query } as Widget, filters()).data.value
    assert.ok(hasSketch(sketchOfWidget(type, data)), `${id}: ${data.kind}`)
    if (metricId === 'commerce_recent_orders') assert.equal(title, 'Recent orders')
  }
})

test('every ready-made widget can be added, and any removed one added again', () => {
  const accountId = useAccountsStore().activeId
  const store = useDashboardsStore()
  const dashboard = store.createDashboard(accountId, 'Every widget')!
  for (const entry of WIDGET_LIBRARY) {
    const { metricId, type, title, dataSource, drilldown, chartVariant, query } = entry
    assert.equal(store.addWidgetBlocker(accountId, { dashboardId: dashboard.id, metricId, type, title, dataSource, drilldown, chartVariant, query }), null, entry.id)
  }
  assert.equal(new Set(WIDGET_LIBRARY.map((entry) => entry.id)).size, WIDGET_LIBRARY.length)
  const offered = new Set(WIDGET_LIBRARY.map((entry) => entry.metricId))
  for (const { id } of allMetrics()) assert.ok(offered.has(id), `${id} is not in Add widget`)
  store.deleteDashboard(accountId, dashboard.id)
})

test('a widget\'s file holds what its card shows', () => {
  for (const { id, title, type, metricId, query } of WIDGET_LIBRARY) {
    const data = useWidgetData({ metricId, type, query } as Widget, filters()).data.value
    const file = rowsOfWidget(title, data)
    if (data.kind === 'palette') { assert.equal(file, null); continue }
    assert.ok(file && file.rows.length, id)
    for (const row of file.rows) assert.equal(row.length, file.columns.length, `${id}: a cell without a column`)
  }
})

test('a report opens on the days of the card', () => {
  assert.deepEqual(reportQueryOf('SalesSummary', filters()), { range: 'Last 30 days' })
  const yesterday = reportQueryOf('CampaignReports', filters({ rangePreset: 'yesterday' }))!
  assert.equal(yesterday.range, 'Custom')
  assert.equal(yesterday.from, yesterday.to)
  assert.deepEqual(datesFromQuery(yesterday as never, { preset: 'This year' }), { preset: 'Custom', from: yesterday.from, to: yesterday.to })
  assert.equal(reportQueryOf('SalesOrders', filters()), undefined, 'a list without dates is opened as it is')
  assert.deepEqual(datesFromQuery({}, { preset: 'This year' }), { preset: 'This year' })
  assert.deepEqual(datesFromQuery({ range: 'Last week' }, { preset: 'This year' }), { preset: 'This year' }, 'an address written by hand')
})

test('a list shows the figure its choice gives, filters and dates included', () => {
  const filtered = { filters: [{ field: 'channel', op: 'is' as const, values: ['Online Store'], amount: null }] }
  const asked = [...SOURCE_IDS.map((source) => newQuery(source)), { ...newQuery('orders'), ...filtered }, { ...newQuery('orders'), range: 'yesterday' as const }]
  for (const query of asked) {
    const listed = facts.figuresFor(query, filters())
    for (const { id, unit } of BUILDER_SOURCES[query.source].measures) {
      const chosen = ask({ ...query, measures: [id], by: null })
      assert.ok(chosen.kind === 'kpi')
      assert.equal(listed[id]!.text, figureText(chosen.value, unit), `${query.source} ${id}`)
    }
  }
})

test('each order says which row it would put first, and how many rows there are', () => {
  const query = { ...newQuery('orders'), by: 'channel', chart: 'bar' as const }
  const { first, count } = facts.orderedFor(query, filters())
  for (const sort of ['high', 'low', 'name'] as const) assert.equal(facts.tableFor({ ...query, sort }, filters()).rows[0]!.label, first[sort], sort)
  assert.equal(count, facts.valuesOf(query, 'channel', filters()).filter((entry) => entry.count).length)
})

test('figures that no ready-made widget shows', () => {
  const rows = (change: Partial<Query> & Pick<Query, 'source'>) => {
    const data = ask(change)
    return data.kind === 'series' ? data.labels : []
  }
  assert.ok(rows({ source: 'products', measures: ['revenue'], by: 'brand', chart: 'bar' }).includes('Boltline'))
  assert.ok(rows({ source: 'orders', measures: ['net'], by: 'state', chart: 'bar' }).includes('CA'))
  assert.ok(rows({ source: 'orders', measures: ['orders'], by: 'status', chart: 'bar' }).includes('Completed'))
  for (const change of [{ source: 'orders', measures: ['itemsPerOrder'] }, { source: 'orders', measures: ['ordersPerCustomer'] }, { source: 'contacts', measures: ['lifetimeValue'] }] as const) {
    const figure = ask({ ...change, measures: [...change.measures], by: null })
    assert.ok(figure.kind === 'kpi' && figure.value > 0.9, change.measures[0])
  }
})

test('a widget keeps its own dates when the dashboard\'s change', () => {
  const own = (rangePreset: Filters['rangePreset']) => ask({ source: 'orders', by: null, range: 'last_7_days' }, filters({ rangePreset }))
  assert.deepEqual(own('last_90_days'), own('last_7_days'))
  assert.notDeepEqual(own('last_90_days'), ask({ source: 'orders', by: null }, filters({ rangePreset: 'last_90_days' })))
})

test('a built widget is added, edited, duplicated and read back after a reload', async () => {
  const accountId = useAccountsStore().activeId
  const store = useDashboardsStore()
  store.ensureAccountDashboards(accountId)
  const dashboard = store.getDashboardsForAccount(accountId).find((entry) => entry.name === 'Commerce Overview')!
  const query = settle({ ...newQuery('products'), measures: ['profit'], by: 'brand', chart: 'list' })
  const draft = { dashboardId: dashboard.id, metricId: 'built' as const, type: CHARTS.list.type, title: 'Profit by brand', query, ...(({ dataSource, drilldown }) => ({ dataSource, drilldown }))(getWidgetDescriptor({ metricId: 'built', query })!) }
  const added = store.addWidget(accountId, draft)!
  assert.ok(added)
  // The widget has a copy: changing what the builder holds does not reach it.
  query.limit = 1
  assert.equal(added.query!.limit, 10)
  store.updateWidget(accountId, { ...draft, widgetId: added.id, title: 'Renamed', type: CHARTS.table.type, query: { ...added.query!, chart: 'table' } })
  const saved = () => store.getDashboardById(accountId, dashboard.id)!.widgets.find((widget) => widget.id === added.id)!
  assert.deepEqual([saved().title, saved().type, saved().query!.chart], ['Renamed', 'table', 'table'])
  const copy = store.duplicateDashboard(accountId, dashboard.id)!
  assert.ok(copy.widgets.some((widget) => widget.query?.by === 'brand'))

  await new Promise((resolve) => setTimeout(resolve, 400))
  setActivePinia(createPinia())
  const again = useDashboardsStore()
  again.ensureAccountDashboards(accountId)
  assert.deepEqual(again.getDashboardById(accountId, dashboard.id)!.widgets.find((widget) => widget.id === added.id)?.query, saved().query)
  // One saved by another build, or changed by hand, is left out and the rest of the dashboard stays.
  const key = [...memory.keys()].find((name) => name.startsWith('mp.dashboard-hub.v') && memory.get(name)!.includes('Renamed'))!
  memory.set(key, memory.get(key)!.replaceAll('"source":"products"', '"source":"payroll"'))
  setActivePinia(createPinia())
  const later = useDashboardsStore()
  later.ensureAccountDashboards(accountId)
  const widgets = later.getDashboardById(accountId, dashboard.id)!.widgets
  assert.ok(widgets.length >= 8 && !widgets.some((widget) => widget.id === added.id))
})
