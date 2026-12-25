// The shop's own products a recommendation engine would show (src/davinci/engineProducts.ts).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { engineProducts, type EngineOrder } from '../../src/davinci/engineProducts.ts'

const TODAY = '2026-12-25'
const PRODUCTS = ['Scooter', 'Helmet', 'Light', 'Lock', 'Gloves', 'Bell']
const order = (date: string, ...lines: [string, number][]): EngineOrder => ({ date, lineItems: lines.map(([product, qty]) => ({ product, qty })) })
const ORDERS = [
  order('2026-12-20', ['Helmet', 2], ['Light', 1]),
  order('2026-12-10', ['Helmet', 1], ['Light', 1], ['Lock', 1]),
  order('2026-12-05', ['Lock', 1]),
  order('2026-11-10', ['Lock', 5], ['Scooter', 4]),
  order('2026-12-24', ['Another shop’s tea', 50]),
]

test('best sellers are counted from the last 30 days, and only products the shop lists', () => {
  assert.deepEqual(engineProducts('popular', PRODUCTS, ORDERS, TODAY).names, ['Helmet', 'Light', 'Lock'])
})

test('an engine that follows the shopper shows what a first-time visitor falls back to', () => {
  for (const engine of ['personalized', 'recent']) assert.deepEqual(engineProducts(engine, PRODUCTS, ORDERS, TODAY), engineProducts('popular', PRODUCTS, ORDERS, TODAY))
})

test('the newest products are the last added, latest first', () => {
  assert.deepEqual(engineProducts('newest', PRODUCTS, ORDERS, TODAY).names, ['Bell', 'Gloves', 'Lock', 'Light'])
})

test('trending is what sells more than in the 30 days before', () => {
  assert.deepEqual(engineProducts('trending', PRODUCTS, ORDERS, TODAY).names, ['Helmet', 'Light'])
})

test('bought together is what shared an order with the best seller', () => {
  assert.deepEqual(engineProducts('fbt', PRODUCTS, ORDERS, TODAY), { names: ['Light', 'Lock'], beside: 'Helmet' })
})

test('a shop with no orders has nothing to show', () => {
  assert.deepEqual(engineProducts('fbt', PRODUCTS, [], TODAY).names, [])
  assert.deepEqual(engineProducts('popular', PRODUCTS, [], TODAY).names, [])
})

test('two colors of one product are shown once, and a product is not bought with itself', () => {
  const line = (product: string, qty = 1) => ({ product, qty })
  const orders = [1, 2, 3].map(() => ({ date: '2026-12-20', lineItems: [line('Halocap Urban Helmet - Sand', 2), line('Halocap Urban Helmet - Black'), line('Front Light')] }))
  const names = ['Halocap Urban Helmet - Sand', 'Halocap Urban Helmet - Black', 'Front Light']
  assert.deepEqual(engineProducts('fbt', names, orders, '2026-12-25').names, ['Front Light'])
  assert.equal(engineProducts('popular', names, orders, '2026-12-25').names.length, 2)
  assert.deepEqual(engineProducts('newest', names, orders, '2026-12-25').names, ['Front Light', 'Halocap Urban Helmet - Black'])
})
