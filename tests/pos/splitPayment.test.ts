import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cashLeft, changeOf, isCovered, leftToPay, refundRoute, roundingOf, takePayment, totalPaid, type PayMethod, type Payment } from '../../src/views/Retail/pos/splitPayment.ts'

/** Takes each payment in turn, as the register does. */
function pay(total: number, rounds: boolean, ...entries: [PayMethod, number][]): Payment[] {
  const taken: Payment[] = []
  for (const [type, amount] of entries) {
    const result = takePayment(total, taken, type, amount, rounds)
    assert.ok(result.ok, `${type} ${amount}: ${JSON.stringify(result)}`)
    taken.push(result.payment)
  }
  return taken
}

test('a split is covered only when nothing is left', () => {
  const cash = pay(254, true, ['cash', 100])
  assert.equal(leftToPay(254, cash), 154)
  assert.equal(isCovered(254, cash, true), false)
  assert.equal(isCovered(254, [], true), false)
  const both = pay(254, true, ['cash', 100], ['card', 154])
  assert.equal(isCovered(254, both, true), true)
  assert.equal(totalPaid(both), 254)
  // A payment taken off is owed again.
  assert.equal(leftToPay(254, both.slice(1)), 100)
  assert.equal(isCovered(254, both.slice(1), true), false)
})

test('cash can be over and gives change; a card or gift card cannot', () => {
  const taken = pay(60, true, ['card', 20], ['cash', 50])
  assert.deepEqual(taken[1], { type: 'cash', amount: 40, tendered: 50 })
  assert.equal(changeOf(taken), 10)
  assert.equal(isCovered(60, taken, true), true)
  for (const type of ['card', 'tap_to_pay', 'gift_card'] as const) {
    assert.deepEqual(takePayment(60, taken.slice(0, 1), type, 40.01, true), { ok: false, reason: 'over' })
  }
})

test('no amount, or one that is not a number, takes nothing', () => {
  for (const amount of [0, -5, NaN, Infinity, 0.001]) assert.deepEqual(takePayment(60, [], 'cash', amount, true), { ok: false, reason: 'amount' })
})

test('rounding is on the cash part only, whichever is taken first', () => {
  // 336.49 in Vancouver: a card for 100 leaves 236.49, which is 236.50 in cash.
  const cardFirst = pay(336.49, true, ['card', 100])
  assert.equal(cashLeft(336.49, cardFirst, true), 236.5)
  const closed = pay(336.49, true, ['card', 100], ['cash', 240])
  assert.deepEqual(closed[1], { type: 'cash', amount: 236.5, tendered: 240 })
  assert.equal(roundingOf(336.49, closed), 0.01)
  assert.equal(changeOf(closed), 3.5)
  assert.equal(isCovered(336.49, closed, true), true)
  // Cash first: the card pays the odd cents, and nothing is rounded.
  const cashFirst = pay(336.49, true, ['cash', 200], ['card', 136.49])
  assert.equal(roundingOf(336.49, cashFirst), 0)
  assert.equal(isCovered(336.49, cashFirst, true), true)
  // Two cards never round.
  assert.equal(isCovered(336.49, pay(336.49, true, ['card', 336.47]), true), false)
})

test('rounding down leaves nothing owed, and a store that keeps the cent rounds nothing', () => {
  assert.equal(isCovered(10.02, pay(10.02, true, ['cash', 10]), true), true)
  assert.equal(isCovered(10.02, pay(10.02, false, ['cash', 10]), false), false)
  assert.deepEqual(pay(10.02, false, ['cash', 10.03]), [{ type: 'cash', amount: 10.02, tendered: 10.03 }])
  assert.deepEqual(takePayment(20, [], 'cash', 10.03, true), { ok: false, reason: 'coins' })
  assert.deepEqual(takePayment(10.02, pay(10.02, true, ['card', 10]), 'cash', 5, true), { ok: false, reason: 'card' })
})

test('every way of splitting a total comes to that total, or to its cash rounding', () => {
  for (let c = 1; c < 4000; c += 37) {
    const total = c / 100 + 20
    for (const first of [5, 12.35, 19.95]) {
      for (const [a, b] of [['cash', 'card'], ['card', 'cash'], ['cash', 'cash'], ['gift_card', 'tap_to_pay']] as const) {
        const taken = pay(total, true, [a, first])
        const rest = b === 'cash' ? cashLeft(total, taken, true) : leftToPay(total, taken)
        const all = pay(total, true, [a, first], [b, rest])
        assert.ok(isCovered(total, all, true), `${total} ${a} ${first} ${b}`)
        assert.ok(Math.abs(roundingOf(total, all)) <= (b === 'cash' ? 0.0201 : 0))
      }
    }
  }
})

test('a refund goes back the way it was paid: each its own in full, the card before the cash in part', () => {
  const paid = [{ type: 'cash', amount: 100 }, { type: 'card', amount: 154 }]
  assert.deepEqual(refundRoute(paid, 0, 254), [{ type: 'card', amount: 154 }, { type: 'cash', amount: 100 }])
  assert.deepEqual(refundRoute(paid, 0, 60), [{ type: 'card', amount: 60 }])
  assert.deepEqual(refundRoute(paid, 60, 100), [{ type: 'card', amount: 94 }, { type: 'cash', amount: 6 }])
  assert.deepEqual(refundRoute(paid, 160, 94), [{ type: 'cash', amount: 94 }])
})
