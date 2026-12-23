import assert from 'node:assert/strict'
import { test } from 'node:test'
import { notBuyable } from '../../src/storefront/catalog.ts'

const variant = (price: string, units: number, over = {}) => ({ price, manageInventory: true, allowBackorder: false, stock: { Main: units }, ...over })
const detail = (...variantsList: ReturnType<typeof variant>[]) => ({ hasVariants: true, variantsList })

test('says why no shopper could buy a product, and nothing when one could', () => {
  assert.equal(notBuyable({ price: '10.00', inventory: 4 }), null)
  assert.equal(notBuyable({ price: '10.00', inventory: 0 }), 'no stock')
  assert.equal(notBuyable({ price: '', inventory: 4 }), 'no price')
  assert.equal(notBuyable({ price: '10.00', inventory: 4, detail: detail() }), 'no variants')
  // One variant that can be bought is enough; the one with stock has no price here.
  assert.equal(notBuyable({ price: '10.00', inventory: 4, detail: detail(variant('', 4), variant('9.00', 0)) }), 'no stock')
  assert.equal(notBuyable({ price: '10.00', inventory: 4, detail: detail(variant('', 4), variant('9.00', 1)) }), null)
  assert.equal(notBuyable({ price: '10.00', inventory: 0, detail: detail(variant('9.00', 0, { allowBackorder: true })) }), null)
})

test('a kit needs products in it', () => {
  assert.equal(notBuyable({ price: '10.00', inventory: 4, type: 'kit', components: [] }), 'no products in the kit')
  assert.equal(notBuyable({ price: '10.00', inventory: 0, type: 'kit', components: [{}] }), 'no stock')
  assert.equal(notBuyable({ price: '10.00', inventory: 2, type: 'kit', components: [{}] }), null)
})
