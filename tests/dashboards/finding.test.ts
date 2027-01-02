// What the widget builder says about a widget's figures (src/widgetBuilder/finding.ts): always true, or nothing.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TIME, newQuery, settle, type Fact, type WidgetQuery } from '../../src/widgetBuilder/query.ts'
import { runQuery } from '../../src/widgetBuilder/run.ts'
import { findingOf, needsTable, sideOf, sketchOf } from '../../src/widgetBuilder/finding.ts'
import { getDateWindow } from '../../src/stores/dashboards/period.ts'
import type { DashboardDatePreset } from '../../src/stores/dashboards/types'

const now = new Date(2027, 0, 20, 9)
const order = (day: number, gross: number, more: Partial<Fact> = {}): Fact => ({
  day, gross, net: gross, kept: 1, refunded: 0, items: 1, customer: `c${day}`, channel: 'Online Store', channelType: 'Online store', status: 'Completed', weekday: 'Monday', ...more,
})
const FACTS: Fact[] = [
  order(0, 100), order(1, 60, { channel: 'Amazon', channelType: 'Marketplace' }), order(2, 30, { channel: 'eBay', channelType: 'Marketplace' }), order(3, 10, { channel: null }),
  order(8, 160),
]
const query = (change: Partial<WidgetQuery> = {}): WidgetQuery => settle({ ...newQuery('orders'), measures: ['gross'], ...change })
const run = (asked: WidgetQuery, { facts = FACTS, range = 'last_7_days' as DashboardDatePreset, comparable = false } = {}) =>
  runQuery(asked, () => facts, { window: getDateWindow({ rangePreset: range, grain: 'daily', comparison: 'previous_period' }, now), grain: 'daily', comparable, now })
const says = (change: Partial<WidgetQuery>, options: Parameters<typeof run>[1] = {}) => findingOf(query(change), run(query(change), options), 'previous 7 days')

test('a part of the whole is named with its share, in words where they are truer', () => {
  assert.equal(says({ by: 'channel' }), 'Online Store makes up about half of gross order value')
  assert.equal(says({ by: 'channel', measures: ['orders'] }), null, 'four channels with one order each: none stands out')
  assert.equal(says({ by: 'status' }), 'Completed makes up all of gross order value')
  assert.equal(says({ by: TIME, breakdown: 'channelType', chart: 'line' }), 'Online store makes up 55% of gross order value')
})

test('what has no name is never the finding', () => {
  const facts = [order(0, 90, { channel: null }), order(1, 10, { channel: 'Amazon' })]
  assert.equal(says({ by: 'channel' }, { facts }), 'Amazon makes up 10% of gross order value')
})

test('an average has no share: the highest or the lowest is named, when all of them were looked at', () => {
  const facts = [...Array.from({ length: 12 }, (_, at) => order(at % 6, 20 + at, { channel: `Shop ${String.fromCharCode(76 - at)}` }))]
  assert.equal(says({ by: 'channel', measures: ['aov'] }, { facts }), 'Shop A has the highest average order value, at $31.00')
  assert.equal(says({ by: 'channel', measures: ['aov'], sort: 'low' }, { facts }), 'Shop L has the lowest average order value, at $20.00')
  assert.equal(says({ by: 'channel', measures: ['aov'], sort: 'name', limit: 5 }, { facts }), null, 'the highest may be a row that is not shown')
  assert.equal(says({ by: 'channel', measures: ['aov'], sort: 'name', limit: 15 }, { facts }), 'Shop A has the highest average order value, at $31.00')
})

test('over time: the change where there is one, else the day it peaked', () => {
  assert.equal(says({ by: TIME }, { comparable: true }), 'Gross order value up 25.0% on the previous 7 days')
  assert.equal(says({ by: null }, { comparable: true }), 'Gross order value up 25.0% on the previous 7 days')
  assert.equal(says({ by: TIME }, { comparable: true, facts: [order(0, 50), order(8, 50)] }), 'Gross order value level with the previous 7 days')
  assert.equal(findingOf(query({ by: TIME }), run(query({ by: TIME }), { comparable: true }), 'yesterday'), 'Gross order value up 25.0% on yesterday')
  assert.equal(says({ by: TIME }, { comparable: true, facts: [order(0, 50)] }), null, 'nothing before to measure it by')
  assert.equal(says({ by: TIME }), 'Gross order value peaked on Jan 20, at $100')
  assert.equal(says({ by: TIME }, { range: 'today' }), null, 'a day is spread over its hours by rule')
  assert.equal(says({ by: null }), null)
})

test('nothing matches: no finding, and that is not the same as a figure of 0', () => {
  const asked = query({ by: TIME, filters: [{ field: 'gross', op: 'over', values: [], amount: 9999 }] })
  assert.equal(run(asked).matched, 0)
  assert.equal(findingOf(asked, run(asked)), null)
  const rate = query({ by: 'channel', measures: ['refundRate'] })
  assert.deepEqual([run(rate).total.values[0], run(rate).matched, findingOf(rate, run(rate))], [0, 4, null], 'four orders, none refunded')
})

test('beside the card: a share of the whole, or the period before and the change', () => {
  const split = sideOf(query({ by: 'channel' }), run(query({ by: 'channel' })))!
  assert.deepEqual(split.rows.map((row) => [row.label, row.values[0], row.note]), [['Online Store', '$100', '50%'], ['Amazon', '$60.00', '30%'], ['eBay', '$30.00', '15%'], ['Not set', '$10.00', '5%']])
  assert.deepEqual(split.total, { label: 'Total', values: ['$200'] })
  const time = sideOf(query({ by: TIME }), run(query({ by: TIME }), { comparable: true }))!
  assert.deepEqual([time.rows.length, time.total!.before, time.total!.note], [7, '$160', '+25.0%'])
  const parts = query({ by: TIME, breakdown: 'channelType' })
  assert.deepEqual(sideOf(parts, run(parts))!.rows, [{ label: 'Online store', values: ['$110'], note: '55%' }, { label: 'Marketplace', values: ['$90.00'], note: '45%' }])
  const average = query({ by: 'channel', measures: ['aov'], breakdown: 'channelType' })
  assert.equal(sideOf(average, run(average)), null, 'the parts of an average do not come to a whole')
  assert.deepEqual([parts, average, query()].map(needsTable), [true, true, false])
  const two = query({ by: 'channel', measures: ['gross', 'orders'] })
  assert.deepEqual(sideOf(two, run(two))!.rows[0], { label: 'Online Store', values: ['$100', '1'] })
})

test('the small drawings take a few of the same figures', () => {
  const month = query({ by: TIME, range: 'last_30_days' })
  assert.equal(sketchOf(month, run(month, { range: 'last_30_days' })).length, 12)
  assert.deepEqual(sketchOf(query({ by: 'channel' }), run(query({ by: 'channel' }))), [100, 60, 30, 10])
})
