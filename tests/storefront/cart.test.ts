import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MAX_QTY, addLine, boughtOnce, lineKey, lineProduct, pruneLines, quantityProblem, repriceLines, roomFor, stockProblems, unitsToSell, wholeQty } from '../../src/storefront/cart.ts'
import type { CartLine } from '../../src/storefront/cart.ts'
import { VITAHEAL_PLANS } from '../../src/storefront/vitahealDemo.ts'
import { linePlan } from '../../src/subscriptions/plans.ts'

const [threeMonth, monthly] = VITAHEAL_PLANS.map(linePlan)
const once: CartLine = { productId: 2005, name: 'Vitaheal Electrolytes', sku: 'VTH-ELE-LEM', price: '279.00', qty: 1 }
const onPlan = (plan: CartLine['plan'], price: string, qty = 1): CartLine => ({ ...once, price, qty, plan })

test('a cart saved before plans existed still reads: a line without a plan is bought once', () => {
  assert.equal(lineKey(once), '2005')
})

test('a quantity is a whole number from 1 to 99, and a blank or a word falls back', () => {
  assert.deepEqual([2.5, 3.7, 0, -4, 500, '6'].map((n) => wholeQty(n)), [2, 3, 1, 1, MAX_QTY, 6])
  assert.deepEqual(['', 'abc', null, undefined, NaN].map((n) => wholeQty(n, 4)), [4, 4, 4, 4, 4])
})

test('the same product bought once and on each plan are separate lines', () => {
  let lines = addLine([], once)
  lines = addLine(lines, onPlan(threeMonth, '585.90'))
  lines = addLine(lines, onPlan(monthly, '223.20'))
  assert.deepEqual(lines.map(lineKey), ['2005', '2005:plan-3-month', '2005:plan-monthly'])
  assert.deepEqual(lines.map((l) => l.price), ['279.00', '585.90', '223.20'])
})

test('adding the same line again raises its quantity and leaves the others alone', () => {
  let lines = addLine([once], onPlan(threeMonth, '585.90'))
  lines = addLine(lines, onPlan(threeMonth, '585.90', 2))
  assert.deepEqual(lines.map((l) => [lineKey(l), l.qty]), [['2005', 1], ['2005:plan-3-month', 3]])
})

test('a line never holds more than the cart allows, and never less than one', () => {
  assert.equal(addLine([{ ...once, qty: 98 }], { ...once, qty: 5 })[0]?.qty, MAX_QTY)
  assert.equal(addLine([], { ...once, qty: 0 })[0]?.qty, 1)
})

test('adding does not change the cart it was given', () => {
  const before = [once]
  addLine(before, once)
  assert.deepEqual(before, [{ ...once, qty: 1 }])
})

// ── Variants, vehicles and a store whose products changed ───────────────────

const tee = (variantId: number, variantTitle: string, qty = 1): CartLine => ({
  productId: 3001, name: 'Everyday Tee', sku: `NF-TEE-${variantId}`, price: '38.00', qty, variantId, variantTitle,
})

test('two sizes of one product are two lines, keyed product/variant', () => {
  let lines = addLine([], tee(300102, 'M / Black'))
  lines = addLine(lines, tee(300103, 'L / Black'))
  lines = addLine(lines, tee(300102, 'M / Black', 2))
  assert.deepEqual(lines.map((l) => [lineKey(l), l.qty]), [['3001/300102', 3], ['3001/300103', 1]])
})

test('a variant on a plan keys product/variant:plan', () => {
  assert.equal(lineKey({ ...once, variantId: 20052, plan: threeMonth }), '2005/20052:plan-3-month')
})

test('the vehicle a part was added for does not split a line, and a line for two vehicles names neither', () => {
  const pads: CartLine = { productId: 4001, name: 'Ceramic Brake Pads', sku: 'TQ-BRK-4471', price: '64.99', qty: 1, variantId: 400101, variantTitle: 'Front', vehicle: '2019 Ford F-150' }
  const same = addLine([pads], { ...pads })
  assert.deepEqual(same.map((l) => [lineKey(l), l.qty, l.vehicle]), [['4001/400101', 2, '2019 Ford F-150']])
  const lines = addLine([pads], { ...pads, vehicle: '2015 Honda Civic' })
  assert.deepEqual(lines.map((l) => [lineKey(l), l.qty, l.vehicle]), [['4001/400101', 2, undefined]])
  assert.equal('vehicle' in lines[0]!, false)
})

test('lines whose product the store no longer sells are taken out, and said', () => {
  const lines = [once, tee(300102, 'M / Black'), onPlan(threeMonth, '585.90')]
  const { kept, removed } = pruneLines(lines, [3001])
  assert.deepEqual(kept.map(lineKey), ['3001/300102'])
  assert.deepEqual(removed.map(lineKey), ['2005', '2005:plan-3-month'])
  assert.deepEqual(pruneLines(lines, new Set([2005, 3001])).removed, [])
})

test('a line finds its product by id, or by SKU when it was saved without one', () => {
  const products = [{ id: 2005, sku: 'VTH-ELE-LEM' }, { id: 92005, sku: 'VTH-ELE-LEM' }]
  assert.equal(lineProduct(products, { productId: 92005, sku: 'VTH-ELE-LEM' })?.id, 92005)
  assert.equal(lineProduct(products, { sku: 'VTH-ELE-LEM' })?.id, 2005)
  assert.equal(lineProduct(products, { productId: 1, sku: 'VTH-ELE-LEM' }), undefined)
})

// ── Prices that change under the cart (a trade buyer signs in, or out) ──────

test('re-pricing puts each line bought once at its product’s price now, or its variant’s, and leaves a plan line alone', () => {
  const lines = [once, tee(300102, 'M / Black', 2), onPlan(threeMonth, '585.90')]
  const products = [
    { id: 2005, price: '195.30', detail: { variantsList: [{ id: 20051, price: '195.30' }] } },
    { id: 3001, price: '26.60', detail: { variantsList: [{ id: 300102, price: '26.60' }, { id: 300103, price: '28.00' }] } },
  ]
  const repriced = repriceLines(lines, products)
  assert.deepEqual(repriced.map((l) => [lineKey(l), l.price, l.qty]), [['2005', '195.30', 1], ['3001/300102', '26.60', 2], ['2005:plan-3-month', '585.90', 1]])
  // The cart it was given is untouched, and a line already at today's price is the same line.
  assert.deepEqual(lines.map((l) => l.price), ['279.00', '38.00', '585.90'])
  assert.equal(repriceLines(repriced, products)[0], repriced[0])
})

test('a line whose product or variant is not in the list keeps the price it was added at', () => {
  const lines = [once, tee(300199, 'XL / Black')]
  const repriced = repriceLines(lines, [{ id: 3001, price: '26.60', detail: { variantsList: [{ id: 300102, price: '26.60' }] } }])
  assert.deepEqual(repriced, lines)
})

test('for a shopper offered no plan, a plan line is bought once at the price shown now, merging with the same line bought once', () => {
  const products = [{ id: 2005, price: '195.30', detail: { variantsList: [{ id: 20052, price: '210.00' }] } }]
  const lines = [onPlan(threeMonth, '585.90', 2), tee(300102, 'M / Black'), { ...once, qty: 98 }, { ...onPlan(monthly, '223.20'), variantId: 20052, variantTitle: 'Berry' }]
  const { lines: bought, dropped, cut } = boughtOnce(lines, products)
  // Two of the plan line join the 98 bought once, up to the most a line holds; the variant on a plan takes its variant's price.
  assert.deepEqual(bought.map((l) => [lineKey(l), l.price, l.qty]), [['2005', '195.30', MAX_QTY], ['3001/300102', '38.00', 1], ['2005/20052', '210.00', 1]])
  assert.ok(bought.every((l) => !('plan' in l)))
  assert.deepEqual(dropped, [])
  // What did not fit is named, with how many were asked for.
  assert.deepEqual(cut, [{ line: bought[0], asked: 100 }])
  // A plan line whose product is not in the list keeps its price; the cart it was given is untouched.
  assert.deepEqual(boughtOnce([onPlan(threeMonth, '585.90')], []).lines.map((l) => [lineKey(l), l.price]), [['2005', '585.90']])
  assert.equal(lines[0]!.plan, threeMonth)
  // Nothing on a plan: the same lines.
  assert.deepEqual(boughtOnce([once, tee(300102, 'M / Black')], products), { lines: [once, tee(300102, 'M / Black')], dropped: [], cut: [] })
})

test('a product sold only on a plan (a starter kit) is taken out, not bought once; one sold both ways is still bought once', () => {
  const kit: CartLine = { productId: 2009, name: 'Unwind Starter Kit', sku: 'VH-UNW-KIT', price: '69.99', qty: 1, plan: threeMonth }
  const products = [
    { id: 2009, price: '99.99', purchaseOption: 'subscription' },
    { id: 2005, price: '195.30', purchaseOption: 'both' },
  ]
  const { lines, dropped } = boughtOnce([kit, onPlan(threeMonth, '585.90')], products)
  assert.deepEqual(lines.map((l) => [lineKey(l), l.price]), [['2005', '195.30']])
  assert.deepEqual(dropped, [kit])
})


// ── How many of a product a cart may hold: what is in stock, and never more than 99 ──

const stocked = (units: number, extra: Partial<{ manageInventory: boolean; allowBackorder: boolean }> = {}) => ({ id: 1, manageInventory: true, allowBackorder: false, stock: { Reno: units }, ...extra })
/** The tee in two sizes: 5 of M, 40 of L. */
const TEE = { id: 3001, sku: 'NF-TEE', inventory: 45, detail: { options: [{}], variantsList: [{ ...stocked(5), id: 300102 }, { ...stocked(40), id: 300103 }] } }
const ELECTROLYTES = { id: 2005, sku: 'VTH-ELE-LEM', inventory: 8 }

test('what can be sold is the variant’s stock, else the product’s; a backorder or untracked stock has no limit', () => {
  assert.equal(unitsToSell(TEE, 300102), 5)
  assert.equal(unitsToSell(ELECTROLYTES), 8)
  assert.equal(unitsToSell({ ...ELECTROLYTES, inventory: 0 }), 0)
  assert.equal(unitsToSell({ ...TEE, detail: { ...TEE.detail, variantsList: [{ ...stocked(0, { allowBackorder: true }), id: 300102 }] } }, 300102), Infinity)
  assert.equal(unitsToSell({ ...ELECTROLYTES, detail: { options: [], variantsList: [stocked(0, { manageInventory: false })] } }), Infinity)
  assert.equal(unitsToSell(undefined), Infinity, 'a product the store no longer has is not a stock question')
})

test('there is room for what is in stock less what the cart holds, on a plan or not, and never past 99 of a line', () => {
  const lines = [tee(300102, 'M / Black', 2), { ...tee(300102, 'M / Black', 1), plan: threeMonth }, tee(300103, 'L / Black', 4)]
  assert.deepEqual(roomFor([], tee(300102, 'M / Black'), 5), { left: 5, why: 'Only 5 in stock.' })
  // One 3-month supply is three units.
  assert.deepEqual(roomFor(lines, tee(300102, 'M / Black'), 7), { left: 2, why: 'Only 7 in stock, 5 of them already in your cart.' })
  assert.deepEqual(roomFor([], onPlan(threeMonth, '585.90'), 8), { left: 2, why: 'Only 8 in stock.' }, 'two deliveries of three')
  assert.equal(roomFor([], onPlan(threeMonth, '585.90'), 2).left, 0)
  assert.deepEqual(roomFor([tee(300102, 'M / Black', 7)], tee(300102, 'M / Black'), 5), { left: 0, why: 'Only 5 in stock, all already in your cart.' })
  assert.equal(roomFor([once], once, 1).why, 'Only 1 in stock, already in your cart.')
  assert.deepEqual(roomFor([], tee(300102, 'M / Black'), 0), { left: 0, why: 'Out of stock.' })
  assert.deepEqual(roomFor([], once, Infinity), { left: 99, why: '99 is the most of one item.' })
  assert.deepEqual(roomFor([{ ...once, qty: 98 }], once, 400), { left: 1, why: '99 is the most of one item, and your cart has 98.' })
  // A plan's line has its own 99.
  assert.equal(roomFor([{ ...once, qty: 98 }], onPlan(threeMonth, '585.90'), 400).left, 99)
})

test('a typed quantity that cannot be ordered says why; a blank or 0 orders nothing', () => {
  const room = roomFor([], once, 400)
  const few = roomFor([], once, 5)
  assert.deepEqual(['', undefined, 0, 1, 99, '7'].map((typed) => quantityProblem(typed, room)), ['', '', '', '', '', ''])
  assert.equal(quantityProblem(150, room), '99 is the most of one item.')
  assert.equal(quantityProblem(6, few), 'Only 5 in stock.')
  assert.deepEqual([-3, 1.5, 'abc'].map((typed) => quantityProblem(typed, few)), Array(3).fill('Enter a whole number.'))
})

test('a cart that holds more than the stock says so on each line of it, and nothing else', () => {
  const products = [TEE, ELECTROLYTES]
  assert.deepEqual(stockProblems([tee(300102, 'M / Black', 5), { ...once, qty: 8 }], products), ['', ''])
  assert.deepEqual(stockProblems([tee(300102, 'M / Black', 6), tee(300103, 'L / Black', 6)], products), ['Only 5 in stock. You asked for 6.', ''])
  // Bought once and on a plan: the first delivery ships now too, so the two share the stock.
  assert.deepEqual(stockProblems([{ ...once, qty: 3 }, onPlan(threeMonth, '585.90', 2)], products), Array(2).fill('Only 8 in stock. You asked for 9.'))
  assert.deepEqual(stockProblems([{ ...once, qty: 2 }, onPlan(threeMonth, '585.90', 2)], products), ['', ''])
  assert.deepEqual(stockProblems([once], [{ ...ELECTROLYTES, inventory: 0 }]), ['Out of stock.'])
  assert.deepEqual(stockProblems([{ ...once, productId: 9999 }], products), [''])
})
