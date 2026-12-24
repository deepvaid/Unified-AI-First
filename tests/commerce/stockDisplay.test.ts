import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filterStockRows, stockDate, stockQuantity, stocktakeImpact } from '../../src/commerce/stockDisplay.ts'

test('inventory quantities use singular only for one', () => {
  for (const noun of ['SKU', 'location', 'unit', 'count', 'difference', 'stock record'] as const) {
    assert.equal(stockQuantity(0, noun), `0 ${noun}s`)
    assert.equal(stockQuantity(1, noun), `1 ${noun}`)
    assert.equal(stockQuantity(2, noun), `2 ${noun}s`)
  }
})

test('a movement is dated as the orders are, whatever the browser’s language', () => {
  assert.match(stockDate(new Date(2026, 11, 24, 13, 20).toISOString()), /^Dec 24, 2026, 1:20\sPM$/)
})

test('posting describes affected SKUs, including a zero net change across different items', () => {
  const message = (differences: number, gain: number, loss: number) =>
    stocktakeImpact('Bondi Junction', { differences, gain, loss })
  assert.match(message(0, 0, 0), /without changing stock/)
  assert.match(message(1, 0, 2), /Update 1 SKU at Bondi Junction \(2 missing, 0 found\)/)
  assert.match(message(2, 1, 1), /Update 2 SKUs at Bondi Junction \(1 missing, 1 found\)/)
})

test('stock table searches ignore case and whitespace and preserve zero and missing fields', () => {
  const rows = [{ name: 'Cycle count', units: 0 }, { name: undefined, units: 5 }]
  const search = (term: string) => filterStockRows(rows, term, row => [row.name, row.units])
  assert.deepEqual(search(' '), rows)
  assert.deepEqual(search(' CYCLE '), [rows[0]])
  assert.deepEqual(search('0'), [rows[0]])
  assert.deepEqual(search('5'), [rows[1]])
  assert.deepEqual(search('undefined'), [])
})
