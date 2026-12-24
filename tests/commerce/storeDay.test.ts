import assert from 'node:assert/strict'
import test from 'node:test'
import { bestSellers, hourLabel, saleAmount, salesOn, takenByHour, takingsBy, tradingHours, type RegisterSale } from '../../src/commerce/storeDay.ts'

const line = (sku: string, qty: number, price: string, more = {}) => ({ product: sku, sku, qty, price, status: 'Shipped', coupon: null, discountPct: 0, ...more })
function sale(hour: number, locationId: string, total: string, more: Partial<RegisterSale> = {}, staffId = 'sam'): RegisterSale {
  return {
    date: '2026-12-24', status: 'Completed', paymentStatus: 'Paid', total,
    lineItems: [line('TEE', 1, total)],
    pos: { rungAt: new Date(2026, 11, 24, hour, 15).toISOString(), locationId, registerId: 'r1', staffId },
    ...more,
  } as unknown as RegisterSale
}

const day = [sale(9, 'bondi', '40.00'), sale(9, 'soho', '60.00'), sale(14, 'soho', '100.00', { paymentStatus: 'Partially Refunded', refunded: '25.00' }, 'ava')]

test('a day keeps its own completed sales, in the stores asked for', () => {
  const orders = [...day, sale(10, 'soho', '10.00', { status: 'Cancelled' }), sale(10, 'soho', '10.00', { date: '2026-12-23' })]
  assert.equal(salesOn(orders, '2026-12-24', ['bondi', 'soho']).length, 3)
  assert.equal(salesOn(orders, '2026-12-24', ['bondi']).length, 1)
})

test('the hours and the stores each come to what the day took, refunds taken off', () => {
  const total = day.reduce((sum, one) => sum + saleAmount(one), 0)
  assert.equal(total, 175)
  const hours = tradingHours(day)
  assert.deepEqual([hours[0], hours.at(-1)], [9, 19])
  const taken = takenByHour(day, hours)
  assert.equal(taken[0], 100)
  assert.equal(taken[5], 75)
  assert.equal(taken.reduce((sum, one) => sum + one, 0), total)
  assert.deepEqual(takingsBy(day, 'locationId').get('soho'), { amount: 135, count: 2 })
  assert.deepEqual(takingsBy(day, 'staffId').get('ava'), { amount: 75, count: 1 })
})

test('a sale outside opening hours gets its own hour, and a day with none still has the opening ones', () => {
  assert.deepEqual([tradingHours([sale(7, 'soho', '5.00')], [sale(21, 'soho', '5.00')])].map((h) => [h[0], h.at(-1)]), [[7, 21]])
  assert.equal(tradingHours([]).length, 11)
  assert.deepEqual([0, 9, 12, 19].map(hourLabel), ['12 am', '9 am', '12 pm', '7 pm'])
})

test('best sellers count units kept, at the price paid', () => {
  const sales = [
    sale(9, 'soho', '0', { lineItems: [line('CAP', 3, '10.00', { returned: 1 }), line('TEE', 1, '50.00', { discountPct: 10 })] as never }),
    sale(9, 'soho', '0', { lineItems: [line('TEE', 1, '50.00'), line('BAG', 1, '200.00', { returned: 1 })] as never }),
  ]
  assert.deepEqual(bestSellers(sales, 5), [{ sku: 'TEE', name: 'TEE', units: 2, amount: 95 }, { sku: 'CAP', name: 'CAP', units: 2, amount: 20 }])
  assert.equal(bestSellers(sales, 1).length, 1)
})
