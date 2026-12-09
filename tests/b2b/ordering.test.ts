import { test } from 'node:test'
import assert from 'node:assert/strict'
import { money } from '../../src/maropay/money.ts'
import { findQuickOrderRows, minOrderAmount, minOrderShortfall, quickOrderRows, reorderLines } from '../../src/b2b/ordering.ts'
import type { OrderableProduct, OrderableVariant } from '../../src/b2b/ordering.ts'
import { withTradePrices } from '../../src/b2b/pricing.ts'

function variant(id: number, title: string, sku: string, price: string, units: number, changes: Partial<OrderableVariant> = {}): OrderableVariant {
  return { id, title, sku, price, manageInventory: true, allowBackorder: false, stock: { 'Oxford Warehouse': units }, ...changes }
}

/** Two flavours, one sold out. */
const electrolytes: OrderableProduct = {
  id: 2005, name: 'Vitaheal Electrolytes', sku: 'VTH-ELE-LEM', price: '27.99', publishStatus: 'Published', inventory: 180,
  detail: {
    options: [{ name: 'Flavour', values: ['Lemon & Ginger', 'Wild Berries'] }],
    variantsList: [variant(20051, 'Lemon & Ginger', 'VTH-ELE-LEM', '27.99', 180), variant(20052, 'Wild Berries', 'VTH-ELE-BER', '27.99', 0)],
  },
}
/** No choice to make: one "Default" variant and no options. */
const strips: OrderableProduct = {
  id: 2004, name: 'Nasal Strips', sku: 'VTH-NSL-30', price: '19.99', publishStatus: 'Published', inventory: 210,
  detail: { options: [], variantsList: [variant(20041, 'Default', 'VTH-NSL-30', '19.99', 210)] },
}
const soldOut: OrderableProduct = {
  id: 2008, name: 'Balance', sku: 'VTH-BAL-CAN', price: '41.99', publishStatus: 'Published', inventory: 0,
  detail: { options: [], variantsList: [variant(20081, 'Default', 'VTH-BAL-CAN', '41.99', 0)] },
}
const draft: OrderableProduct = { ...strips, id: 2007, name: 'Balance Refill', sku: 'VTH-BAL-REF', publishStatus: 'Draft' }

test('quick order lists one row per thing a buyer can order: each variant of a product with a choice, else the product', () => {
  const rows = quickOrderRows([electrolytes, strips, soldOut, draft])
  assert.deepEqual(rows.map((row) => [row.key, row.name, row.variantTitle, row.sku, row.price, row.inStock]), [
    ['2005/20051', 'Vitaheal Electrolytes', 'Lemon & Ginger', 'VTH-ELE-LEM', '27.99', true],
    ['2005/20052', 'Vitaheal Electrolytes', 'Wild Berries', 'VTH-ELE-BER', '27.99', false],
    ['2004', 'Nasal Strips', '', 'VTH-NSL-30', '19.99', true],
    ['2008', 'Balance', '', 'VTH-BAL-CAN', '41.99', false],
  ])
  assert.equal(rows[0]!.product, electrolytes)
  assert.equal(rows[0]!.variant?.id, 20051)
  assert.equal(rows[2]!.variant, undefined)
  assert.ok(rows.every((row) => row.retailPrice === null))
})

test('quick order shows the buyer\'s own price, with the usual one beside it', () => {
  const rows = quickOrderRows([electrolytes, strips].map((product) => withTradePrices(product, 30)))
  assert.deepEqual(rows.map((row) => [row.sku, row.price, row.retailPrice]), [
    ['VTH-ELE-LEM', '19.59', '27.99'],
    ['VTH-ELE-BER', '19.59', '27.99'],
    ['VTH-NSL-30', '13.99', '19.99'],
  ])
})

test('quick order finds a row by its SKU, however it is typed, or by the words of its name and option', () => {
  const rows = [
    { name: 'Ceramic Brake Pads', variantTitle: 'Front', sku: 'TQ-BRK-4471' },
    { name: 'Ceramic Brake Pads', variantTitle: 'Rear', sku: 'TQ-BRK-4472' },
    { name: 'Cabin Air Filter', variantTitle: '', sku: 'TQ-FLT-2160' },
  ]
  const found = (typed: string): string[] => findQuickOrderRows(rows, typed).map((row) => row.sku)
  assert.deepEqual(found(''), ['TQ-BRK-4471', 'TQ-BRK-4472', 'TQ-FLT-2160'])
  assert.deepEqual(found('   '), ['TQ-BRK-4471', 'TQ-BRK-4472', 'TQ-FLT-2160'])
  assert.deepEqual(found('TQ-BRK-4472'), ['TQ-BRK-4472'])
  assert.deepEqual(found('tq brk 4472'), ['TQ-BRK-4472'])
  assert.deepEqual(found('tqbrk44'), ['TQ-BRK-4471', 'TQ-BRK-4472'])
  assert.deepEqual(found('2160'), ['TQ-FLT-2160'])
  assert.deepEqual(found('brake rear'), ['TQ-BRK-4472'])
  assert.deepEqual(found('FILTER'), ['TQ-FLT-2160'])
  assert.deepEqual(found('wiper'), [])
  // What comes back is a new list: the rows themselves are not changed.
  assert.notEqual(findQuickOrderRows(rows, ''), rows)
})

test('a product sold only on a subscription plan is not a trade buyer’s to order: no quick order row, and order again leaves it out', () => {
  const kit: OrderableProduct = { ...strips, id: 2009, name: 'Unwind Starter Kit', sku: 'VTH-UNW-KIT', purchaseOption: 'subscription' }
  assert.deepEqual(quickOrderRows([strips, kit]).map((row) => row.key), ['2004'])
  // Sold once or on a plan, as every other product is: it stays.
  assert.deepEqual(quickOrderRows([{ ...kit, purchaseOption: 'both' }]).map((row) => row.key), ['2009'])
  const { lines, unavailable } = reorderLines({ lineItems: [{ product: 'Unwind Starter Kit', sku: 'VTH-UNW-KIT', qty: 1, price: '69.99', productId: 2009 }] }, [kit])
  assert.deepEqual([lines, unavailable], [[], ['Unwind Starter Kit']])
})

test('a variant sold on backorder, or without tracked stock, can be ordered at zero units', () => {
  const backorder: OrderableProduct = {
    ...electrolytes,
    detail: { ...electrolytes.detail!, variantsList: [variant(20051, 'Lemon & Ginger', 'VTH-ELE-LEM', '27.99', 0, { allowBackorder: true }), variant(20052, 'Wild Berries', 'VTH-ELE-BER', '27.99', 0, { manageInventory: false })] },
  }
  assert.deepEqual(quickOrderRows([backorder]).map((row) => row.inStock), [true, true])
})

const pastOrder = {
  lineItems: [
    { product: 'Vitaheal Electrolytes', sku: 'VTH-ELE-LEM', qty: 6, price: '25.00', productId: 2005, variantId: 20051, variantTitle: 'Lemon & Ginger' },
    { product: 'Vitaheal Electrolytes', sku: 'VTH-ELE-BER', qty: 6, price: '25.00', productId: 2005, variantId: 20052, variantTitle: 'Wild Berries' },
    { product: 'Nasal Strips', sku: 'VTH-NSL-30', qty: 12, price: '18.00', productId: 2004 },
    { product: 'Balance', sku: 'VTH-BAL-CAN', qty: 2, price: '41.99', productId: 2008 },
    { product: 'Balance Refill', sku: 'VTH-BAL-REF', qty: 2, price: '41.99', productId: 2007 },
    { product: 'Calm Tea', sku: 'VTH-TEA-01', qty: 1, price: '9.99', productId: 2999 },
  ],
}

test('ordering again keeps the lines that can still be bought, at today\'s price, and names the ones that cannot', () => {
  const { lines, unavailable } = reorderLines(pastOrder, [electrolytes, strips, soldOut, draft])
  assert.deepEqual(lines.map((line) => [line.product.id, line.variant?.id, line.qty, line.price]), [
    [2005, 20051, 6, '27.99'],
    [2004, undefined, 12, '19.99'],
  ])
  // Sold out (a variant and a product), unpublished, and no longer sold at all.
  assert.deepEqual(unavailable, ['Vitaheal Electrolytes (Wild Berries)', 'Balance', 'Balance Refill', 'Calm Tea'])
})

test('ordering again reads today\'s trade price, not the price the order was placed at', () => {
  const { lines } = reorderLines(pastOrder, [electrolytes, strips].map((product) => withTradePrices(product, 30)))
  assert.deepEqual(lines.map((line) => line.price), ['19.59', '13.99'])
})

test('an older line without ids is found by its SKU; a variant the product no longer has cannot be bought', () => {
  const older = { lineItems: [
    { product: 'Vitaheal Electrolytes', sku: 'VTH-ELE-LEM', qty: 1 },
    { product: 'Nasal Strips', sku: 'VTH-NSL-30', qty: 3 },
    { product: 'Vitaheal Electrolytes', sku: 'VTH-ELE-OLD', qty: 1, productId: 2005, variantId: 20059, variantTitle: 'Orange' },
  ] }
  const { lines, unavailable } = reorderLines(older, [electrolytes, strips])
  assert.deepEqual(lines.map((line) => [line.product.id, line.variant?.sku, line.qty]), [[2005, 'VTH-ELE-LEM', 1], [2004, undefined, 3]])
  assert.deepEqual(unavailable, ['Vitaheal Electrolytes (Orange)'])
})

test('the minimum order says how much is still missing, or nothing once it is reached', () => {
  assert.deepEqual(minOrderShortfall(money(18_000, 'USD'), 250), money(7_000, 'USD'))
  assert.equal(minOrderShortfall(money(25_000, 'USD'), 250), null)
  assert.equal(minOrderShortfall(money(31_250, 'USD'), 250), null)
  assert.deepEqual(minOrderShortfall(money(0, 'USD'), 250), money(25_000, 'USD'))
  // No minimum, and a currency without cents.
  assert.equal(minOrderShortfall(money(0, 'USD'), 0), null)
  assert.deepEqual(minOrderShortfall(money(20_000, 'JPY'), 25_000), money(5_000, 'JPY'))
})

test('the minimum order as an amount, for a page to say; none when the store has no minimum', () => {
  assert.deepEqual(minOrderAmount(250, 'USD'), money(25_000, 'USD'))
  assert.deepEqual(minOrderAmount(25_000, 'JPY'), money(25_000, 'JPY'))
  assert.equal(minOrderAmount(0, 'USD'), null)
  assert.equal(minOrderAmount(-10, 'USD'), null)
})

