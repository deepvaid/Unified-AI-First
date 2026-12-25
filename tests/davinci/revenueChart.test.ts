import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chartPoints } from '../../src/davinci/revenueChart.ts'
import { getDateWindow } from '../../src/stores/dashboards/period.ts'

const NOW = new Date(2026, 11, 24, 15)
const points = (startDate: string, endDate: string) => chartPoints(getDateWindow({ rangePreset: 'custom', startDate, endDate, grain: 'daily', comparison: 'previous_period' }, NOW))

test('every day of the period is in one point, whatever its length', () => {
  for (const [from, to, days] of [['2026-12-18', '2026-12-24', 7], ['2026-11-01', '2026-12-24', 54], ['2026-09-26', '2026-12-24', 90], ['2026-01-01', '2026-12-24', 358]] as const) {
    const { groups, labels } = points(from, to)
    assert.equal(groups[0]!.from, 0, from)
    assert.equal(groups.at(-1)!.to, days, from)
    for (let i = 1; i < groups.length; i++) assert.equal(groups[i]!.from, groups[i - 1]!.to, from)
    assert.equal(labels.length, groups.length)
  }
})

test('a week is named by its days, and the chart says that it goes by week', () => {
  const { labels, by } = points('2026-11-01', '2026-12-24')
  assert.equal(by, 'by week')
  assert.equal(labels[0], 'Nov 1–5')
  assert.equal(labels[1], 'Nov 6–12')
  assert.equal(points('2026-12-01', '2026-12-24').by, '')
  assert.equal(points('2026-01-01', '2026-12-24').by, 'by month')
})
