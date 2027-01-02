// Orders staff take for a company (src/b2b/staffOrder.ts): its own prices, a price set by hand, pack sizes, credit, and what is missing.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { companyCredit } from '../../src/b2b/invoices.ts'
import type { ItemTerms } from '../../src/b2b/quantity.ts'
import { addStaffLine, orderersOf, payableBy, payChoices, priceRecord, staffOrderGaps, staffPrice, totalOf } from '../../src/b2b/staffOrder.ts'
import type { TradeBuyer } from '../../src/b2b/accounts.ts'
import { formatMoney, money } from '../../src/maropay/money.ts'

const terms: ItemTerms = { usual: '8.99', currency: 'USD', offers: [{ title: 'Wholesale pricing', pct: 25, item: { productId: 5, steps: [{ from: 12, price: '6.20' }, { from: 48, price: '5.40' }], min: 1, pack: 1 } }] }
const packs: ItemTerms = { usual: '14.99', currency: 'USD', offers: [{ title: 'Wholesale pricing', pct: 25, item: { productId: 11, steps: [], min: 12, pack: 12 } }] }
const at = (qty: number | string, priceSet?: string) => staffPrice({ qty, ...(priceSet !== undefined && { priceSet }) }, '8.99', 'USD', terms)

test('a line has the company’s price for its quantity, and says what would make it cheaper', () => {
  assert.deepEqual([at(1).unit, at(12).unit, at(48).unit, at(12).total.amount], ['6.74', '6.20', '5.40', 7440])
  assert.deepEqual([at(12).cheaper, at(48).cheaper, at(12).problem], [{ from: 48, price: '5.40' }, null, ''])
  assert.deepEqual(staffPrice({ qty: 2 }, '8.99', 'USD', null), { unit: '8.99', own: '8.99', usual: '8.99', now: null, changed: false, problem: '', cheaper: null, total: money(1798, 'USD') })
})

test('a price set by hand counts, and the order keeps who set it and what it was', () => {
  const set = at(12, '5.9')
  assert.deepEqual([set.unit, set.changed, set.cheaper, set.total.amount], ['5.90', true, null, 7080])
  assert.deepEqual(priceRecord(set, 'Dana Reyes'), { priceSet: { by: 'Dana Reyes', instead: '6.20' } })
  assert.deepEqual([at(12, '6.20').changed, priceRecord(at(12, '6.20'), 'Dana Reyes').priceList?.from], [false, 12], 'the same price is no change')
  assert.deepEqual([at(12, '').problem, at(12, 'x').unit], ['Enter a price, like 41.00.', '6.20'])
  assert.deepEqual(priceRecord(staffPrice({ qty: 2 }, '8.99', 'USD', null), 'Dana Reyes'), {})
})

test('pack sizes hold for staff too, also when they set the price', () => {
  const line = (qty: number | string, priceSet?: string) => staffPrice({ qty, ...(priceSet && { priceSet }) }, '14.99', 'USD', packs)
  assert.deepEqual([line(12).problem, line(13).problem, line(7).problem, line(13, '9.00').problem], ['', 'Sold in packs of 12: order 12 or 24.', 'The smallest order is 12.', 'Sold in packs of 12: order 12 or 24.'])
  assert.deepEqual([line('').problem, line(1.5).problem, line('').total.amount], ['Enter a whole number.', 'Enter a whole number.', 0])
})

test('the same product twice is one line', () => {
  const one = addStaffLine([], { productId: 5 }, 12)
  assert.deepEqual(addStaffLine(one, { productId: 5 }, 12), [{ productId: 5, qty: 24 }])
  assert.equal(addStaffLine(one, { productId: 5, variantId: 2 }, 1).length, 2)
  assert.equal(totalOf([at(12), at(48)], 'USD').amount, 7440 + 25920)
})

const credit = (creditLimit: number, paymentTerms: 'net30' | 'none' = 'net30') => companyCredit({ creditLimit, paymentTerms }, [], 'USD')
const choices = (limit: number, total: number, paymentTerms: 'net30' | 'none' = 'net30') =>
  payChoices({ credit: credit(limit, paymentTerms), bankTransfer: true, total: money(total, 'USD'), today: '2027-01-02', format: formatMoney })

test('a company pays on account while it has credit, and the choice says when it is due', () => {
  const [account] = choices(500, 20000)
  assert.deepEqual([account!.title, account!.off, account!.detail], ['On account, Net 30', false, 'Due Feb 1, 2027. $500.00 of credit left before this order.'])
  const [over] = choices(100, 20000)
  assert.deepEqual([over!.off, over!.detail], [true, '$100.00 over the $100.00 of credit it has left.'])
  assert.deepEqual(choices(500, 20000, 'none').map(({ id }) => id), ['bank_transfer', 'link'])
  assert.deepEqual([payableBy(choices(500, 20000), null), payableBy(choices(100, 20000), 'on_account'), payableBy(choices(500, 20000), 'link')], ['on_account', 'bank_transfer', 'link'])
})

test('a shop without buyers of its own is ordered for by whoever manages the business', () => {
  const buyer = (id: string, companyId: string) => ({ id, companyId }) as TradeBuyer
  const [nina, avery] = [buyer('nina', 'parent'), buyer('avery', 'parent')]
  assert.deepEqual(orderersOf({ id: 'parent' }, [nina, avery], nina).map(({ id }) => id), ['nina', 'avery'])
  assert.deepEqual(orderersOf({ id: 'shop' }, [], nina).map(({ id }) => id), ['nina'])
  assert.deepEqual(orderersOf({ id: 'shop' }, [], undefined), [])
})

test('what is missing is said in the order of the page', () => {
  assert.deepEqual(staffOrderGaps({ company: false, buyer: false, lines: [], poNumber: '' }), ['Choose a company.', 'Add a product.'])
  assert.deepEqual(staffOrderGaps({ company: true, buyer: false, lines: [at('')], poNumber: 'x'.repeat(51) }), ['Choose who ordered.', 'Put right the lines in red.', 'PO number must be 50 characters or fewer.'])
  assert.deepEqual(staffOrderGaps({ company: true, buyer: true, lines: [at(12)], poNumber: 'DUB-1048' }), [])
})
