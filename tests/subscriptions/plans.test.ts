import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fromDecimal, money, toDecimal } from '../../src/maropay/money.ts'
import { formatStorePrice } from '../../src/storefront/price.ts'
import {
  VITAHEAL_CHANNEL_ID, VITAHEAL_CLEAR_FOCUS_REFILL_ID, VITAHEAL_PLANS, VITAHEAL_STARTER_KIT_ID, VITAHEAL_UNWIND_REFILL_ID, vitahealProducts,
} from '../../src/storefront/vitahealDemo.ts'
import {
  ONE_TIME, cancelTermsText, defaultOptionId, deliverySummary, fullPricePerDelivery, intervalLabel, linePlan, minimumText, nextChargeDate,
  planErrors, planForProduct, plansForProduct, pricePerDelivery, purchaseOptions, recurringCharges, renewalStep, renewsAsLine, roundForDisplay,
  unitPriceOf,
} from '../../src/subscriptions/plans.ts'
import type { PlanInput, SubscriptionPlan } from '../../src/subscriptions/plans.ts'

const sek = (value: string) => fromDecimal(value, 'SEK')
const shown = (value: string) => formatStorePrice(roundForDisplay(sek(value)), 'sv-SE').replace(/\s/g, ' ')

const [THREE_MONTH, MONTHLY] = VITAHEAL_PLANS as [SubscriptionPlan, SubscriptionPlan]
const ELECTROLYTES = 2005
const NASAL_STRIPS = 2004

// ── The build prompt's test cases (S7): Electrolytes at 279 kr ───────────────

test('Electrolytes monthly is 223,20 kr per delivery', () => {
  assert.equal(toDecimal(pricePerDelivery(sek('279.00'), MONTHLY)), '223.20')
})

test('Electrolytes as a 3-month supply is 3 × 195,30 = 585,90 kr per delivery', () => {
  assert.equal(toDecimal(pricePerDelivery(sek('279.00'), { discountPct: 30, unitsPerDelivery: 1 })), '195.30')
  assert.equal(toDecimal(pricePerDelivery(sek('279.00'), THREE_MONTH)), '585.90')
})

test('kronor are shown without decimals: 223 kr and 586 kr', () => {
  assert.equal(shown('223.20'), '223 kr')
  assert.equal(shown('585.90'), '586 kr')
})

// ── Price ────────────────────────────────────────────────────────────────────

test('the discount is rounded on one unit, then multiplied, so a delivery is a whole number of unit prices', () => {
  // 99,95 at 15% off is 84,9575: 84,96 a unit, so 254,88 for three. Rounding the total instead would give 254,87.
  assert.equal(toDecimal(pricePerDelivery(sek('99.95'), { discountPct: 15, unitsPerDelivery: 3 })), '254.88')
})

test('a plan with no discount costs the unit price times its units', () => {
  assert.deepEqual(pricePerDelivery(sek('279.00'), { discountPct: 0, unitsPerDelivery: 2 }), sek('558.00'))
  assert.deepEqual(fullPricePerDelivery(sek('279.00'), THREE_MONTH), sek('837.00'))
})

test('only the display is rounded, and only for a currency shops write whole', () => {
  assert.deepEqual(roundForDisplay(sek('585.90')), sek('586.00'))
  assert.deepEqual(roundForDisplay(sek('223.50')), sek('224.00'))
  assert.deepEqual(roundForDisplay(money(22320, 'USD')), money(22320, 'USD'))
})

// ── Wording ──────────────────────────────────────────────────────────────────

test('intervals and deliveries read as a shopper would say them', () => {
  assert.equal(intervalLabel(MONTHLY), 'every month')
  assert.equal(intervalLabel(THREE_MONTH), 'every 3 months')
  assert.equal(intervalLabel({ intervalCount: 2, intervalUnit: 'week' }), 'every 2 weeks')
  assert.equal(deliverySummary(THREE_MONTH), '3 units every 3 months')
  assert.equal(deliverySummary(MONTHLY), '1 unit every month')
})

test('the cancel terms are the store’s wording while a plan is active, and nothing without one', () => {
  const anyTime = 'You can skip a delivery, pause or cancel at any time from your account page, before the next charge date.'
  assert.equal(cancelTermsText([MONTHLY]), anyTime)
  assert.equal(cancelTermsText([{ ...THREE_MONTH, status: 'Paused' }, MONTHLY]), anyTime)
  assert.equal(cancelTermsText(VITAHEAL_PLANS.map((p) => ({ ...p, status: 'Paused' as const }))), '')
  assert.equal(cancelTermsText([]), '')
})

test('a plan with a minimum number of orders says when cancelling opens on it', () => {
  // The store's two plans: monthly cancels any time, the 3-month supply after its third delivery.
  // The first sentence promises no cancelling at any time: it would read as true of the 3-month supply too.
  assert.equal(cancelTermsText(VITAHEAL_PLANS),
    'You can skip a delivery or pause at any time from your account page, before the next charge date. On the 3-month supply, you can cancel any time after your third delivery. On every other plan, you can cancel at any time.')
  // Every active plan with a minimum: the first sentence no longer promises cancelling at any time.
  assert.equal(cancelTermsText([THREE_MONTH, { ...MONTHLY, status: 'Paused' }]),
    'You can skip a delivery or pause at any time from your account page, before the next charge date. On the 3-month supply, you can cancel any time after your third delivery.')
  // A minimum of one is no minimum: the first order is always placed.
  assert.equal(cancelTermsText([{ ...THREE_MONTH, minOrders: 1 }]), 'You can skip a delivery, pause or cancel at any time from your account page, before the next charge date.')
})

// ── Dates ────────────────────────────────────────────────────────────────────

test('the next charge is one interval after the checkout', () => {
  assert.equal(nextChargeDate('2026-11-17', MONTHLY), '2026-12-17')
  assert.equal(nextChargeDate('2026-11-17T09:30:00Z', THREE_MONTH), '2027-02-17')
  assert.equal(nextChargeDate('2026-11-17', { intervalCount: 2, intervalUnit: 'week' }), '2026-12-01')
})

test('a charge on a day the next month lacks lands on that month\'s last day', () => {
  assert.equal(nextChargeDate('2027-01-31', MONTHLY), '2027-02-28')
  assert.equal(nextChargeDate('2028-01-31', MONTHLY), '2028-02-29')
  assert.equal(nextChargeDate('2026-11-30', THREE_MONTH), '2027-02-28')
})

// ── What a shopper is offered ────────────────────────────────────────────────

test('a product on plans is offered them with the preselected one first, then buying once', () => {
  const options = purchaseOptions(sek('279.00'), plansForProduct([MONTHLY, THREE_MONTH], VITAHEAL_CHANNEL_ID, ELECTROLYTES))
  assert.deepEqual(options.map((o) => o.name), ['3-month supply', 'Monthly subscription', 'One-time purchase'])
  assert.deepEqual(options.map((o) => toDecimal(o.price)), ['585.90', '223.20', '279.00'])
  assert.deepEqual(options.map((o) => o.compareAt && toDecimal(o.compareAt)), ['837.00', '279.00', null])
  assert.equal(defaultOptionId(options), THREE_MONTH.id)
})

test('a product on no plan, or in another store, is only sold once', () => {
  assert.deepEqual(plansForProduct(VITAHEAL_PLANS, VITAHEAL_CHANNEL_ID, NASAL_STRIPS), [])
  assert.deepEqual(plansForProduct(VITAHEAL_PLANS, 'neelam-store', ELECTROLYTES), [])
  const options = purchaseOptions(sek('199.00'), [])
  assert.deepEqual(options.map((o) => o.id), [ONE_TIME])
  assert.equal(defaultOptionId(options), ONE_TIME)
})

test('a paused plan is not offered, and without a preselected plan buying once is chosen', () => {
  const plans = [{ ...THREE_MONTH, status: 'Paused' as const }, MONTHLY]
  const offered = plansForProduct(plans, VITAHEAL_CHANNEL_ID, ELECTROLYTES)
  assert.deepEqual(offered.map((p) => p.id), [MONTHLY.id])
  assert.equal(defaultOptionId(purchaseOptions(sek('279.00'), offered)), ONE_TIME)
})

test('every option is priced from the chosen variant: Electrolytes in Lemon & Ginger, or the Starter Pack', () => {
  const usd = (value: string) => fromDecimal(value, 'USD')
  const electrolytes = vitahealProducts().find((p) => p.id === ELECTROLYTES)!
  const variants = electrolytes.detail!.variantsList
  const [lemon, , starter] = variants as [typeof variants[number], unknown, typeof variants[number]]
  const unitOf = (id: number) => {
    const variant = variants.find((v) => v.id === id)
    return variant ? usd(variant.price) : null
  }
  const plans = plansForProduct(VITAHEAL_PLANS, VITAHEAL_CHANNEL_ID, ELECTROLYTES)
  // 3 × (27.99 less 30%) and 27.99 less 20%; then buying once.
  assert.deepEqual(purchaseOptions(usd(lemon.price), plans, unitOf).map((o) => toDecimal(o.price)), ['58.77', '22.39', '27.99'])
  assert.deepEqual(purchaseOptions(usd(starter.price), plans, unitOf).map((o) => toDecimal(o.price)), ['104.97', '39.99', '49.99'])
  assert.deepEqual(purchaseOptions(usd(starter.price), plans, unitOf).map((o) => o.compareAt && toDecimal(o.compareAt)), ['149.97', '49.99', null])
})

test('a change of plan is priced from the variant the subscriber holds, not the cheapest one', () => {
  const electrolytes = vitahealProducts().find((p) => p.id === ELECTROLYTES)!
  const starter = electrolytes.detail!.variantsList.find((v) => v.title.startsWith('Starter'))!
  // The Starter Pack on the 3-month supply is 3 × (49.99 less 30%), not 3 × (27.99 less 30%) = 58.77.
  assert.equal(toDecimal(pricePerDelivery(unitPriceOf(electrolytes, starter.id, 'USD')!, THREE_MONTH)), '104.97')
  assert.equal(toDecimal(pricePerDelivery(unitPriceOf(electrolytes, starter.id, 'USD')!, MONTHLY)), '39.99')
  // No variant held, or one the product no longer has: its lowest price, as before.
  assert.equal(toDecimal(unitPriceOf(electrolytes, undefined, 'USD')!), '27.99')
  assert.equal(toDecimal(unitPriceOf(electrolytes, -1, 'USD')!), '27.99')
})

test('a plan tied to one variant is priced from that variant, whatever the shopper chose; the others follow the choice', () => {
  const usd = (value: string) => fromDecimal(value, 'USD')
  const variants = vitahealProducts().find((p) => p.id === ELECTROLYTES)!.detail!.variantsList
  const starter = variants.find((v) => v.title.startsWith('Starter'))!
  const unitOf = (id: number) => {
    const variant = variants.find((v) => v.id === id)
    return variant ? usd(variant.price) : null
  }
  const tied = { ...MONTHLY, variantId: starter.id }
  assert.deepEqual(purchaseOptions(usd('27.99'), [THREE_MONTH, tied], unitOf).map((o) => toDecimal(o.price)), ['58.77', '39.99', '27.99'])
  // A variant the product does not have: the plan follows the choice, as an untied one does.
  assert.deepEqual(purchaseOptions(usd('27.99'), [{ ...MONTHLY, variantId: 1 }], unitOf).map((o) => toDecimal(o.price)), ['22.39', '27.99'])
  // Without a way to price a variant, a tied plan follows the choice too.
  assert.deepEqual(purchaseOptions(usd('27.99'), [tied]).map((o) => toDecimal(o.price)), ['22.39', '27.99'])
})

// ── Cart and order lines ─────────────────────────────────────────────────────

test('a line keeps the plan as it was chosen, without the fields an order does not need', () => {
  assert.deepEqual(linePlan(THREE_MONTH), {
    id: 'plan-3-month', name: '3-month supply', intervalCount: 3, intervalUnit: 'month', unitsPerDelivery: 3, freeShipping: true, discountPct: 30, minOrders: 3,
  })
  // No minimum and no renewal step: neither key is there.
  assert.deepEqual(linePlan(MONTHLY), {
    id: 'plan-monthly', name: 'Monthly subscription', intervalCount: 1, intervalUnit: 'month', unitsPerDelivery: 1, freeShipping: true, discountPct: 20,
  })
})

test('what is charged again is totalled per interval, and one-time lines are left out', () => {
  const total = (line: { price: string; qty: number }) => money(sek(line.price).amount * line.qty, 'SEK')
  const charges = recurringCharges([
    { price: '585.90', qty: 1, plan: linePlan(THREE_MONTH) },
    { price: '199.00', qty: 2 },
    { price: '223.20', qty: 2, plan: linePlan(MONTHLY) },
    { price: '1201.20', qty: 1, plan: linePlan(THREE_MONTH) },
  ], total)
  assert.deepEqual(charges, [
    { interval: 'every 3 months', amount: sek('1787.10') },
    { interval: 'every month', amount: sek('446.40') },
  ])
})

// ── Renewal rules: a starter kit first, then refills ─────────────────────────

const usd = (value: string) => fromDecimal(value, 'USD')
const products = vitahealProducts()
const productNamed = (name: string) => products.find((p) => p.name === name)!
const CLEAR_FOCUS = productNamed('Clear Focus').id

test('the kit is one unit of the 3-month supply; the plan’s other products are three', () => {
  const kitPlan = planForProduct(THREE_MONTH, VITAHEAL_STARTER_KIT_ID)
  assert.equal(kitPlan.unitsPerDelivery, 1)
  assert.equal(deliverySummary(kitPlan), '1 unit every 3 months')
  assert.equal(planForProduct(THREE_MONTH, CLEAR_FOCUS), THREE_MONTH)
  assert.equal(planForProduct(MONTHLY, VITAHEAL_STARTER_KIT_ID), MONTHLY)
  // What the product page offers: the kit at $99.99 less 30%, once.
  const offered = plansForProduct(VITAHEAL_PLANS, VITAHEAL_CHANNEL_ID, VITAHEAL_STARTER_KIT_ID)
  assert.deepEqual(offered.map((p) => [p.id, p.unitsPerDelivery]), [['plan-3-month', 1]])
  assert.equal(toDecimal(purchaseOptions(usd('99.99'), offered, undefined, 'subscription')[0]!.price), '69.99')
})

test('a line on the kit saves what renewals send: three Unwind refill bags at the plan’s price', () => {
  const plan = planForProduct(THREE_MONTH, VITAHEAL_STARTER_KIT_ID)
  const step = renewalStep(plan, VITAHEAL_STARTER_KIT_ID, products, 'USD')!
  // 3 × (39.99 less 30%) = 3 × 27.99.
  assert.deepEqual(step, { productId: VITAHEAL_UNWIND_REFILL_ID, variantId: VITAHEAL_UNWIND_REFILL_ID * 10 + 1, name: 'Unwind Refill', sku: 'VTH-UNW-RFL', qty: 3, price: '83.97' })
  const line = linePlan(plan, step)
  assert.deepEqual(line.renewsAs, step)
  assert.equal(line.minOrders, 3)
  // The shopper's pages say it with the price per delivery, as the store writes money.
  assert.equal(renewsAsLine(step, 'USD', (amount) => formatStorePrice(amount)), 'Renews as 3 × Unwind Refill, $83.97 per delivery')
  assert.equal(renewsAsLine(step, 'USD', (amount) => formatStorePrice(amount), 2), 'Renews as 6 × Unwind Refill, $167.94 per delivery')
  // The line's own copy: changing the step afterwards does not reach back.
  step.price = '0.00'
  assert.equal(line.renewsAs!.price, '83.97')
})

test('a plan with a minimum says it under the plan; a plan without one, or a minimum of one, says nothing', () => {
  assert.equal(minimumText(THREE_MONTH), '3 deliveries minimum, then cancel any time')
  assert.equal(minimumText(MONTHLY), '')
  assert.equal(minimumText({ minOrders: 1 }), '')
})

test('two product lines renew differently on the one shared plan; the others renew as themselves', () => {
  const focus = renewalStep(THREE_MONTH, CLEAR_FOCUS, products, 'USD')!
  assert.deepEqual([focus.productId, focus.name, focus.qty, focus.price], [VITAHEAL_CLEAR_FOCUS_REFILL_ID, 'Clear Focus Refill', 3, '81.87'])
  assert.equal('variantId' in focus, false)
  assert.equal(renewalStep(THREE_MONTH, ELECTROLYTES, products, 'USD'), undefined)
  assert.equal(renewalStep(MONTHLY, CLEAR_FOCUS, products, 'USD'), undefined)
  // A rule whose product is not there (another store's list): nothing is saved.
  assert.equal(renewalStep(THREE_MONTH, CLEAR_FOCUS, products.filter((p) => p.id !== VITAHEAL_CLEAR_FOCUS_REFILL_ID), 'USD'), undefined)
})

test('what is charged again is the renewal step’s price, not the first order’s', () => {
  const plan = planForProduct(THREE_MONTH, VITAHEAL_STARTER_KIT_ID)
  const kit = { price: '69.99', qty: 1, plan: linePlan(plan, renewalStep(plan, VITAHEAL_STARTER_KIT_ID, products, 'USD')) }
  const total = (line: { price: string; qty: number }) => money(usd(line.price).amount * line.qty, 'USD')
  assert.deepEqual(recurringCharges([kit], total), [{ interval: 'every 3 months', amount: usd('83.97') }])
  assert.deepEqual(recurringCharges([{ ...kit, qty: 2 }, { price: '58.77', qty: 1, plan: linePlan(THREE_MONTH) }], total), [
    { interval: 'every 3 months', amount: usd('226.71') },
  ])
})

// ── Purchase options per product ─────────────────────────────────────────────

test('a product sold only on a plan has no one-time option, and opens on its first plan', () => {
  const unpicked = [{ ...THREE_MONTH, isDefault: false }, MONTHLY]
  const options = purchaseOptions(usd('99.99'), unpicked, undefined, 'subscription')
  assert.deepEqual(options.map((o) => o.id), ['plan-3-month', 'plan-monthly'])
  assert.equal(defaultOptionId(options), 'plan-3-month')
  // With no plan to offer it has no option at all: it is never sold once, and the product page says it can't be bought.
  assert.deepEqual(purchaseOptions(usd('99.99'), [], undefined, 'subscription'), [])
  assert.deepEqual(purchaseOptions(usd('99.99'), unpicked).map((o) => o.id), ['plan-3-month', 'plan-monthly', ONE_TIME])
})

// ── Validation ───────────────────────────────────────────────────────────────

test('a seeded plan has nothing to fix, its renewal rules checked against the store’s products', () => {
  for (const { id: _id, channelId: _channelId, ...input } of VITAHEAL_PLANS) assert.deepEqual(planErrors(input, products), {})
})

test('a renewal rule must be for a product of the plan and send a product, and variant, the store has', () => {
  const { id: _id, channelId: _channelId, ...input } = THREE_MONTH
  const rule = input.renewals![0]!
  const withRule = (changes: Partial<typeof rule>) => ({ ...input, renewals: [{ ...rule, ...changes }] })
  assert.deepEqual(planErrors(withRule({ sourceProductId: 1 }), products), { renewals: 'A renewal rule is for a product this plan doesn’t sell.' })
  assert.deepEqual(planErrors(withRule({ renewsAs: { productId: 999, qty: 3 } }), products), { renewals: 'Pick the product each renewal sends.' })
  assert.deepEqual(planErrors(withRule({ renewsAs: { ...rule.renewsAs, variantId: 1 } }), products), { renewals: 'Pick one of that product’s variants.' })
  assert.deepEqual(planErrors(withRule({ renewsAs: { ...rule.renewsAs, qty: 0 } }), products), { renewals: 'Enter how many each renewal sends, from 1 to 12.' })
  assert.deepEqual(planErrors({ ...input, renewals: [rule, rule] }, products), { renewals: 'A product can renew in one way only.' })
  assert.deepEqual(planErrors({ ...input, minOrders: 0 }, products), { minOrders: 'Enter a whole number from 1 to 12.' })
})

test('a plan needs a name, sensible numbers and at least one product', () => {
  const input: PlanInput = {
    name: ' ', intervalCount: 0, intervalUnit: 'month', unitsPerDelivery: 1.5, discountPct: 120,
    freeShipping: false, benefits: [], productIds: [], isDefault: false, status: 'Active',
  }
  assert.deepEqual(Object.keys(planErrors(input)), ['name', 'intervalCount', 'unitsPerDelivery', 'discountPct', 'productIds'])
  assert.deepEqual(planErrors({ ...input, discountPct: Number.NaN, name: 'Weekly', intervalCount: 1, unitsPerDelivery: 1, productIds: [1] }), {
    discountPct: 'Enter a discount from 0 to 90.',
  })
})

// ── The seed ─────────────────────────────────────────────────────────────────

test('the demo store has the reference store\'s two plans, on the products of its Subscription collection', () => {
  const onPlans = vitahealProducts().filter((p) => p.collections.includes('Subscription')).map((p) => p.id)
  // The reference store's five, the three powders added on 2026-11-25 (Plant Protein, Daily Greens
  // and Creatine), and the Unwind starter kit (2026-12-07).
  assert.deepEqual(onPlans, [2001, 2002, 2003, 2005, 2006, 2009, 2010, 2014, 2017])
  assert.deepEqual(VITAHEAL_PLANS.map((p) => [p.name, deliverySummary(p), p.discountPct, p.freeShipping, p.isDefault, p.minOrders]), [
    ['3-month supply', '3 units every 3 months', 30, true, true, 3],
    ['Monthly subscription', '1 unit every month', 20, true, false, undefined],
  ])
  for (const plan of VITAHEAL_PLANS) {
    assert.equal(plan.channelId, VITAHEAL_CHANNEL_ID)
    assert.equal(plan.status, 'Active')
  }
  // The kit holds three months: only the 3-month supply sells it.
  assert.deepEqual(THREE_MONTH.productIds, onPlans)
  assert.deepEqual(MONTHLY.productIds, onPlans.filter((id) => id !== VITAHEAL_STARTER_KIT_ID))
  // Two product lines renew as their refills; a benefit no longer promises cancelling at any time on the plan with a minimum.
  assert.deepEqual(THREE_MONTH.renewals!.map((r) => [r.sourceProductId, r.renewsAs.productId, r.renewsAs.qty]), [
    [VITAHEAL_STARTER_KIT_ID, VITAHEAL_UNWIND_REFILL_ID, 3], [CLEAR_FOCUS, VITAHEAL_CLEAR_FOCUS_REFILL_ID, 3],
  ])
  assert.ok(!THREE_MONTH.benefits.some((b) => /cancel any ?time/i.test(b) && !/after/.test(b)), THREE_MONTH.benefits.join())
})
