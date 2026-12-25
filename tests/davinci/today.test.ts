import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PLACES } from '../../src/davinci/places.ts'
import { lowOnStock, todayAct, todayRows } from '../../src/davinci/today.ts'

test('only what has something in it is listed, the most pressing first', () => {
  assert.deepEqual(todayRows({ toSend: 168, returns: 0, paymentDue: 3, low: 19 }).map((row) => `${row.count} ${row.label}`), ['168 orders to ship', '3 orders waiting for payment', '19 products running low'])
  assert.deepEqual(todayRows({ toSend: 0, returns: 0, paymentDue: 0, low: 0 }), [])
})

test('one of something is said as one', () => {
  assert.deepEqual(todayRows({ toSend: 1, returns: 1, paymentDue: 1, low: 1 }).map((row) => row.label), ['order to ship', 'return to look at', 'order waiting for payment', 'product running low'])
})

test('every row opens a page there is', () => {
  const ids = new Set(PLACES.map((place) => place.id))
  for (const row of todayRows({ toSend: 1, returns: 1, paymentDue: 1, low: 1 })) assert.ok(ids.has(row.placeId), row.placeId)
})

test('low on stock: some left, fewer than twenty, not archived', () => {
  const products = [{ status: 'Published', inventory: 0 }, { status: 'Published', inventory: 1 }, { status: 'Published', inventory: 19 }, { status: 'Published', inventory: 20 }, { status: 'Archived', inventory: 5 }]
  assert.deepEqual(lowOnStock(products).map((product) => product.inventory), [1, 19])
})

test('a row opens just what it counted; low stock is asked about, as Inventory counts every size', () => {
  assert.deepEqual(todayRows({ toSend: 1, returns: 1, paymentDue: 1, low: 1 }).map(todayAct), [
    'open:commerce/orders/sales-orders?show=to-ship', 'open:commerce/orders/sales-orders?show=returns',
    'open:commerce/orders/sales-orders?show=unpaid', 'ask:Which products are running low?',
  ])
})
