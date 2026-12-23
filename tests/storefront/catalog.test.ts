import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  amountProblem, catalogFor, channelIdsFor, hasPriceRange, isAvailable, kitSellNotes, lowestPrice, sellNotes, storesWithOwnCatalogue,
  totalStock, unitsProblem, variantProblem, withPrimaryCollection,
} from '../../src/storefront/catalog.ts'
import { currencyAffix, formatStorePrice } from '../../src/storefront/price.ts'
import { money } from '../../src/maropay/money.ts'

const shared = (name: string, publishStatus = 'Published') => ({ name, publishStatus, price: '10.00' })
const owned = (name: string, channelIds: string[], publishStatus = 'Published') => ({ ...shared(name, publishStatus), channelIds })

const products = [shared('Kettle'), shared('Draft lamp', 'Draft'), owned('Unwind', ['vitaheal-demo']), owned('Collagen+', ['vitaheal-demo'])]
const names = (list: { name: string }[]) => list.map((p) => p.name)

test('a store with assigned products sells only those', () => {
  assert.deepEqual(names(catalogFor(products, 'vitaheal-demo')), ['Unwind', 'Collagen+'])
})

test('a store with none sells the shared catalogue, never another store\'s products', () => {
  assert.deepEqual(names(catalogFor(products, 'neelam-store')), ['Kettle'])
})

test('drafts are never listed', () => {
  const list = [...products, owned('Unreleased', ['vitaheal-demo'], 'Draft')]
  assert.deepEqual(names(catalogFor(list, 'vitaheal-demo')), ['Unwind', 'Collagen+'])
})

test('a product hidden from the storefront (a refill only renewals send) is never listed; the store still has it', () => {
  const refill = { ...owned('Unwind Refill', ['vitaheal-demo']), hiddenFromStorefront: true }
  assert.deepEqual(names(catalogFor([...products, refill], 'vitaheal-demo')), ['Unwind', 'Collagen+'])
  // A store whose only products are hidden sells nothing, and never borrows the shared catalogue.
  assert.deepEqual(catalogFor([shared('Kettle'), { ...owned('Refill', ['new-store']), hiddenFromStorefront: true }], 'new-store'), [])
})

test('a store whose only assigned product is a draft does not fall back to the shared catalogue', () => {
  assert.deepEqual(catalogFor([shared('Kettle'), owned('Unreleased', ['new-store'], 'Draft')], 'new-store'), [])
})

test('without assignments every store gets the same list as before', () => {
  const legacy = [shared('Kettle'), shared('Mug'), shared('Draft lamp', 'Draft')]
  assert.deepEqual(names(catalogFor(legacy, 'any-store')), ['Kettle', 'Mug'])
})

test('"From" shows only when variant prices differ', () => {
  const variants = (...prices: string[]) => ({ ...shared('x'), detail: { variantsList: prices.map((price) => ({ price })) } })
  assert.equal(hasPriceRange(variants('419.00', '399.00')), true)
  assert.equal(hasPriceRange(variants('279.00', '279.00')), false)
  assert.equal(hasPriceRange(shared('no variants')), false)
  assert.equal(lowestPrice(variants('419.00', '399.00')), '399.00')
  assert.equal(lowestPrice(shared('no variants')), '10.00')
})

test('a store without a locale formats prices as before', () => {
  assert.equal(formatStorePrice(money(9419, 'USD')), '$94.19')
  assert.equal(formatStorePrice(money(27900, 'USD')), '$279.00')
})

test('a Swedish store drops the decimals on whole amounts', () => {
  // Intl separates the amount and "kr" with a no-break space.
  assert.equal(formatStorePrice(money(39900, 'SEK'), 'sv-SE').replace(/\s/g, ' '), '399 kr')
  assert.equal(formatStorePrice(money(22320, 'SEK'), 'sv-SE').replace(/\s/g, ' '), '223,20 kr')
})

// ── Product form rules ───────────────────────────────────────────────────────

const STORES = [{ id: 'vitaheal-demo', name: 'Vitaheal (demo)' }]

test('the stores with their own catalogue are the ones products are assigned to', () => {
  assert.deepEqual(storesWithOwnCatalogue(products), ['vitaheal-demo'])
  assert.deepEqual(storesWithOwnCatalogue([shared('Kettle')]), [])
})

test('picking a store on the product form assigns the product to it; other channels assign nothing', () => {
  assert.deepEqual(channelIdsFor(['Online Store', 'Vitaheal (demo)'], STORES), ['vitaheal-demo'])
  assert.deepEqual(channelIdsFor(['Online Store', 'POS'], STORES), [])
})

test('a product added to a store shows up there and nowhere else', () => {
  const added = owned('Magnesium', channelIdsFor(['Vitaheal (demo)'], STORES))
  const list = [...products, added]
  assert.deepEqual(names(catalogFor(list, 'vitaheal-demo')), ['Unwind', 'Collagen+', 'Magnesium'])
  assert.deepEqual(names(catalogFor(list, 'neelam-store')), ['Kettle'])
})

const variant = (stock: Record<string, number>, manageInventory = true, allowBackorder = false) => ({ manageInventory, allowBackorder, stock })

test('stock is counted under every location name, so an edit never zeroes it', () => {
  // The seed keeps stock under "Oxford Warehouse"; the form once looked for "Oxford warehouse" and found none.
  assert.equal(totalStock([variant({ 'Oxford Warehouse': 140 }), variant({ Testing: 6, 'Oxford Warehouse': 90 })]), 236)
})

test('a variant whose stock is not tracked adds nothing to the count', () => {
  assert.equal(totalStock([variant({ Testing: 50 }, false), variant({ Testing: 4 })]), 4)
})

test('a product is available with stock, without stock tracking, or on backorder; otherwise it is sold out', () => {
  assert.equal(isAvailable({ inventory: 3 }), true)
  assert.equal(isAvailable({ inventory: 0 }), false)
  assert.equal(isAvailable({ inventory: 0, detail: { variantsList: [variant({})] } }), false)
  assert.equal(isAvailable({ inventory: 0, detail: { variantsList: [variant({}, false)] } }), true)
  assert.equal(isAvailable({ inventory: 0, detail: { variantsList: [variant({}, true, true)] } }), true)
})

test('a new leading collection keeps the product in its other collections', () => {
  assert.deepEqual(withPrimaryCollection(['Hydrate', 'Sport', 'Subscription'], 'Sport'), ['Sport', 'Hydrate', 'Subscription'])
  assert.deepEqual(withPrimaryCollection(['Hydrate', 'Sport'], 'Sleep'), ['Sleep', 'Hydrate', 'Sport'])
  assert.deepEqual(withPrimaryCollection(['Hydrate', 'Sport'], ''), ['Hydrate', 'Sport'])
})

test('a price field shows the store\'s currency where its locale puts it', () => {
  assert.deepEqual(currencyAffix('SEK', 'sv-SE'), { suffix: 'kr' })
  assert.deepEqual(currencyAffix(), { prefix: '$' })
})

const formVariant = (over: Partial<Parameters<typeof variantProblem>[0]> = {}) =>
  ({ price: '12.00', costPrice: '4.50', manageInventory: true, allowBackorder: false, stock: { Warehouse: 5 }, ...over })

test('a price or cost is 0 or more, or still empty', () => {
  for (const fine of ['', '0', '12', '12.50', null, undefined]) assert.equal(amountProblem(fine, 'price'), null)
  assert.equal(amountProblem('-12', 'price'), 'Enter a price of 0 or more')
  assert.equal(amountProblem('-0.01', 'cost'), 'Enter a cost of 0 or more')
  assert.equal(amountProblem('twelve', 'price'), 'Enter a price of 0 or more')
})

test('stock is a whole number, 0 or more, sold on backorder or not; stock that is not tracked is not asked', () => {
  for (const fine of ['', 0, 4, '4']) assert.equal(unitsProblem(fine), null)
  for (const wrong of [-4, '-1', 1.5]) assert.equal(unitsProblem(wrong), 'Enter a whole number, 0 or more')
  assert.equal(variantProblem(formVariant()), null)
  assert.equal(variantProblem(formVariant({ price: '-12' })), 'Enter a price of 0 or more')
  assert.equal(variantProblem(formVariant({ costPrice: '-1' })), 'Enter a cost of 0 or more')
  assert.equal(variantProblem(formVariant({ stock: { Warehouse: 5, Shop: -4 } })), 'Enter a whole number, 0 or more')
  assert.equal(variantProblem(formVariant({ stock: { Warehouse: -4 }, allowBackorder: true })), 'Enter a whole number, 0 or more')
  assert.equal(variantProblem(formVariant({ stock: { Warehouse: -4 }, manageInventory: false })), null)
})

test('publishing says what a shopper would trip over: no variants, no price, no stock', () => {
  assert.deepEqual(sellNotes([formVariant()]), [])
  assert.deepEqual(sellNotes([]), ['There are no variants yet, so shoppers can’t buy this product.'])
  assert.deepEqual(sellNotes([formVariant({ price: '' })]), ['There is no price yet.'])
  assert.deepEqual(sellNotes([formVariant(), formVariant({ price: '0' })]), ['Some variants have no price yet.'])
  assert.deepEqual(sellNotes([formVariant({ stock: {} })]), ['There is no stock, so shoppers will see this product as sold out.'])
  assert.deepEqual(sellNotes([formVariant({ stock: {}, allowBackorder: true })]), [])
})

test('a kit says so when it is empty, has no price or cannot be made from stock', () => {
  assert.deepEqual(kitSellNotes({ components: 2, price: 30, units: 4 }), [])
  assert.deepEqual(kitSellNotes({ components: 0, price: 0, units: 0 }), ['There are no products in this kit yet, so shoppers can’t buy it.'])
  assert.deepEqual(kitSellNotes({ components: 1, price: 0, units: 0 }), [
    'There is no price yet.', 'There isn’t enough stock to make one, so shoppers will see this kit as sold out.',
  ])
})
