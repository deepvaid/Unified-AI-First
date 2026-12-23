import { test } from 'node:test'
import assert from 'node:assert/strict'
import { surchargeOn, taken, tendersOf, tipOf, withSurcharge } from '../../src/views/Retail/pos/tillCharges.ts'
import { changeOf, totalPaid, type Payment } from '../../src/views/Retail/pos/splitPayment.ts'
import { saleTotals, taxRuleFor } from '../../src/views/Retail/pos/saleModel.ts'
import { renderReceipt, sampleSale, toText, RECEIPT_LIBRARY, type ReceiptSale } from '../../src/views/Retail/receipts/receiptModel.ts'

const c = (n: number) => Math.round(n * 100)
const bondi = { brand: 'Shop', name: 'Bondi', address: '1 St', country: 'AU' as const }

test('only card payments carry the surcharge; a tip goes in steps of 5c', () => {
  assert.equal(surchargeOn('card', 57.94, 1.5), 0.87)
  assert.equal(surchargeOn('tap_to_pay', 57.94, 1.5), 0.87)
  assert.equal(surchargeOn('cash', 57.94, 1.5), 0)
  assert.equal(surchargeOn('gift_card', 57.94, 1.5), 0)
  assert.equal(tipOf(57.94, 10), 5.8)
  assert.equal(tipOf(57.94, 0), 0)
})

test('the surcharge has GST in it where prices do', () => {
  const lines = [{ sku: 'X', price: 110, qty: 1 }]
  const au = withSurcharge(saleTotals(lines, { promos: [], taxRule: taxRuleFor('AU') }), 1.1)
  assert.deepEqual([au.total, au.taxes[0]!.amount], [110, 10.1])
  const us = withSurcharge(saleTotals(lines, { promos: [], taxRule: taxRuleFor('US') }), 1.1)
  assert.equal(us.taxes[0]!.amount, 11)
})

test('each way of paying keeps its surcharge in, the tip beside it, and they come to what was taken', () => {
  const payments: Payment[] = [{ type: 'cash', amount: 20, tendered: 50 }, { type: 'card', amount: 43.75, surcharge: 0.66 }]
  const tenders = tendersOf(payments, 5.8)
  assert.deepEqual(tenders, [{ type: 'cash', amount: 20, tendered: 50 }, { type: 'card', amount: 38.61, tip: 5.8 }])
  assert.equal(c(totalPaid(tenders)) + 580, c(payments.reduce((s, p) => s + taken(p), 0)))
  // Cash paid with its tip: the change is after both.
  const [cash] = tendersOf([{ type: 'cash', amount: 63.75, tendered: 70 }], 5.8)
  assert.deepEqual([cash!.amount, cash!.tip, changeOf([cash!])], [57.95, 5.8, 6.25])
  assert.deepEqual(tendersOf([{ type: 'card', amount: 3 }, { type: 'cash', amount: 2 }], 4).map((t) => t.tip), [3, 1])
})

test('the receipt says the surcharge, the tip and what was paid', () => {
  const sale: ReceiptSale = { ...sampleSale(), tender: 'card', cashTendered: null, cardLast4: '4242', surcharge: { percent: 1.5, amount: 2.21 }, tip: 14.7 }
  const plain = renderReceipt(RECEIPT_LIBRARY[0]!, { ...sale, surcharge: undefined, tip: undefined }, bondi)
  const doc = renderReceipt(RECEIPT_LIBRARY[0]!, sale, bondi)
  assert.equal(c(doc.total), c(plain.total) + 221)
  const text = toText(doc).join('\n')
  assert.match(text, /Card surcharge 1\.5% +\$2\.21/)
  assert.match(text, /Tip +\$14\.70/)
  assert.match(text, new RegExp(`Card \\*{4}4242 +\\$${((c(doc.total) + 1470) / 100).toFixed(2).replace('.', '\\.')}`))
})

test('a store that does not round cash prints the exact amount', () => {
  const sale: ReceiptSale = { ...sampleSale(), lines: [{ name: 'Pin', variant: null, sku: 'PIN', qty: 1, price: 57.94 }], cashTendered: 60 }
  assert.match(toText(renderReceipt(RECEIPT_LIBRARY[0]!, sale, bondi)).join('\n'), /Rounding[\s\S]*Change +\$2\.05/)
  const exact = toText(renderReceipt(RECEIPT_LIBRARY[0]!, { ...sale, roundsCash: false }, bondi)).join('\n')
  assert.doesNotMatch(exact, /Rounding/)
  assert.match(exact, /Change +\$2\.06/)
  // With a tip, the sale and the tip are rounded together.
  assert.match(toText(renderReceipt(RECEIPT_LIBRARY[0]!, { ...sale, tip: 5.8, cashTendered: 70 }, bondi)).join('\n'), /Tip +\$5\.80\s+Cash +\$70\.00\s+Change +\$6\.25/)
})
