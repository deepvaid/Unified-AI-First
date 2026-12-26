import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PLACES } from '../../src/davinci/places.ts'
import { lowOnStock, todayAct, todayAnswer, todayRows } from '../../src/davinci/today.ts'

test('only what has something in it is listed, the most pressing first', () => {
  assert.deepEqual(todayRows({ toSend: 168, returns: 0, paymentDue: 3, toAnswer: 9, low: 19 }).map((row) => `${row.count} ${row.label}`), ['168 orders to ship', '3 orders waiting for payment', '9 tickets to answer', '19 products running low'])
  assert.deepEqual(todayRows({ toSend: 0, returns: 0, paymentDue: 0, toAnswer: 0, low: 0 }), [])
})

test('one of something is said as one', () => {
  assert.deepEqual(todayRows({ toSend: 1, returns: 1, paymentDue: 1, toAnswer: 1, low: 1 }).map((row) => row.label), ['order to ship', 'return to look at', 'order waiting for payment', 'ticket to answer', 'product running low'])
})

test('every row opens a page there is', () => {
  const ids = new Set(PLACES.map((place) => place.id))
  for (const row of todayRows({ toSend: 1, returns: 1, paymentDue: 1, toAnswer: 1, low: 1 })) assert.ok(ids.has(row.placeId), row.placeId)
})

test('low on stock: some left, fewer than twenty, not archived', () => {
  const products = [{ status: 'Published', inventory: 0 }, { status: 'Published', inventory: 1 }, { status: 'Published', inventory: 19 }, { status: 'Published', inventory: 20 }, { status: 'Archived', inventory: 5 }]
  assert.deepEqual(lowOnStock(products).map((product) => product.inventory), [1, 19])
})

test('a row opens just what it counted; low stock is asked about, as Inventory counts every size', () => {
  assert.deepEqual(todayRows({ toSend: 1, returns: 1, paymentDue: 1, toAnswer: 1, low: 1 }).map(todayAct), [
    'open:commerce/orders/sales-orders?show=to-ship', 'open:commerce/orders/sales-orders?show=returns',
    'open:commerce/orders/sales-orders?show=unpaid', 'open:service/tickets?status=New&status=Open', 'ask:Which products are running low?',
  ])
})

test('the answer says where to begin, and says every count when there is no card to look at', () => {
  const answer = (counts: Partial<Parameters<typeof todayRows>[0]>, oldest: string | null = null) => todayAnswer(todayRows({ toSend: 0, returns: 0, paymentDue: 0, toAnswer: 0, low: 0, ...counts }), oldest)
  assert.deepEqual(answer({ toSend: 1168, returns: 8, low: 19 }, 'Oct 26'), {
    reply: 'Start with the orders: 1,168 orders are waiting to ship, the oldest since Oct 26.',
    speech: '1,168 orders are waiting to ship, the oldest since Oct 26. There are also 8 returns to look at and 19 products running low.',
  })
  assert.equal(answer({ toSend: 1 }, 'Dec 20').reply, '1 order is waiting to ship, since Dec 20.')
  assert.equal(answer({ toSend: 2, returns: 1 }).speech, '2 orders are waiting to ship. There is also 1 return to look at.')
  assert.equal(answer({ returns: 1, low: 2 }).reply, 'Start with the return to look at.')
  assert.equal(answer({ toAnswer: 9 }).reply, '9 tickets are waiting for an answer.')
  assert.equal(answer({}).reply, 'Nothing is waiting for you right now.')
})
