// What orders and people hold back from sale, and what that leaves (src/commerce/reservations.ts).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { availableToHold, heldUnits } from '../../src/commerce/reservations.ts'
import type { StockedProduct } from '../../src/commerce/webOrderStock.ts'

const MUG: StockedProduct = { id: 1, sku: 'MUG', inventory: 9 }
const JAR: StockedProduct = { id: 2, sku: 'JAR', inventory: 20 }
const SET: StockedProduct = { id: 3, sku: 'SET', inventory: 0, components: [{ productId: 1, sku: 'MUG', qty: 2 }, { productId: 2, sku: 'JAR', qty: 1 }] }
const PRODUCTS = [MUG, JAR, SET]
const line = (productId: number, sku: string, qty: number, more = {}) => ({ productId, sku, qty, price: '10.00', ...more })

test('a sample order holds its lines at its own place, and they are still in the count', () => {
  assert.deepEqual(heldUnits([line(1, 'MUG', 2), line(1, 'MUG', 1)], PRODUCTS, 'oxford'), [{ productId: 1, units: 3, location: 'oxford', offCount: false }])
})

test('a delivery of three units holds three, and a kit made to order holds its parts', () => {
  assert.equal(heldUnits([line(2, 'JAR', 1, { plan: { unitsPerDelivery: 3 } })], PRODUCTS, 'oxford')[0]!.units, 3)
  assert.deepEqual(heldUnits([line(3, 'SET', 2)], PRODUCTS, 'oxford').map((held) => [held.productId, held.units]), [[1, 4], [2, 2]])
})

test('a store order holds what it took, in every place it took it from', () => {
  const taken = [{ productId: 1, units: 5, location: 'florida' }, { productId: 1, units: 2, location: 'soho' }]
  const held = heldUnits([line(1, 'MUG', 9)], PRODUCTS, 'florida', { taken })
  assert.deepEqual(held.map((h) => [h.location, h.units, h.offCount]), [['florida', 5, true], ['soho', 2, true]], 'the two it is owed are not held')
  assert.deepEqual(heldUnits([line(1, 'MUG', 1)], PRODUCTS, 'florida', { taken: [] }), [], 'nothing was there to take')
  assert.equal(heldUnits([line(1, 'MUG', 9)], PRODUCTS, 'florida', { taken, settled: true })[0]!.offCount, false, 'its units are back in the count')
})

test('what is left to hold is the count, less what is held and still in it', () => {
  assert.equal(availableToHold(10, []), 10)
  assert.equal(availableToHold(10, [{ qty: 3, offCount: true }, { qty: 4 }]), 6)
  assert.equal(availableToHold(2, [{ qty: 5 }]), 0, 'never below nothing')
})
