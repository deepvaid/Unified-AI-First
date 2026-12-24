import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchingCount, matchingRows, selectedWith } from '../../src/utils/matchingCount.ts'

const rows = [
  { number: '#1001', customer: { name: 'Ana Ruiz' }, total: 42.5, tags: ['Gift', 'Web'], note: 'not a column' },
  { number: '#1002', customer: { name: 'Ben Ode' }, total: 18, tags: [], note: null },
  { number: '#1003', customer: null, total: 42, tags: ['Web'] },
]
const headers = [{ key: 'number' }, { key: 'customer.name' }, { value: 'total' }, { key: 'tags' }, { key: 'actions' }]

test('a table’s count follows its search', () => {
  assert.equal(matchingCount(rows, headers, ''), 3)
  assert.equal(matchingCount(rows, headers, null), 3)
  assert.equal(matchingCount(rows, headers, 'zzzz'), 0)
  assert.equal(matchingCount(rows, headers, 'ANA'), 1)
  assert.equal(matchingCount(rows, headers, '42'), 2)
  assert.equal(matchingCount(rows, headers, 'web'), 2)
})

test('only what the table has a column for is searched', () => {
  assert.equal(matchingCount(rows, headers, 'not a column'), 0)
})

test('a column that works its value out is searched by what it shows', () => {
  const worked = [...headers, { key: 'size', value: (row: { total: number }) => (row.total > 20 ? 'Large' : undefined) }]
  assert.equal(matchingCount(rows, worked, 'large'), 2)
  assert.equal(matchingCount(rows, worked, 'undefined'), 0)
})

test('an export takes the rows the count is of', () => {
  assert.equal(matchingRows(rows, headers, ''), rows)
  assert.deepEqual(matchingRows(rows, headers, 'web').map((row) => row.number), ['#1001', '#1003'])
  for (const search of ['', 'ana', '42', 'zzzz']) assert.equal(matchingRows(rows, headers, search).length, matchingCount(rows, headers, search))
})

test('Select all adds the rows on screen to what an earlier search ticked', () => {
  assert.deepEqual(selectedWith([], [{ id: 1 }, { id: 2 }]), [1, 2])
  assert.deepEqual(selectedWith([7, 2], [{ id: 1 }, { id: 2 }]), [7, 2, 1])
  assert.deepEqual(selectedWith(['u7'], [{ id: 'u1' }, { id: 'u7' }]), ['u7', 'u1'])
  // Nothing on screen left to add: as many as are ticked already, so the bar stops offering it.
  assert.deepEqual(selectedWith([7, 1, 2], [{ id: 1 }, { id: 2 }]), [7, 1, 2])
})
