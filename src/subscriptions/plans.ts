// Subscription plans: what a plan is, what a delivery costs, how it reads, and
// when it is charged. Pure rules: no Vue, no Pinia, no `@/` imports, so
// `npm run test:subscriptions` runs them in Node.
//
// This is the plans half of subscriptions. Contracts, renewals, skipping and the
// subscriber's own page come later (docs/store-builder/bkm-build-prompt.md, S8).

import { exponentOf, fromDecimal, money, parseDecimal, toDecimal } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'
import { lowestPrice } from '../storefront/catalog.ts'
import type { CatalogProduct } from '../storefront/catalog.ts'

export type IntervalUnit = 'week' | 'month'
export type PlanStatus = 'Active' | 'Paused'

export interface SubscriptionPlan {
  id: string
  /** The store that sells it. */
  channelId: string
  name: string
  /** A delivery every `intervalCount` weeks or months. */
  intervalCount: number
  intervalUnit: IntervalUnit
  /** Units of the product in each delivery: a 3-month supply sends 3. */
  unitsPerDelivery: number
  /** Percent off the one-time unit price. */
  discountPct: number
  /** Shown as a badge. Shipping is free on every order until rates exist (S10). */
  freeShipping: boolean
  /** Short lines under the option on the product page. */
  benefits: string[]
  /** The products it can be bought for. */
  productIds: number[]
  /**
   * The one variant it sells, when it is tied to one (a plan for a refill only).
   * While it is chosen the product page hides the variant picker and sells that
   * variant at its price. Absent: the shopper's choice of variant.
   */
  variantId?: number
  /** Preselected on the product page. One per store. */
  isDefault: boolean
  /** A paused plan is not offered to shoppers. */
  status: PlanStatus
  /**
   * The products on this plan that renew as another product: a starter kit first,
   * then refills. One rule per product; a product without one renews as itself.
   */
  renewals?: RenewalRule[]
  /** How many orders a shopper takes before they can cancel; the merchant can cancel any time. Absent: any time. */
  minOrders?: number
}

/** What each later delivery sends instead of the product first bought: "3 × Unwind Refill". */
export interface RenewsAs {
  productId: number
  /** The variant it sends, for a product with a choice. */
  variantId?: number
  /** Units in each later delivery. */
  qty: number
}

/** A plan's renewal rule for one of its products. */
export interface RenewalRule {
  /** The product bought on the plan. */
  sourceProductId: number
  /**
   * Units of it in the first delivery, when not the plan's own number: a starter kit
   * that holds a whole delivery's supply is 1. Absent: the plan's units.
   */
  firstUnits?: number
  renewsAs: RenewsAs
}

/** What the merchant fills in: a plan without its id and store. */
export type PlanInput = Omit<SubscriptionPlan, 'id' | 'channelId'>

/** The id of the option that is not a plan. */
export const ONE_TIME = 'one-time'

// ── Price ────────────────────────────────────────────────────────────────────

/**
 * What one delivery costs. The discount comes off one unit and is rounded to
 * the currency's smallest unit; a delivery is that price times its units.
 * 279,00 kr at 30% off is 195,30 kr, so three units are 585,90 kr.
 */
export function pricePerDelivery(unit: Money, plan: Pick<SubscriptionPlan, 'discountPct' | 'unitsPerDelivery'>): Money {
  const discounted = Math.round((unit.amount * (100 - plan.discountPct)) / 100)
  return money(discounted * plan.unitsPerDelivery, unit.currency)
}

/** The same units bought one at a time: the price a plan's saving is measured against. */
export function fullPricePerDelivery(unit: Money, plan: Pick<SubscriptionPlan, 'unitsPerDelivery'>): Money {
  return money(unit.amount * plan.unitsPerDelivery, unit.currency)
}

/** Currencies that shops write without decimals, whatever the amount. */
const WHOLE_UNIT_CURRENCIES = ['SEK']

/**
 * An amount as a shop shows it. Swedish shops show whole kronor, so 585,90 kr
 * reads "586 kr". Only the display is rounded: the order keeps the exact amount.
 */
export function roundForDisplay(amount: Money): Money {
  if (!WHOLE_UNIT_CURRENCIES.includes(amount.currency)) return amount
  const scale = 10 ** exponentOf(amount.currency)
  return money(Math.round(amount.amount / scale) * scale, amount.currency)
}

// ── Wording ──────────────────────────────────────────────────────────────────

type Interval = Pick<SubscriptionPlan, 'intervalCount' | 'intervalUnit'>

/** "every month", "every 3 months", "every 2 weeks". */
export function intervalLabel(plan: Interval): string {
  return plan.intervalCount === 1 ? `every ${plan.intervalUnit}` : `every ${plan.intervalCount} ${plan.intervalUnit}s`
}

/** "3 units every 3 months", "1 unit every month". */
export function deliverySummary(plan: Interval & Pick<SubscriptionPlan, 'unitsPerDelivery'>): string {
  return `${plan.unitsPerDelivery} ${plan.unitsPerDelivery === 1 ? 'unit' : 'units'} ${intervalLabel(plan)}`
}

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']

/** "third" for 3; the number itself past twelve. */
export function ordinal(n: number): string {
  return ORDINALS[n - 1] ?? String(n)
}

/** Whether a plan holds a shopper to more than their first order before they can cancel. */
const hasMinimum = (plan: Pick<SubscriptionPlan, 'minOrders'>): boolean => (plan.minOrders ?? 0) > 1

/**
 * When a shopper can skip, pause or cancel, as a store's pages say it (the
 * Subscribe and save explainer), from the store's active plans. Empty when none
 * is active. A plan with a minimum number of orders adds when cancelling opens on
 * it: "On the 3-month supply, you can cancel any time after your third delivery."
 * Then the other plans, if any: "On every other plan, you can cancel at any time."
 * So nothing promises cancelling at any time above a plan that does not allow it.
 * The one place this wording lives.
 */
export function cancelTermsText(plans: Pick<SubscriptionPlan, 'status' | 'name' | 'minOrders'>[]): string {
  const active = plans.filter((p) => p.status === 'Active')
  if (!active.length) return ''
  const bound = active.filter(hasMinimum)
  if (!bound.length) return 'You can skip a delivery, pause or cancel at any time from your account page, before the next charge date.'
  return [
    'You can skip a delivery or pause at any time from your account page, before the next charge date.',
    ...bound.map((p) => `On the ${p.name}, you can cancel any time after your ${ordinal(p.minOrders!)} delivery.`),
    ...(bound.length < active.length ? ['On every other plan, you can cancel at any time.'] : []),
  ].join(' ')
}

/** A plan's minimum orders as a line under it on the product page: "3 deliveries minimum, then cancel any time". Empty without one. */
export function minimumText(plan: Pick<SubscriptionPlan, 'minOrders'>): string {
  return hasMinimum(plan) ? `${plan.minOrders} deliveries minimum, then cancel any time` : ''
}

// ── Dates ────────────────────────────────────────────────────────────────────

/**
 * The charge after the one on `from` (a date, or the start of an ISO timestamp),
 * as "YYYY-MM-DD". The first charge is the checkout itself. A month that is too
 * short ends the charge on its last day: 31 January, monthly, is 28 February.
 */
export function nextChargeDate(from: string, plan: Interval): string {
  const [year = 1970, month = 1, day = 1] = from.slice(0, 10).split('-').map(Number)
  if (plan.intervalUnit === 'week') {
    return new Date(Date.UTC(year, month - 1, day + 7 * plan.intervalCount)).toISOString().slice(0, 10)
  }
  const target = month - 1 + plan.intervalCount
  const lastDay = new Date(Date.UTC(year, target + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, target, Math.min(day, lastDay))).toISOString().slice(0, 10)
}

// ── What a shopper is offered ────────────────────────────────────────────────

/** The plan's renewal rule for a product, if it has one. */
export function renewalRuleFor(plan: Pick<SubscriptionPlan, 'renewals'>, productId: number): RenewalRule | undefined {
  return plan.renewals?.find((rule) => rule.sourceProductId === productId)
}

/**
 * The plan as it sells one product: a rule's first delivery replaces the plan's
 * units (a starter kit holding three months is one unit). The plan itself otherwise.
 */
export function planForProduct(plan: SubscriptionPlan, productId: number): SubscriptionPlan {
  const first = renewalRuleFor(plan, productId)?.firstUnits
  return first === undefined || first === plan.unitsPerDelivery ? plan : { ...plan, unitsPerDelivery: first }
}

/** The plans a shopper can pick for a product in a store: active ones, the preselected one first, each as it sells that product. */
export function plansForProduct(plans: SubscriptionPlan[], channelId: string, productId: number): SubscriptionPlan[] {
  return plans
    .filter((p) => p.channelId === channelId && p.status === 'Active' && p.productIds.includes(productId))
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
    .map((p) => planForProduct(p, productId))
}

export interface PurchaseOption {
  /** The plan's id, or ONE_TIME. */
  id: string
  plan: SubscriptionPlan | null
  name: string
  /** What the shopper pays per delivery; the unit price for a one-time purchase. */
  price: Money
  /** The same units at full price, when the plan is cheaper. */
  compareAt: Money | null
}

/** How a product is sold: once or on a plan (the default), or only on a plan (a starter kit). */
export type PurchaseOptionSetting = 'both' | 'subscription'

/**
 * A product's options in the order a shopper reads them: its plans, then buying
 * once, each priced from `unit` (the chosen variant's price). A plan tied to one
 * variant is priced from that variant's instead, when `unitOf` knows it (null: a
 * variant the product does not have, so `unit` is used). A product sold only on a
 * plan never has a one-time option: with no plan to offer, it has no option at all.
 */
export function purchaseOptions(
  unit: Money,
  plans: SubscriptionPlan[],
  unitOf?: (variantId: number) => Money | null,
  sold: PurchaseOptionSetting = 'both',
): PurchaseOption[] {
  const subscribed = plans.map((plan): PurchaseOption => {
    const own = (plan.variantId !== undefined ? unitOf?.(plan.variantId) : null) ?? unit
    return {
      id: plan.id,
      plan,
      name: plan.name,
      price: pricePerDelivery(own, plan),
      compareAt: plan.discountPct > 0 ? fullPricePerDelivery(own, plan) : null,
    }
  })
  if (sold === 'subscription') return subscribed
  return [...subscribed, { id: ONE_TIME, plan: null, name: 'One-time purchase', price: unit, compareAt: null }]
}

/** The option chosen when the page opens: the preselected plan, else buying once, else (sold only on a plan) the first plan. */
export function defaultOptionId(options: PurchaseOption[]): string {
  const preselected = options.find((o) => o.plan?.isDefault)?.id
  if (preselected) return preselected
  return options.some((o) => o.id === ONE_TIME) ? ONE_TIME : options[0]?.id ?? ONE_TIME
}

// ── What a cart line and an order line keep ──────────────────────────────────

/**
 * What each later delivery sends, as it was worked out when the line was bought:
 * the renewal rule's product, its quantity, and the price of one such delivery
 * (the product's price less the plan's discount, times the quantity).
 */
export interface RenewalStep {
  productId: number
  variantId?: number
  /** The variant's title then, for a product with a choice ("Refill"). */
  variantTitle?: string
  /** The product's name then: "Unwind Refill". */
  name: string
  sku: string
  /** Units in each later delivery. */
  qty: number
  /** One later delivery, exact, as a decimal string. */
  price: string
}

/** The plan as it was when the shopper chose it. A later edit to the plan does not change an order or a subscription. */
export interface LinePlan {
  id: string
  name: string
  intervalCount: number
  intervalUnit: IntervalUnit
  unitsPerDelivery: number
  freeShipping: boolean
  /** What later deliveries send. Absent: they send the line's own product. */
  renewsAs?: RenewalStep
  /** Orders before the shopper can cancel, as agreed when they bought. Absent: any time. */
  minOrders?: number
}

/** A line's plan, with the renewal step worked out for its product (renewalStep), when the plan has one for it. */
export function linePlan(plan: SubscriptionPlan, renewal?: RenewalStep): LinePlan {
  const { id, name, intervalCount, intervalUnit, unitsPerDelivery, freeShipping } = plan
  return {
    id, name, intervalCount, intervalUnit, unitsPerDelivery, freeShipping,
    ...(renewal ? { renewsAs: { ...renewal } } : {}),
    ...(plan.minOrders !== undefined ? { minOrders: plan.minOrders } : {}),
  }
}

/** The fields a renewal step reads from a product. A commerce `Product` satisfies it. */
export interface RenewalProduct extends CatalogProduct {
  id: number
  name: string
  sku: string
  detail?: { options?: unknown[]; variantsList: { id: number; title: string; sku: string; price: string }[] }
}

/**
 * One unit of a subscription's product at today's price: the variant it holds,
 * else the product's lowest price. A change of plan charges it, so the plans a
 * subscriber can change to are quoted from it too.
 */
export function unitPriceOf(product: RenewalProduct, variantId: number | undefined, currency: string): Money | null {
  const variant = product.detail?.variantsList.find((v) => v.id === variantId)
  return parseDecimal(variant?.price ?? lowestPrice(product), currency)
}

/**
 * One later delivery of `product` (in `variantId`, when given): `qty` units at
 * `discountPct` off its price, priced as the plan prices a delivery. Undefined
 * when the product has no such variant or no price in `currency`.
 */
export function renewalStepOf(
  product: RenewalProduct,
  choice: { variantId?: number; qty: number; discountPct: number },
  currency: string,
): RenewalStep | undefined {
  const variants = product.detail?.variantsList ?? []
  const variant = choice.variantId === undefined ? undefined : variants.find((v) => v.id === choice.variantId)
  if (choice.variantId !== undefined && !variant) return undefined
  const unit = parseDecimal(variant?.price ?? lowestPrice(product), currency)
  if (!unit) return undefined
  const titled = variant && (product.detail?.options?.length ?? 0) > 0
  return {
    productId: product.id,
    ...(variant ? { variantId: variant.id } : {}),
    ...(titled ? { variantTitle: variant.title } : {}),
    name: product.name,
    sku: variant?.sku ?? product.sku,
    qty: choice.qty,
    price: toDecimal(pricePerDelivery(unit, { discountPct: choice.discountPct, unitsPerDelivery: choice.qty })),
  }
}

/**
 * The renewal step a line bought on `plan` for `productId` saves: the plan's rule
 * for that product, priced now. Undefined when the plan has no rule for it, or the
 * product the rule names is not in `products`.
 */
export function renewalStep(plan: SubscriptionPlan, productId: number, products: RenewalProduct[], currency: string): RenewalStep | undefined {
  const rule = renewalRuleFor(plan, productId)
  const target = rule && products.find((p) => p.id === rule.renewsAs.productId)
  if (!rule || !target) return undefined
  return renewalStepOf(target, { ...(rule.renewsAs.variantId !== undefined ? { variantId: rule.renewsAs.variantId } : {}), qty: rule.renewsAs.qty, discountPct: plan.discountPct }, currency)
}

/** "3 × Unwind Refill", "Clear Focus (Refill)". */
export function stepLabel(step: Pick<RenewalStep, 'name' | 'qty' | 'variantTitle'>): string {
  const name = step.variantTitle ? `${step.name} (${step.variantTitle})` : step.name
  return step.qty > 1 ? `${step.qty} × ${name}` : name
}

/**
 * What each later delivery sends and costs, as the shopper's pages say it under a
 * line on a plan: "Renews as 3 × Unwind Refill, $83.97 per delivery". `formatMoney`
 * writes the price as the store does.
 */
export function renewsAsLine(step: RenewalStep, currency: string, formatMoney: (amount: Money) => string): string {
  return `Renews as ${stepLabel(step)}, ${formatMoney(fromDecimal(step.price, currency))} per delivery`
}

/** A line bought on a plan. `price` is the unit price as a decimal string: here, the price of one delivery. */
export interface PlanLine {
  price: string
  qty: number
  plan?: LinePlan
}

/**
 * What is charged again and how often, one entry per interval, in the order the
 * lines appear. A line that renews as another product is charged that product's
 * price (its renewal step); any other, what the line costs now.
 */
export function recurringCharges(lines: PlanLine[], lineTotal: (line: PlanLine) => Money): { interval: string; amount: Money }[] {
  const charges: { interval: string; amount: Money }[] = []
  for (const line of lines) {
    if (!line.plan) continue
    const interval = intervalLabel(line.plan)
    const now = lineTotal(line)
    const step = line.plan.renewsAs
    const total = step ? money(fromDecimal(step.price, now.currency).amount * line.qty, now.currency) : now
    const same = charges.find((c) => c.interval === interval)
    if (same) same.amount = money(same.amount.amount + total.amount, total.currency)
    else charges.push({ interval, amount: total })
  }
  return charges
}

// ── Validation ───────────────────────────────────────────────────────────────

export type PlanField = 'name' | 'intervalCount' | 'unitsPerDelivery' | 'discountPct' | 'productIds' | 'minOrders' | 'renewals'

const isWhole = (value: number, min: number, max: number) => Number.isInteger(value) && value >= min && value <= max

/** The fields the rule check reads from a product. A commerce `Product` satisfies it. */
export interface RuleTarget {
  id: number
  detail?: { variantsList: { id: number }[] }
}

/** What is wrong with a plan's renewal rules, or null. `products` are the store's, hidden ones included. */
function renewalsError(plan: PlanInput, products?: RuleTarget[]): string | null {
  const rules = plan.renewals ?? []
  for (const [i, rule] of rules.entries()) {
    if (!plan.productIds.includes(rule.sourceProductId)) return 'A renewal rule is for a product this plan doesn’t sell.'
    if (rules.findIndex((other) => other.sourceProductId === rule.sourceProductId) !== i) return 'A product can renew in one way only.'
    if (rule.firstUnits !== undefined && !isWhole(rule.firstUnits, 1, 12)) return 'Enter the first delivery’s units as a whole number from 1 to 12.'
    if (!isWhole(rule.renewsAs.qty, 1, 12)) return 'Enter how many each renewal sends, from 1 to 12.'
    if (!products) continue
    const target = products.find((p) => p.id === rule.renewsAs.productId)
    if (!target) return 'Pick the product each renewal sends.'
    if (rule.renewsAs.variantId !== undefined && !target.detail?.variantsList.some((v) => v.id === rule.renewsAs.variantId)) {
      return 'Pick one of that product’s variants.'
    }
  }
  return null
}

/**
 * What stops a plan from being saved, by field. Empty when it can be. Given the
 * store's products, a renewal rule must also name one of them (and one of its variants).
 */
export function planErrors(plan: PlanInput, products?: RuleTarget[]): Partial<Record<PlanField, string>> {
  const errors: Partial<Record<PlanField, string>> = {}
  if (!plan.name.trim()) errors.name = 'Give the plan a name shoppers will recognise.'
  if (!isWhole(plan.intervalCount, 1, 12)) errors.intervalCount = 'Enter a whole number from 1 to 12.'
  if (!isWhole(plan.unitsPerDelivery, 1, 12)) errors.unitsPerDelivery = 'Enter a whole number from 1 to 12.'
  if (!(plan.discountPct >= 0 && plan.discountPct <= 90)) errors.discountPct = 'Enter a discount from 0 to 90.'
  if (!plan.productIds.length) errors.productIds = 'Pick at least one product.'
  if (plan.minOrders !== undefined && !isWhole(plan.minOrders, 1, 12)) errors.minOrders = 'Enter a whole number from 1 to 12.'
  const renewals = renewalsError(plan, products)
  if (renewals) errors.renewals = renewals
  return errors
}
