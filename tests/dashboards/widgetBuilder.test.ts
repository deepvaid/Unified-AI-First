// The widget builder's rules (src/widgetBuilder/): which charts suit what was chosen, and figures that
// add up however they are split, filtered and compared.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BUILDER_SOURCES, CHARTS, SOURCE_IDS, TIME, chartsFor, drawnAs, filterPhrase, filterText, finished, isWidgetQuery, newQuery, peekOf, periodPhrase, settle, splitsOf, titleOf, withSource, type Fact, type WidgetQuery } from '../../src/widgetBuilder/query.ts'
import { ALL_OTHERS, NOT_SET, runQuery, tableOf, widgetDataOf } from '../../src/widgetBuilder/run.ts'
import { MAPPED_METRICS, queryFromDraft } from '../../src/widgetBuilder/fromMetric.ts'
import { getDateWindow } from '../../src/stores/dashboards/period.ts'
import type { DashboardFilterState } from '../../src/stores/dashboards/types'

const now = new Date(2027, 0, 20, 9)
const week: DashboardFilterState = { rangePreset: 'last_7_days', grain: 'daily', comparison: 'previous_period' }
const query = (change: Partial<WidgetQuery> = {}): WidgetQuery => settle({ ...newQuery('orders'), ...change })

const order = (day: number, gross: number, more: Partial<Fact> = {}): Fact => ({
  day, gross, net: gross, kept: 1, refunded: 0, items: 1, customer: `c${day}`, channel: 'Online Store', channelType: 'Online store', status: 'Completed', weekday: 'Monday', ...more,
})
const facts: Fact[] = [
  order(0, 100, { customer: 'ann', items: 3 }),
  order(1, 50, { customer: 'ann', channel: 'Amazon', channelType: 'Marketplace' }),
  order(2, 30, { customer: 'bob', channel: 'eBay', channelType: 'Marketplace', weekday: 'Sunday' }),
  order(6, 20, { customer: null, channel: null }),
  // The week before.
  order(7, 40, { customer: 'ann' }),
  order(13, 60, { customer: 'cat', channel: 'Gone by now' }),
  // Neither.
  order(14, 999),
]
const run = (asked: WidgetQuery, filters = week, comparable = true) => runQuery(asked, () => facts, { window: getDateWindow(filters, now), grain: filters.grain, comparable, now })
const data = (asked: WidgetQuery, filters = week) => widgetDataOf(asked, run(asked, filters), getDateWindow(filters, now), 'previous 7 days')
const sum = (values: Array<number | null>) => values.reduce<number>((total, value) => total + (value ?? 0), 0)

test('every source starts as a widget that can be drawn and kept', () => {
  for (const source of SOURCE_IDS) {
    const start = newQuery(source)
    assert.deepEqual(settle(start), start, source)
    assert.ok(isWidgetQuery(JSON.parse(JSON.stringify(start))), source)
    const { measures, fields } = BUILDER_SOURCES[source]
    assert.equal(new Set(measures.map((measure) => measure.id)).size, measures.length)
    assert.equal(new Set(fields.map((field) => field.id)).size, fields.length)
  }
})

test('only charts that suit are offered, and a chart that stops suiting gives way', () => {
  const offered = (change: Partial<WidgetQuery>) => chartsFor(query(change))
  assert.deepEqual(offered({ by: null }), ['kpi'])
  assert.ok(offered({ by: 'channel', measures: ['gross'] }).includes('donut'))
  // Averages and people do not add up to a whole.
  for (const measure of ['aov', 'customers', 'refundRate']) {
    assert.ok(!offered({ by: 'channel', measures: [measure] }).includes('donut'), measure)
    assert.ok(!offered({ by: TIME, breakdown: 'channel', measures: [measure] }).includes('stacked'), measure)
  }
  // A product's name is cut on an axis, so it starts as a list.
  assert.equal(settle({ ...newQuery('products'), by: 'product' }).chart, 'list')
  assert.equal(settle({ ...newQuery('products'), by: 'brand' }).chart, 'bar')
  // Dollars and a count share no axis.
  assert.deepEqual(offered({ by: 'channel', measures: ['gross', 'orders'] }), ['table'])
  assert.equal(settle({ ...query({ by: 'channel', measures: ['gross'], chart: 'donut' }), measures: ['aov'] }).chart, 'bar')
  assert.equal(settle({ ...query({ by: 'channel', chart: 'bar' }), by: null }).chart, 'kpi')
})

test('choices that no longer go together are put right', () => {
  assert.equal(query({ by: 'channel', breakdown: 'channel' }).breakdown, null)
  assert.equal(query({ by: null, breakdown: 'channel' }).breakdown, null)
  assert.deepEqual(query({ by: null, measures: ['gross', 'orders'] }).measures, ['gross'])
  assert.deepEqual(query({ measures: ['gross', 'gross', 'nothing'] }).measures, ['gross'])
  const moved = settle({ ...query({ by: 'weekday', filters: [{ field: 'method', op: 'is', values: ['PayPal'], amount: null }] }), source: 'refunds' })
  assert.deepEqual([moved.measures, moved.by, moved.filters], [['amount'], null, []])
})

test('other data starts with its own figure, and keeps only the filters both have', () => {
  const filters = [{ field: 'channel', op: 'is' as const, values: ['Amazon'], amount: null }, { field: 'status', op: 'is' as const, values: ['Completed'], amount: null }]
  const orders = query({ measures: ['orders'], by: 'channel', filters })
  const products = withSource(orders, 'products')
  assert.deepEqual([products.measures, products.by, products.filters.map((filter) => filter.field)], [['revenue'], 'channel', ['channel']])
  assert.deepEqual(withSource(orders, 'tickets').filters, [], 'an order\'s status is not a ticket\'s')
  assert.equal(withSource(orders, 'orders'), orders)
})

test('a single figure, its change, and the days under it', () => {
  const card = data(query({ by: null, measures: ['gross'] }))
  assert.ok(card.kind === 'kpi')
  assert.deepEqual([card.value, card.previousValue, card.formattedValue, card.deltaLabel], [200, 100, '$200', '+100.0%'])
  assert.deepEqual(card.sparkline, [20, 0, 0, 0, 30, 50, 100])
  const quiet = data(query({ by: null, measures: ['gross'], compare: false }))
  assert.ok(quiet.kind === 'kpi' && quiet.delta === null && quiet.deltaLabel === 'No comparison')
})

test('a split adds up to the whole, and an average is worked out again for each part', () => {
  const split = run(query({ by: 'channel', measures: ['gross', 'aov', 'customers'] }))
  assert.equal(sum(split.rows.map((row) => row.values[0]!)), split.total.values[0])
  assert.deepEqual(split.rows.map((row) => row.label), ['Online Store', 'Amazon', 'eBay', NOT_SET])
  assert.equal(split.total.values[1], 50)
  // Ann bought on two channels and is one customer.
  assert.equal(split.total.values[2], 2)
  assert.equal(sum(split.rows.map((row) => row.values[2]!)), 3)
})

test('what is past the limit becomes one row, with its own average and not one of averages', () => {
  const split = run(query({ by: 'channel', measures: ['aov'], chart: 'table', limit: 1 }))
  assert.deepEqual(split.rows.map((row) => [row.label, row.values[0]]), [['Online Store', 100], [ALL_OTHERS, 100 / 3]])
  assert.equal(split.others, 3)
  assert.equal(run(query({ by: 'channel', limit: 1, rest: false })).rows.length, 1)
  // A donut is always the whole.
  const donut = data(query({ by: 'channel', measures: ['gross'], chart: 'donut', limit: 1, sort: 'low', rest: false }))
  assert.ok(donut.kind === 'donut' && donut.segments[0]!.label === 'Online Store' && sum(donut.segments.map((segment) => segment.value)) === 200)
  // One left over keeps its name.
  assert.deepEqual(run(query({ by: 'channel', measures: ['gross'], limit: 3 })).rows.map((row) => row.label), ['Online Store', 'Amazon', 'eBay', NOT_SET])
  // The smallest first leaves the rest out: they are not small.
  assert.deepEqual(run(query({ by: 'channel', measures: ['gross'], sort: 'low', limit: 2 })).rows.map((row) => row.label), [NOT_SET, 'eBay'])
})

test('the period before is compared part by part, and what is gone stays in All others', () => {
  const list = run(query({ by: 'channel', measures: ['gross'], chart: 'list', limit: 1 }))
  assert.deepEqual(list.rows.map((row) => row.before), [40, 60])
  const without = run(query({ by: 'channel', measures: ['gross'], chart: 'list' }), week, false)
  assert.ok(without.rows.every((row) => row.before === undefined))
  // A chart with a color for each part shows no change.
  assert.equal(run(query({ by: 'channelType', breakdown: 'channel', measures: ['gross'] })).total.before, undefined)
})

test('filters: any of the values, none of them, more than, less than', () => {
  const total = (filters: WidgetQuery['filters']) => run(query({ by: null, measures: ['gross'], filters })).total.values[0]
  const is = (op: 'is' | 'not', ...values: string[]) => ({ field: 'channel', op, values, amount: null })
  assert.equal(total([is('is', 'Amazon', 'eBay')]), 80)
  assert.equal(total([is('not', 'Amazon', 'eBay')]), 120)
  assert.equal(total([is('is', NOT_SET)]), 20)
  assert.equal(total([{ field: 'gross', op: 'over', values: [], amount: 50 }]), 100)
  assert.equal(total([{ field: 'gross', op: 'under', values: [], amount: 50 }]), 50)
  assert.equal(total([is('is', 'Amazon'), { field: 'gross', op: 'over', values: [], amount: 50 }]), 0)
  // One still being filled in changes nothing, and is not kept.
  assert.equal(total([is('is'), { field: 'gross', op: 'over', values: [], amount: null }]), 200)
  assert.equal(finished(query({ filters: [is('is'), is('is', 'Amazon')] })).filters.length, 1)
})

test('over time: every day has a point, weeks add up, and a breakdown adds up to the line', () => {
  const days = run(query({ measures: ['gross'] }))
  assert.equal(days.rows.length, 7)
  assert.deepEqual([days.rows[6]!.values[0], days.rows[6]!.before], [100, 40])
  const parts = run(query({ measures: ['gross'], breakdown: 'channelType' }))
  assert.deepEqual(parts.parts, ['Online store', 'Marketplace'])
  parts.rows.forEach((row) => assert.equal(sum(row.cells!), row.values[0]))
  const weeks = run(query({ measures: ['aov'] }), { ...week, rangePreset: 'custom', startDate: '2027-01-07', endDate: '2027-01-20', grain: 'weekly' })
  assert.deepEqual([weeks.grain, weeks.rows.map((row) => row.values[0])], ['weekly', [50, 50]])
})

test('lines that count the same are drawn the same, and only the period before steps back', () => {
  const alone = data(query({ by: TIME, compare: true }))
  const split = data(query({ by: TIME, breakdown: 'channelType', chart: 'line' }))
  assert.ok(alone.kind === 'series' && split.kind === 'series')
  assert.deepEqual([alone.peers, alone.series.map((series) => !!series.isComparison)], [undefined, [false, true]])
  assert.deepEqual([split.peers, split.series.some((series) => series.isComparison)], [true, false])
})

test('a single day is drawn by the hour, and its hours come to the day', () => {
  const day = { ...week, rangePreset: 'today' as const }
  const hourly = run(query({ measures: ['orders'] }), day)
  assert.deepEqual([hourly.grain, hourly.rows.length, hourly.rows[0]!.label, hourly.rows.at(-1)!.label], ['hourly', 24, '12am', '11pm'])
  assert.equal(sum(hourly.rows.map((row) => row.values[0]!)), 1)
  assert.ok(Math.abs(sum(run(query({ measures: ['gross'] }), day).rows.map((row) => row.values[0]!)) - 100) < 0.2)
  // An average is the day's, at every hour; a breakdown still comes to the day.
  assert.ok(run(query({ measures: ['aov'] }), day).rows.every((row) => row.values[0] === 100))
  const parts = run(query({ measures: ['orders'], breakdown: 'channelType' }), day)
  assert.equal(sum(parts.rows.flatMap((row) => row.cells!)), 1)
  const card = data(query({ by: null, measures: ['gross'] }), day)
  assert.ok(card.kind === 'kpi' && card.sparkline!.length === 24 && card.peakLabel === 'Peak hour' && card.sparklineLabels![9] === '9am')
  assert.ok((data(query({ by: null, measures: ['aov'] }), day) as { sparkline?: number[] }).sparkline === undefined)
  assert.equal(tableOf(query({ measures: ['orders'] }), hourly).columns[0]!.label, 'Hour')
})

test('everyone so far runs on, and does not start again with the period', () => {
  const people: Fact[] = [{ day: 400, status: 'Subscribed' }, { day: 3, status: 'Subscribed' }, { day: 0, status: 'Bounced' }].map((fact) => ({ subscribed: fact.status === 'Subscribed' ? 1 : 0, orders: 0, spent: 0, ...fact }))
  const ask = (change: Partial<WidgetQuery>) => runQuery(settle({ ...newQuery('contacts'), ...change }), () => people, { window: getDateWindow(week, now), grain: 'daily', comparable: true, now })
  const line = ask({ measures: ['total'] })
  assert.deepEqual(line.rows.map((row) => row.values[0]), [1, 1, 1, 2, 2, 2, 3])
  assert.deepEqual([line.total.values[0], line.total.before], [3, 1])
  assert.equal(ask({ measures: ['joined'], by: null }).total.values[0], 2)
  assert.deepEqual(ask({ measures: ['subscribedShare'] }).rows.map((row) => Math.round(row.values[0] ?? 0)), [100, 100, 100, 100, 100, 100, 67])
})

test('no records: a dash, not a zero that means something', () => {
  const none = (change: Partial<WidgetQuery>) => {
    const asked = query(change)
    return widgetDataOf(asked, runQuery(asked, () => [], { window: getDateWindow(week, now), grain: 'daily', comparable: true, now }), getDateWindow(week, now))
  }
  const average = none({ by: null, measures: ['aov'] })
  assert.ok(average.kind === 'kpi' && average.formattedValue === '—' && average.delta === null)
  const split = none({ by: 'channel', chart: 'donut', measures: ['gross'] })
  assert.ok(split.kind === 'donut' && !split.segments.length)
})

test('the table has every figure the chart draws, and a total', () => {
  const asked = query({ by: 'channel', measures: ['gross'], chart: 'donut' })
  const table = tableOf(asked, run(asked))
  assert.deepEqual(table.columns.map((column) => column.label), ['Sales channel', 'Gross order value', 'Period before', 'Change'])
  assert.deepEqual(table.rows.at(-1), { label: 'Total', c0: '$200', before: '$100', change: '+100.0%' })
  // The days of a week stay in their order.
  assert.deepEqual(run(query({ by: 'weekday', measures: ['gross'] })).rows.map((row) => row.label), ['Monday', 'Sunday'])
})

test('every chart offered has data in the shape its widget takes', () => {
  const kinds: Record<string, string> = { kpi: 'kpi', timeseries: 'series', bar: 'series', donut: 'donut', bar_list: 'bar_list', table: 'table' }
  for (const source of SOURCE_IDS) {
    for (const { id } of BUILDER_SOURCES[source].measures) {
      for (const by of [null, TIME, ...splitsOf(source).map((field) => field.id)]) {
        for (const chart of chartsFor({ source, measures: [id], by, breakdown: null })) {
          const asked = settle({ ...newQuery(source), measures: [id], by, chart })
          assert.equal(asked.chart, chart)
          const drawn = widgetDataOf(asked, runQuery(asked, () => [], { window: getDateWindow(week, now), grain: 'daily', comparable: false, now }), getDateWindow(week, now))
          assert.equal(drawn.kind, kinds[CHARTS[chart].type], `${source} ${id} ${by} ${chart}`)
        }
      }
    }
  }
})

test('areas of a whole are stacked, and an average never is', () => {
  const area = (measure: string) => drawnAs(query({ measures: [measure], breakdown: 'channel', chart: 'area' }))
  assert.deepEqual(area('gross'), { type: 'timeseries', chartVariant: 'stacked-area' })
  assert.equal(area('aov').chartVariant, 'line')
})

test('the widget says what it shows', () => {
  assert.equal(titleOf(query({ measures: ['net'], by: 'channel' })), 'Net revenue by sales channel')
  assert.equal(titleOf(query({ measures: ['orders'], breakdown: 'returning' })), 'Orders over time by new or returning customer')
  assert.equal(titleOf(query({ measures: ['orders', 'net'], by: 'state' })), 'Orders and net revenue by state')
  assert.equal(titleOf(settle({ ...newQuery('products'), measures: ['units'], by: 'sku' })), 'Units sold by SKU')
  const filters: WidgetQuery['filters'] = [{ field: 'channel', op: 'not', values: ['Amazon', 'eBay'], amount: null }, { field: 'gross', op: 'over', values: [], amount: 1000 }]
  assert.equal(filterText(query({ filters })), 'not Amazon or eBay · Order value over $1,000')
  assert.equal(filterText(query({ filters: [{ field: 'city', op: 'is', values: ['A', 'B', 'C', 'D'], amount: null }] })), 'A, B and 2 more')
  assert.equal(filterText(settle({ ...newQuery('contacts'), filters: [{ field: 'bought', op: 'is', values: ['Yes'], amount: null }] })), 'Has bought: Yes')
})

test('the sentence: a filter and a period in words', () => {
  const filter = (field: string, op: 'is' | 'not' | 'over' | 'under', values: string[] = [], amount: number | null = null) => filterPhrase('orders', { field, op, values, amount })
  assert.equal(filter('state', 'is', ['Ohio', 'Texas']), 'state is Ohio or Texas')
  assert.equal(filter('state', 'not', ['Ohio', 'Texas', 'Utah']), 'state is not Ohio or 2 more')
  assert.equal(filter('gross', 'over', [], 1200), 'order value is over $1,200')
  assert.equal(filter('items', 'under', [], 3), 'items in the order is under 3')
  assert.equal(filter('state', 'is'), 'state is …')
  assert.deepEqual(['Last 30 days', 'Today', 'This month so far', 'Black Friday Cyber Monday', 'Dec 1 – 9'].map((label) => Object.values(periodPhrase(label)).join(' ')),
    ['for the last 30 days', 'for today', 'for this month so far', 'for Black Friday Cyber Monday', 'for Dec 1 – 9'])
})

test('a query the browser kept is checked before it is used', () => {
  const good = query({ by: 'channel' })
  const bad: Array<Record<string, unknown>> = [
    { ...good, source: 'payroll' }, { ...good, measures: [] }, { ...good, measures: ['profit'] }, { ...good, by: 'mood' }, { ...good, by: 'gross' }, { ...good, chart: 'pie3d' },
    { ...good, limit: -1 }, { ...good, color: 99 }, { ...good, range: 'custom' }, { ...good, filters: [{ field: 'channel', op: 'over', values: [], amount: 3 }] },
    { ...good, filters: [{ field: 'gross', op: 'over', values: [], amount: 'many' }] },
  ]
  assert.ok(isWidgetQuery(good))
  bad.forEach((value, place) => assert.ok(!isWidgetQuery(value), `case ${place}`))
  assert.ok(![null, 7, 'orders', undefined].some(isWidgetQuery))
})

test('a ready-made widget opens in the builder drawn as it is', () => {
  for (const metricId of MAPPED_METRICS) assert.ok(isWidgetQuery(queryFromDraft({ metricId, type: 'kpi' })), metricId)
  assert.equal(queryFromDraft({ metricId: 'commerce_revenue_over_time', type: 'timeseries', chartVariant: 'line' })?.chart, 'line')
  assert.equal(queryFromDraft({ metricId: 'commerce_profit_breakeven', type: 'gauge' }), null)
})

test('what a field holds is said in a few words', () => {
  assert.equal(peekOf(['United States']), 'United States')
  assert.equal(peekOf(['New', 'Returning']), 'New, Returning')
  assert.equal(peekOf(['United States', 'Not set']), 'United States +1', 'two long ones do not fit a row')
  assert.equal(peekOf(['Online Store', 'eBay', 'Amazon']), 'Online Store +2')
  assert.equal(peekOf(['Monday', 'Tuesday', 'Sunday'], true), 'Monday to Sunday')
  assert.equal(peekOf([]), '')
})

test('the lists have what they show: an explanation that fits a line, a heading for all or none, and an amount', () => {
  for (const source of SOURCE_IDS) {
    const { amount, measures, fields } = BUILDER_SOURCES[source]
    assert.ok(measures.some((measure) => measure.id === amount), source)
    for (const { id, help } of measures) assert.ok(help && help.length <= 56, `${source} ${id}`)
    for (const list of [measures, fields]) assert.ok([0, list.length].includes(list.filter((entry) => entry.group).length), `${source}: some have a heading and some do not`)
  }
})
