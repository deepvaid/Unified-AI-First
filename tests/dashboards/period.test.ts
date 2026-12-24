import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canCompare, comparedWith, figureChange, getDateWindow, groupDays, groupValues, isGoodChange, profitLine, rangeText } from '../../src/stores/dashboards/period.ts'
import type { DashboardFilterState } from '../../src/stores/dashboards/types.ts'
import { splitWhole } from '../../src/utils/splitWhole.ts'
import { localDateKey } from '../../src/utils/localDate.ts'

const TODAY = new Date(2026, 11, 22, 15, 30)
const HISTORY = 366

const filters = (change: Partial<DashboardFilterState> = {}): DashboardFilterState =>
  ({ rangePreset: 'last_30_days', grain: 'daily', comparison: 'previous_period', ...change })
const windowOf = (change: Partial<DashboardFilterState> = {}, today = TODAY) => getDateWindow(filters(change), today)
const dates = (change: Partial<DashboardFilterState> = {}, today = TODAY) => {
  const window = windowOf(change, today)
  return [window.currentStart, window.currentEnd, window.previousStart, window.previousEnd].map(localDateKey)
}

test('the previous period is as many days, just before', () => {
  assert.deepEqual(dates(), ['2026-11-23', '2026-12-22', '2026-10-24', '2026-11-22'])
  assert.deepEqual(dates({ rangePreset: 'today' }), ['2026-12-22', '2026-12-22', '2026-12-21', '2026-12-21'])
  assert.deepEqual(dates({ rangePreset: 'custom', startDate: '2026-11-10', endDate: '2026-11-01' }), ['2026-11-01', '2026-11-10', '2026-10-22', '2026-10-31'])
})

test('the previous year is the same dates a year earlier', () => {
  assert.deepEqual(dates({ comparison: 'previous_year' }).slice(2), ['2025-11-23', '2025-12-22'])
  assert.deepEqual(dates({ comparison: 'previous_year', rangePreset: 'month_to_date' }).slice(2), ['2025-12-01', '2025-12-22'])
  // A leap day has no twin: it is read against the 28th.
  assert.deepEqual(dates({ comparison: 'previous_year', rangePreset: 'today' }, new Date(2028, 1, 29)).slice(2), ['2027-02-28', '2027-02-28'])
})

test('the month so far is compared with the same days of last month', () => {
  assert.deepEqual(dates({ rangePreset: 'month_to_date' }), ['2026-12-01', '2026-12-22', '2026-11-01', '2026-11-22'])
  assert.deepEqual(dates({ rangePreset: 'month_to_date' }, new Date(2026, 2, 31)).slice(2), ['2026-02-01', '2026-02-28'])
})

test('nothing is compared past the first day on record, or when no comparison is chosen', () => {
  const can = (change: Partial<DashboardFilterState>) => canCompare(filters(change), windowOf(change), HISTORY, TODAY)
  assert.equal(can({}), true)
  assert.equal(can({ comparison: 'none' }), false)
  assert.equal(can({ rangePreset: 'year_to_date' }), false)
  assert.equal(can({ comparison: 'previous_year' }), false)
  // The history's first day is exactly a year back.
  assert.equal(can({ comparison: 'previous_year', rangePreset: 'today' }), true)
})

test('what a change is measured against, in words', () => {
  const words = (change: Partial<DashboardFilterState> = {}) => comparedWith(filters(change), windowOf(change))
  assert.deepEqual(words(), { short: 'prev 30d', long: 'previous 30 days' })
  assert.equal(words({ rangePreset: 'today' }).short, 'yesterday')
  assert.equal(words({ rangePreset: 'yesterday' }).short, 'the day before')
  assert.equal(words({ rangePreset: 'month_to_date' }).short, 'Nov 1–22')
  assert.equal(words({ comparison: 'previous_year' }).short, 'previous year')
  assert.equal(words({ comparison: 'none' }).short, '')
})

test('a range is named by its dates, with the year', () => {
  assert.equal(rangeText(new Date(2026, 10, 9), new Date(2026, 11, 8)), 'Nov 9 – Dec 8, 2026')
  assert.equal(rangeText(new Date(2026, 11, 8), new Date(2026, 11, 8, 23, 59)), 'Dec 8, 2026')
  assert.equal(rangeText(new Date(2025, 11, 30), new Date(2026, 0, 5)), 'Dec 30, 2025 – Jan 5, 2026')
})

test('a rate moves by points, an amount by percent', () => {
  const rate = figureChange(50.8, 47.6, 'percent')
  assert.equal(rate.delta!.toFixed(1), '3.2')
  assert.equal(rate.label, '+3.2 pp')
  assert.equal(figureChange(1.18, 1.47, 'percent').label, '-0.3 pp')
  assert.equal(figureChange(110, 100, 'currency').label, '+10.0%')
  assert.equal(figureChange(90, 100, 'count').label, '-10.0%')
})

test('a change with nothing behind it is not a number', () => {
  assert.deepEqual(figureChange(12, null, 'count'), { delta: null, label: 'No comparison' })
  assert.deepEqual(figureChange(12, 0, 'count'), { delta: null, label: 'New in range' })
  assert.deepEqual(figureChange(0, 0, 'count'), { delta: 0, label: 'No change' })
  assert.deepEqual(figureChange(47.61, 47.6, 'percent'), { delta: 0, label: 'No change' })
})

test('a fall is good news where lower is better', () => {
  assert.equal(isGoodChange(-7.4), false)
  assert.equal(isGoodChange(-7.4, true), true)
  assert.equal(isGoodChange(7.4, true), false)
})

test('days group into whole weeks ending with the period', () => {
  const weekly = groupDays(windowOf(), 'weekly')
  assert.equal(weekly.grain, 'weekly')
  assert.deepEqual(weekly.labels, ['Nov 25', 'Dec 2', 'Dec 9', 'Dec 16'])
  assert.deepEqual(groupValues(Array.from({ length: 30 }, () => 1), weekly.groups), [7, 7, 7, 7])
  assert.deepEqual(groupValues(Array.from({ length: 30 }, (_, day) => day), weekly.groups, 'last'), [8, 15, 22, 29])
})

test('days group into calendar months, a part month named by its days', () => {
  const monthly = groupDays(windowOf(), 'monthly')
  assert.deepEqual(monthly.labels, ['Nov 23–30', 'Dec 1–22'])
  assert.deepEqual(groupValues(Array.from({ length: 30 }, () => 1), monthly.groups), [8, 22])
  const year = groupDays(windowOf({ rangePreset: 'year_to_date' }), 'monthly')
  assert.equal(year.labels.length, 12)
  assert.deepEqual([year.labels[0], year.labels[10], year.labels[11]], ['Jan', 'Nov', 'Dec 1–22'])
})

test('a period too short for the grouping is drawn finer, and says so', () => {
  assert.equal(groupDays(windowOf({ rangePreset: 'last_7_days' }), 'weekly').grain, 'daily')
  assert.equal(groupDays(windowOf({ rangePreset: 'last_7_days' }, new Date(2026, 11, 20)), 'monthly').grain, 'daily')
  assert.equal(groupDays(windowOf({ rangePreset: 'month_to_date' }), 'monthly').grain, 'weekly')
})

test('a profit card\'s line is the period\'s own days, each named', () => {
  const series = Array.from({ length: 30 }, (_, index) => (index === 0 ? 900 : index))
  const week = profitLine(series, 175, windowOf({ rangePreset: 'last_7_days' }))
  // The best day of the 30 was before the week on screen.
  assert.equal(Math.max(...week.sparkline), 29)
  assert.deepEqual([week.sparklineLabels[0], week.sparklineLabels.at(-1), week.peakLabel], ['Dec 16', 'Dec 22', 'Peak'])
  const sale = profitLine(series, 100, windowOf({ rangePreset: 'black_friday_cyber_monday' }))
  assert.deepEqual(sale.sparklineLabels, ['Nov 27', 'Nov 28', 'Nov 29', 'Nov 30'])
})

test('a single day keeps the 30-day line, says so, and is never above its own peak', () => {
  const line = profitLine(Array.from({ length: 30 }, () => 5521), 5552, windowOf({ rangePreset: 'today' }))
  assert.equal(line.peakLabel, '30-day peak')
  assert.equal(line.sparkline.length, 30)
  assert.equal(Math.max(...line.sparkline), 5552)
})

test('a long period\'s points are weeks, and are named as weeks', () => {
  const line = profitLine(Array.from({ length: 13 }, (_, index) => index), 100, windowOf({ rangePreset: 'last_90_days' }))
  assert.equal(line.sparklineLabels.at(-1), 'Dec 16–22, daily average')
  // 90 days are 12 weeks and 6 days.
  assert.equal(line.sparklineLabels[0], 'Sep 24–29, daily average')
  assert.equal(line.peakLabel, 'Best week avg.')
})

test('a whole number is shared out to the last one', () => {
  for (let total = 0; total <= 40; total++) {
    const parts = splitWhole(total, [0.44, 0.2, 0.16, 0.12, 0.08])
    assert.equal(parts.reduce((sum, part) => sum + part, 0), total)
    assert.ok(parts.every((part) => part >= 0 && Number.isInteger(part)))
  }
})
