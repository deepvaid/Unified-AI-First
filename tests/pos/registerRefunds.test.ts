import { test } from 'node:test'
import assert from 'node:assert/strict'
import { itemsRefund, payableRefund, pointsBack, unitsLeft } from '../../src/commerce/registerRefunds.ts'
import { afterRefund, leftToRefund } from '../../src/commerce/orderRules.ts'

type Sold = Parameters<typeof itemsRefund>[0]
/** A paid register sale of `total`, its lines as [quantity, price, discount %]. */
function sold(total: number, lines: [number, number, number?][], tenders: { type: 'card' | 'cash'; amount: number }[] = [{ type: 'card', amount: total }]): Sold {
  return {
    subtotal: total.toFixed(2), shipping: '0.00', total: total.toFixed(2), paymentStatus: 'Paid', tenders,
    lineItems: lines.map(([qty, price, discountPct = 0], i) => ({ product: `P${i}`, sku: `S${i}`, qty, price: price.toFixed(2), status: 'Shipped', coupon: null, discountPct })),
  }
}
/** One visit back: gives the money and marks the units, as the store does. */
function bringBack(order: Sold, units: number[], rounds = false): number {
  const amount = payableRefund(order, itemsRefund(order, units), rounds)
  Object.assign(order, afterRefund(order, amount))
  order.lineItems.forEach((line, i) => { line.returned = (line.returned ?? 0) + (units[i] ?? 0) })
  return amount
}

test('an item costs what it cost with its discount and the tax in', () => {
  const sale = sold(426.4, [[2, 249, 20], [1, 35, 20]])
  assert.equal(itemsRefund(sale, [1, 0]), 199.2)
  assert.equal(itemsRefund(sale, [0, 1]), 28)
  assert.equal(itemsRefund(sale, [2, 1]), 426.4)
  assert.equal(itemsRefund(sale, []), 0)
  assert.equal(itemsRefund(sale, [9, 0]), 398.4, 'never more than was bought')
  // Tax on top (GST 5% + PST 7%): 39.00 and 219.00 come to 288.96
  assert.equal(itemsRefund(sold(288.96, [[1, 39], [1, 219]]), [1, 0]), 43.68)
})

test('items brought back over many visits come to the sale, to the cent or, in cash, in coins there are', () => {
  for (const total of [10, 57.95, 100, 173.35]) {
    for (const cash of [false, true]) {
      const sale = sold(total, [[3, 7.77], [2, 13.13, 15], [1, 4.99]], [{ type: cash ? 'cash' : 'card', amount: total }])
      let back = 0
      for (const units of [[1, 0, 0], [0, 1, 0], [1, 0, 1], [1, 1, 0]]) {
        const amount = bringBack(sale, units, cash)
        if (cash) assert.equal(Math.round(amount * 100) % 5, 0, `${amount} in coins`)
        back += Math.round(amount * 100)
      }
      assert.equal(back, Math.round(total * 100))
      assert.equal(sale.paymentStatus, 'Refunded')
      assert.ok(sale.lineItems.every((line) => unitsLeft(line) === 0))
    }
  }
})

test('money given back before is not given twice', () => {
  const sale = sold(100, [[1, 60], [1, 40]])
  Object.assign(sale, afterRefund(sale, 50))
  assert.equal(bringBack(sale, [1, 0]), 50)
  assert.equal(leftToRefund(sale), 0)
  assert.equal(itemsRefund(sale, [0, 1]), 0)
})

test('only the cash part is rounded, and never past what is left', () => {
  const split = sold(254, [[1, 254]], [{ type: 'cash', amount: 100 }, { type: 'card', amount: 154 }])
  assert.equal(payableRefund(split, 20.03, true), 20.03, 'all of it to the card')
  assert.equal(payableRefund(split, 160.03, true), 160.05)
  assert.equal(payableRefund(split, 160.03, false), 160.03)
  assert.equal(payableRefund(split, 900, true), 254)
  const cash = sold(57.94, [[1, 57.94]], [{ type: 'cash', amount: 57.94 }])
  assert.equal(payableRefund(cash, 57.94, true), 57.94, 'all that was paid')
  assert.equal(payableRefund(cash, 0.02, true), 0)
})

test('the points of refunds in parts come to the points of the sale', () => {
  for (const total of [426.4, 57.5, 0.4, 199.99]) {
    let before = 0
    let points = 0
    for (const part of [total / 3, total / 3]) {
      const amount = Math.round(part * 100) / 100
      points += pointsBack(total, before, amount)
      before += amount
    }
    points += pointsBack(total, before, total - before)
    assert.equal(points, Math.round(total))
  }
})
