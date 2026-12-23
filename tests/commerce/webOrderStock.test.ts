// What a web order takes from stock, and from where: the rules (src/commerce/webOrderStock.ts).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isWebOrderStock, kitUnits, madeFromParts, orderItems, pickUnits, savedCounts } from '../../src/commerce/webOrderStock.ts'
import type { StockedProduct } from '../../src/commerce/webOrderStock.ts'

const variant = (id: number, sku: string, units: number) => ({ id, sku, manageInventory: true, allowBackorder: false, stock: { Oxford: units } })
const TEE: StockedProduct = { id: 1, sku: 'TEE-S', inventory: 12, detail: { variantsList: [variant(11, 'TEE-S', 5), variant(12, 'TEE-M', 7)] } }
const MUG: StockedProduct = { id: 2, sku: 'MUG', inventory: 9 }
const JAR: StockedProduct = { id: 3, sku: 'JAR', inventory: 20, detail: { variantsList: [variant(31, 'JAR', 20)] } }
const SET: StockedProduct = { id: 4, sku: 'SET', inventory: 3, detail: { variantsList: [] }, components: [{ productId: 1, sku: 'TEE-M', qty: 1 }, { productId: 2, sku: 'MUG', qty: 2 }] }
const BOX: StockedProduct = { id: 5, sku: 'BOX', inventory: 60, detail: { variantsList: [variant(51, 'BOX', 60)] }, components: [{ productId: 3, sku: 'JAR', qty: 2 }] }
const PRODUCTS = [TEE, MUG, JAR, SET, BOX]
const line = (productId: number, sku: string, qty: number, more = {}) => ({ productId, sku, qty, price: '10.00', ...more })

test('an order takes its lines’ units, one entry for each product or variant', () => {
  assert.deepEqual(orderItems([line(1, 'TEE-S', 2, { variantId: 11 }), line(1, 'TEE-M', 1, { variantId: 12 }), line(2, 'MUG', 3)], PRODUCTS),
    [{ productId: 1, variantId: 11, units: 2 }, { productId: 1, variantId: 12, units: 1 }, { productId: 2, units: 3 }])
  // A product with one variant and no choice to make: its line names no variant.
  assert.deepEqual(orderItems([line(3, 'JAR', 1)], PRODUCTS), [{ productId: 3, variantId: 31, units: 1 }])
  assert.deepEqual(orderItems([line(99, 'GONE', 1)], PRODUCTS), [])
})

test('a line on a plan takes a whole delivery, together with the same item bought once', () => {
  assert.deepEqual(orderItems([line(3, 'JAR', 2, { plan: { unitsPerDelivery: 3 } }), line(3, 'JAR', 1)], PRODUCTS), [{ productId: 3, variantId: 31, units: 7 }])
})

test('a kit made from its parts takes them; one with a stock count of its own leaves as a box', () => {
  assert.deepEqual([madeFromParts(SET), madeFromParts(BOX), madeFromParts(TEE)], [true, false, false])
  assert.deepEqual(orderItems([line(4, 'SET', 2), line(2, 'MUG', 1)], PRODUCTS), [{ productId: 1, variantId: 12, units: 2 }, { productId: 2, units: 5 }])
  assert.deepEqual(orderItems([line(5, 'BOX', 1)], PRODUCTS), [{ productId: 5, variantId: 51, units: 1 }])
  assert.equal(kitUnits(SET, PRODUCTS), 4, '9 mugs make four pairs')
  assert.equal(kitUnits(SET, [TEE]), 0, 'a part that is gone makes none')
})

test('units leave from the order’s own location first, then from the one with the most', () => {
  const held = { oxford: 2, texas: 3, florida: 9 }
  assert.deepEqual(pickUnits(held, 'oxford', 2), { oxford: 2 })
  assert.deepEqual(pickUnits(held, 'oxford', 5), { oxford: 2, florida: 3 })
  assert.deepEqual(pickUnits(held, 'stockholm', 4), { florida: 4 }, 'a location that stocks none')
  assert.deepEqual(pickUnits(held, 'oxford', 20), { oxford: 2, florida: 9, texas: 3 }, 'a backorder takes what there is')
  assert.deepEqual(pickUnits({}, 'oxford', 1), {})
})

test('saving a product form keeps what orders took meanwhile, and the counts the merchant typed', () => {
  assert.deepEqual(savedCounts({ oxford: 5, texas: 8 }, { oxford: 5, texas: 2 }, { oxford: 3, texas: 1 }), { oxford: 3, texas: 8 })
  assert.deepEqual(savedCounts({ oxford: 4 }, undefined, undefined), { oxford: 4 }, 'a new variant')
})

test('what the browser kept is checked', () => {
  assert.equal(isWebOrderStock({ 'a:1': { channelId: 'x', taken: [{ productId: 1, units: 2, location: 'oxford' }] } }), true)
  for (const bad of [null, [], { 'a:1': null }, { 'a:1': { taken: 2 } }, { 'a:1': { taken: [null] } }, { 'a:1': { taken: [{ productId: 1, units: -2, location: 'oxford' }] } }]) {
    assert.equal(isWebOrderStock(bad), false)
  }
})
