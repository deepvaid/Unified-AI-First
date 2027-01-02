// The small drawing of a ready-made widget on its card in Add widget (src/stores/dashboards/widgetSketch.ts).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fewer, hasSketch, sketchOfWidget } from '../../src/stores/dashboards/widgetSketch.ts'

const kpi = { kind: 'kpi', unit: 'currency', value: 100, formattedValue: '$100', delta: -2.1, deltaLabel: '-2.1%', helperText: '' } as const

test('a figure shows its change with an arrow, and its shape when it has one', () => {
  assert.deepEqual(sketchOfWidget('kpi', kpi), { shape: 'figure', value: '$100', change: '↓ 2.1%' })
  assert.deepEqual(sketchOfWidget('kpi', { ...kpi, delta: 9.7, deltaLabel: '+9.7%', sparkline: [1, 2, 3] }), { shape: 'figure', value: '$100', change: '↑ 9.7%', line: [1, 2, 3] })
  assert.deepEqual(sketchOfWidget('kpi', { ...kpi, delta: null, deltaLabel: '' }), { shape: 'figure', value: '$100' }, 'nothing to compare with')
})

test('the same figures are a line over time and columns otherwise', () => {
  const series = { kind: 'series', unit: 'count', labels: ['a', 'b'], series: [{ name: 'Now', data: [1, 2] }, { name: 'Before', data: [3, 4], isComparison: true }] } as const
  const data = structuredClone(series) as unknown as Parameters<typeof sketchOfWidget>[1]
  assert.deepEqual(sketchOfWidget('timeseries', data), { shape: 'line', lines: [[1, 2], [3, 4]], before: true })
  assert.deepEqual(sketchOfWidget('bar', data), { shape: 'columns', stacks: [[1, 3], [2, 4]] })
})

test('rows are the first three, with the amount alone and the largest as the whole width', () => {
  const rows = [['A', '$60 · 60%', 60], ['B', '$30 · 30%', 30], ['C', '$6 · 6%', 6], ['D', '$4 · 4%', 4]].map(([label, value, pct]) => ({ label: String(label), value: String(value), pct: Number(pct) }))
  assert.deepEqual(sketchOfWidget('bar_list', { kind: 'bar_list', rows }), { shape: 'rows', rows: [{ label: 'A', value: '$60', size: 1 }, { label: 'B', value: '$30', size: 0.5 }, { label: 'C', value: '$6', size: 0.1 }] })
  assert.equal(hasSketch(sketchOfWidget('bar_list', { kind: 'bar_list', rows: [] })), false, 'a new account has none')
})

test('a long line is drawn with fewer points, each the average of its days', () => {
  assert.deepEqual(fewer([1, 3, 5, 7], 2), [2, 6])
  assert.deepEqual(fewer([1, 2], 12), [1, 2])
  assert.equal(fewer(Array.from({ length: 30 }, (_, day) => day)).length, 12)
})
