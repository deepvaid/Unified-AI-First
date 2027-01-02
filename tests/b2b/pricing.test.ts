import { test } from 'node:test'
import assert from 'node:assert/strict'
import { localMinuteKey, priceListIsFor, retailPriceFor, retailPriceOf, tradeDiscountFor, withTradePrices } from '../../src/b2b/pricing.ts'
import type { TradePriceList } from '../../src/b2b/pricing.ts'
import { CUSTOMER_GROUPS, WHOLESALE_GROUP } from '../../src/b2b/settings.ts'
import { lowestPrice } from '../../src/storefront/catalog.ts'

const STORE = { id: 'vitaheal-demo', name: 'Vitaheal (demo)' }
const TODAY = '2026-12-06'

/** An active 30% decrease for the Wholesale group on the store, with no dates. */
function list(changes: Partial<TradePriceList> = {}): TradePriceList {
  return {
    salesChannel: STORE.name, channelId: STORE.id, audienceAttribute: 'Customer Group', audienceOperator: 'Equal', audienceValue: 'Wholesale',
    startDate: '', endDate: '', adjustment: 'Decrease', percentage: 30, status: 'Active', ...changes,
  }
}

test('the wholesale group is one of the customer groups a price list can target', () => {
  assert.ok((CUSTOMER_GROUPS as readonly string[]).includes(WHOLESALE_GROUP))
})

test('a customer group gets the percentage of an active decrease that targets it on that store', () => {
  assert.equal(tradeDiscountFor([list()], STORE, 'Wholesale', TODAY), 30)
  assert.equal(tradeDiscountFor([list()], STORE, 'VIP', TODAY), 0)
  assert.equal(tradeDiscountFor([list()], STORE, null, TODAY), 0)
  assert.equal(tradeDiscountFor([], STORE, 'Wholesale', TODAY), 0)
})

test('a draft, an increase, another audience or the opposite operator gives nothing', () => {
  assert.equal(tradeDiscountFor([list({ status: 'Draft' })], STORE, 'Wholesale', TODAY), 0)
  assert.equal(tradeDiscountFor([list({ adjustment: 'Increase' })], STORE, 'Wholesale', TODAY), 0)
  assert.equal(tradeDiscountFor([list({ audienceAttribute: 'Contact Tags' })], STORE, 'Wholesale', TODAY), 0)
  assert.equal(tradeDiscountFor([list({ audienceOperator: 'Not Equal', audienceValue: 'VIP' })], STORE, 'Wholesale', TODAY), 0)
  assert.equal(tradeDiscountFor([list({ percentage: 0 })], STORE, 'Wholesale', TODAY), 0)
  assert.equal(tradeDiscountFor([list({ percentage: 120 })], STORE, 'Wholesale', TODAY), 0)
})

test('a price list outside its dates gives 0; its first and last day count', () => {
  const dated = list({ startDate: '2026-12-01', endDate: '2026-12-31' })
  assert.equal(tradeDiscountFor([dated], STORE, 'Wholesale', '2026-11-30'), 0)
  assert.equal(tradeDiscountFor([dated], STORE, 'Wholesale', '2026-12-01'), 30)
  assert.equal(tradeDiscountFor([dated], STORE, 'Wholesale', '2026-12-31'), 30)
  assert.equal(tradeDiscountFor([dated], STORE, 'Wholesale', '2027-01-01'), 0)
  assert.equal(tradeDiscountFor([list({ startDate: '2027-01-01' })], STORE, 'Wholesale', TODAY), 0, 'not started')
  assert.equal(tradeDiscountFor([list({ endDate: '2026-12-05' })], STORE, 'Wholesale', TODAY), 0, 'over')
  assert.equal(tradeDiscountFor([list({ startDate: '2026-01-01' })], STORE, 'Wholesale', `${TODAY}T10:00:00Z`), 30, 'a timestamp is read to the minute')
})

test('a price list starts and ends at its times on those days; without a time, at the first and last minute', () => {
  const evening = list({ startDate: TODAY, startTime: '18:00' })
  assert.equal(tradeDiscountFor([evening], STORE, 'Wholesale', `${TODAY}T10:00`), 0, 'not yet at ten')
  assert.equal(tradeDiscountFor([evening], STORE, 'Wholesale', `${TODAY}T18:00`), 30)
  const morning = list({ endDate: TODAY, endTime: '09:00' })
  assert.equal(tradeDiscountFor([morning], STORE, 'Wholesale', `${TODAY}T09:00`), 30)
  assert.equal(tradeDiscountFor([morning], STORE, 'Wholesale', `${TODAY}T14:30`), 0, 'over by the afternoon')
  assert.equal(tradeDiscountFor([list({ startDate: TODAY, startTime: '', endDate: TODAY, endTime: '' })], STORE, 'Wholesale', `${TODAY}T23:59`), 30)
  assert.equal(localMinuteKey(new Date(2026, 11, 6, 9, 5).getTime()), '2026-12-06T09:05')
})

test('of the price lists that fit, the lowest price wins', () => {
  const lists = [list({ status: 'Draft', percentage: 50 }), list({ percentage: 20 }), list({ percentage: 30 })]
  assert.equal(tradeDiscountFor(lists, STORE, 'Wholesale', TODAY), 30)
})

test('a price list is a store\'s by the store\'s id where it names one, else by the sales channel\'s name', () => {
  assert.equal(priceListIsFor(list(), STORE), true)
  // A copy of the theme on another store, renamed like the first: the id decides.
  assert.equal(priceListIsFor(list({ channelId: 'test-garage' }), STORE), false)
  // A list made on the price list form names its sales channel only.
  assert.equal(priceListIsFor(list({ channelId: undefined }), STORE), true)
  assert.equal(priceListIsFor(list({ channelId: undefined, salesChannel: 'Online Store' }), STORE), false)
  assert.equal(tradeDiscountFor([list({ channelId: 'test-garage' })], STORE, 'Wholesale', TODAY), 0)
  assert.equal(tradeDiscountFor([list({ channelId: undefined, salesChannel: 'Online Store' })], STORE, 'Wholesale', TODAY), 0)
})

const electrolytes = {
  id: 2005,
  name: 'Vitaheal Electrolytes',
  publishStatus: 'Published',
  price: '27.99',
  compareAtPrice: '',
  detail: {
    options: [{ name: 'Flavour', values: ['Lemon & Ginger', 'Starter Pack'] }],
    variantsList: [
      { id: 20051, title: 'Lemon & Ginger', price: '27.99' },
      { id: 20053, title: 'Starter Pack', price: '49.99', compareAtPrice: '55.98' },
    ],
  },
}

test('a trade-priced product costs pct less on its own price and every variant, rounded to the cent, and keeps the usual price', () => {
  const trade = withTradePrices(electrolytes, 30)
  // 27.99 × 0.7 = 19.593, 49.99 × 0.7 = 34.993.
  assert.equal(trade.price, '19.59')
  assert.equal(retailPriceOf(trade), '27.99')
  assert.deepEqual(trade.detail.variantsList.map((v) => [v.price, retailPriceOf(v)]), [['19.59', '27.99'], ['34.99', '49.99']])
  assert.equal(lowestPrice(trade), '19.59')
  // Everything else is as it was, and the product it came from is untouched.
  assert.equal(trade.detail.variantsList[1]!.compareAtPrice, '55.98')
  assert.deepEqual([trade.id, trade.name, trade.detail.options], [electrolytes.id, electrolytes.name, electrolytes.detail.options])
  assert.equal(electrolytes.price, '27.99')
  assert.equal(electrolytes.detail.variantsList[0]!.price, '27.99')
  assert.equal(retailPriceOf(electrolytes), null)
})

test('half a cent rounds up, as a plan\'s discount does, and a currency without cents rounds to whole units', () => {
  assert.equal(withTradePrices({ price: '0.50' }, 25).price, '0.38')
  assert.equal(withTradePrices({ price: '10.00' }, 12.5).price, '8.75')
  assert.equal(withTradePrices({ price: '1290' }, 30, 'JPY').price, '903')
  assert.equal(withTradePrices({ price: 'on request' }, 30).price, 'on request')
})

test('at 0 percent the product is returned unchanged', () => {
  assert.equal(withTradePrices(electrolytes, 0), electrolytes)
  assert.equal(withTradePrices(electrolytes, -5), electrolytes)
  assert.equal(withTradePrices(electrolytes, Number.NaN), electrolytes)
})

test('the usual price behind a shown price is that of whichever of the product and its variants sells at it', () => {
  const trade = withTradePrices(electrolytes, 30)
  // A card shows the lowest variant's price ("19.59"); a page a chosen variant's, or the product's own.
  assert.equal(retailPriceFor(trade, lowestPrice(trade)), '27.99')
  assert.equal(retailPriceFor(trade, trade.detail.variantsList[1]!.price), '49.99')
  assert.equal(retailPriceFor(trade, trade.price), '27.99')
  // Written another way, it is still the same price.
  assert.equal(retailPriceFor(withTradePrices({ price: '28.00' }, 50), '14'), '28.00')
  // Not trade-priced, or a price nothing sells at: nothing to strike through.
  assert.equal(retailPriceFor(electrolytes, electrolytes.price), null)
  assert.equal(retailPriceFor(trade, '1.00'), null)
})

