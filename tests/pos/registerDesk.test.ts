import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkAgain, shortUnits, emptyDesk, emptySale, isDesks, type CartLine, type OpenSale, type SaleLookup } from '../../src/views/Retail/pos/registerDesk.ts'

const line = (over: Partial<CartLine>): CartLine => ({ id: 'L1', sku: 'CAP-001-NVY', name: 'Cap', variant: 'Navy', originalPrice: 35, price: 35, qty: 1, note: '', discount: null, ...over })
const sale = (lines: CartLine[], over: Partial<OpenSale> = {}): OpenSale => ({ ...emptySale(), lines, ...over })
const look = (over: Partial<SaleLookup> = {}): SaleLookup => ({
  price: () => 35, onHand: () => 10, money: (n) => `$${n.toFixed(2)}`,
  coupon: (code) => ({ ok: true, coupon: { code, title: '15% off', kind: 'percent', value: 15 } }), ...over,
})
const back15 = { code: 'BACK15', title: '15% off', kind: 'percent' as const, value: 15 }

test('a sale that still holds comes back as it was, without a word', () => {
  const parked = sale([line({ note: 'gift wrap', discount: { kind: 'percent', value: 10, reason: 'Staff' } })], { coupon: back15, customerId: 7, orderDiscount: { kind: 'amount', value: 5, reason: 'Loyalty' } })
  assert.deepEqual(checkAgain(parked, look()), { sale: parked, changes: [] })
})

test('a new price is taken and said; one the cashier set stays', () => {
  const { sale: now, changes } = checkAgain(sale([line({}), line({ id: 'L2', price: 30 })]), look({ price: () => 39 }))
  assert.deepEqual(now.lines.map((l) => [l.originalPrice, l.price]), [[39, 39], [39, 30]])
  assert.deepEqual(changes, ['Cap is now $39.00, not $35.00.', 'Cap is now $39.00 on the price list. The price you set, $30.00, stays.'])
})

test('an item off the price list, one priced at the till and a custom sale keep their price', () => {
  assert.deepEqual(checkAgain(sale([line({})]), look({ price: () => undefined })).changes, ['Cap is no longer on the price list. It stays at $35.00.'])
  const keyed = sale([line({ price: 12, originalPrice: 12 }), line({ id: 'L2', sku: 'CUSTOM-AB12', name: 'Repair', price: 20, originalPrice: 20 })])
  assert.deepEqual(checkAgain(keyed, look({ price: () => 0 })), { sale: keyed, changes: [] })
})

test('stock is counted over all the lines of an item, and a shortage is said', () => {
  const { sale: now, changes } = checkAgain(sale([line({ qty: 2 }), line({ id: 'L2', qty: 1, note: 'gift' })]), look({ onHand: () => 1 }))
  assert.deepEqual(changes, ['Cap: 3 on the sale, 1 in stock here.'])
  assert.equal(now.lines.length, 2, 'the cashier decides what to take off')
})

test('a shortage there was when the sale was parked is no change; a larger one is', () => {
  const parked = sale([line({ qty: 2 })])
  const short = shortUnits(parked.lines, () => 1)
  assert.deepEqual(short, { 'CAP-001-NVY': 1 })
  assert.deepEqual(shortUnits([line({ sku: 'CUSTOM-AB12' }), line({ sku: 'TEE' })], (sku) => (sku === 'TEE' ? 5 : 0)), {})
  assert.deepEqual(checkAgain(parked, look({ onHand: () => 1 }), short).changes, [])
  assert.deepEqual(checkAgain(parked, look({ onHand: () => 0 }), short).changes, ['Cap: 2 on the sale, 0 in stock here.'])
})

test('a coupon that ran out while the sale was parked comes off, and is said', () => {
  const { sale: now, changes } = checkAgain(sale([line({})], { coupon: back15 }), look({ coupon: () => ({ ok: false, reason: 'Expired 21 Dec 2026' }) }))
  assert.equal(now.coupon, null)
  assert.deepEqual(changes, ['Coupon BACK15 came off: expired 21 Dec 2026.'])
})

test('what the browser kept is checked before it is used', () => {
  const desk = { ...emptyDesk(), open: sale([line({})], { payments: [{ type: 'cash', amount: 20 }] }), parked: [{ id: 'P1', name: '', at: '2026-12-22T10:00:00.000Z', locationId: 'loc-bondi', sale: sale([line({})]) }] }
  const good = { 2000290: desk }
  assert.ok(isDesks(JSON.parse(JSON.stringify(good))))
  assert.ok(isDesks({}))
  const broken: ((d: Record<string, any>) => void)[] = [
    (d) => { d.open = null }, (d) => { d.open.lines[0].qty = 0 }, (d) => { d.open.lines[0].price = '35' }, (d) => { d.open.lines[0].discount = { kind: 'half' } },
    (d) => { d.open.payments[0].type = 'split' }, (d) => { d.parked[0].at = 'yesterday' }, (d) => { d.parked[0].short = { CAP: 'one' } }, (d) => { delete d.parked[0].sale }, (d) => { d.parked = {} },
  ]
  for (const breakIt of broken) {
    const copy = JSON.parse(JSON.stringify(good))
    breakIt(copy[2000290])
    assert.equal(isDesks(copy), false, breakIt.toString())
  }
  for (const value of [null, [], 'x', { 2000290: 4 }]) assert.equal(isDesks(value), false)
})
