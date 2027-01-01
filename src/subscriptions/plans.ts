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

/** One way a plan sold by delivery options is delivered: how often, and what that takes off the price. */
export interface PlanOption {
  id: string
  intervalCount: number
  intervalUnit: IntervalUnit
  /** Percent off the one-time unit price. */
  discountPct: number
  /** Selected first among the plan's options. One per plan. */
  isDefault: boolean
}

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
   * Delivery options, for a plan sold by frequency ("Subscribe and save": every 1, 2
   * or 3 months): the shopper picks one, each with its own discount. The plan's own
   * interval and discount then mirror its default option, and a delivery is one unit.
   * Absent: the plan is one fixed delivery (a "3-month supply").
   */
  options?: PlanOption[]
  /** What shoppers read over a plan's delivery options. `name` is then for the merchant only. */
  shopperLabel?: string
  /** On a delivery option as a shopper is offered it (offeredRows): the plan it is an option of. */
  optionOf?: string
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

/** A delivery option, as a plan row (`optionOf`) or on a cart line, an order or a subscription (`byFrequency`). */
type FrequencyMark = { optionOf?: string; byFrequency?: boolean }
const soldByFrequency = (plan: FrequencyMark): boolean => !!plan.optionOf || !!plan.byFrequency

/** "every month", "every 3 months", "every 2 weeks". */
export function intervalLabel(plan: Interval): string {
  return plan.intervalCount === 1 ? `every ${plan.intervalUnit}` : `every ${plan.intervalCount} ${plan.intervalUnit}s`
}

/** "3 units every 3 months", "1 unit every month". A delivery option is its frequency alone: "every 3 months". */
export function deliverySummary(plan: Interval & Pick<SubscriptionPlan, 'unitsPerDelivery'> & FrequencyMark): string {
  if (soldByFrequency(plan)) return intervalLabel(plan)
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
 * So nothing promises cancelling at any time above a plan that does not allow it,
 * nor a skip or a pause the store has switched off (`can`, its self-service settings).
 * The one place this wording lives.
 */
export function cancelTermsText(
  plans: Pick<SubscriptionPlan, 'status' | 'name' | 'minOrders'>[],
  can: { skip: boolean; pause: boolean } = { skip: true, pause: true },
): string {
  const active = plans.filter((p) => p.status === 'Active')
  if (!active.length) return ''
  const bound = active.filter(hasMinimum)
  const may = [...(can.skip ? ['skip a delivery'] : []), ...(can.pause ? ['pause'] : []), ...(bound.length ? [] : ['cancel'])]
  const anyTime = may.length ? `You can ${may.length > 1 ? `${may.slice(0, -1).join(', ')} or ${may[may.length - 1]}` : may[0]} at any time from your account page, before the next charge date.` : ''
  if (!bound.length) return anyTime
  return [
    ...(anyTime ? [anyTime] : []),
    ...bound.map((p) => `On the ${p.name}, you can cancel any time after your ${ordinal(p.minOrders!)} delivery.`),
    ...(bound.length < active.length ? ['On every other plan, you can cancel at any time.'] : []),
  ].join(' ')
}

/** A plan's minimum orders as a line under it on the product page: "3 deliveries minimum, then cancel any time". Empty without one. */
export function minimumText(plan: Pick<SubscriptionPlan, 'minOrders'>): string {
  return hasMinimum(plan) ? `${plan.minOrders} deliveries minimum, then cancel any time` : ''
}

/** What a plan row is called where a shopper or the merchant picks one: a delivery option by its frequency, another plan by its name. */
export function planTitle(plan: Interval & Pick<SubscriptionPlan, 'name'> & FrequencyMark): string {
  return soldByFrequency(plan) ? `Deliver ${intervalLabel(plan)}` : plan.name
}

// ── Dates ────────────────────────────────────────────────────────────────────

/**
 * The charge after the one on `from` (a date, or the start of an ISO timestamp),
 * as "YYYY-MM-DD". The first charge is the checkout itself. A month that is too
 * short ends the charge on its last day: 31 January, monthly, is 28 February.
 * Counted in UTC from the day's own numbers, so no time zone moves it.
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


/** The id a delivery option goes by on a cart line, an order and a subscription. */
export const optionRowId = (planId: string, optionId: string): string => `${planId}~${optionId}`

/** Whether a line's plan id is this plan, or one of its delivery options. */
export const isOnPlan = (linePlanId: string, planId: string): boolean => linePlanId === planId || linePlanId.startsWith(`${planId}~`)

/**
 * A plan as shoppers are offered it. A plan sold by delivery options gives one row
 * per option, named by the plan's shopper label, so a cart line, an order and a
 * subscription hold an option exactly as they hold any other plan. Another plan is
 * its own row.
 */
export function offeredRows(plan: SubscriptionPlan): SubscriptionPlan[] {
  const { options, ...rest } = plan
  if (!options?.length) return [plan]
  return options.map((option): SubscriptionPlan => ({
    ...rest,
    id: optionRowId(plan.id, option.id),
    name: plan.shopperLabel?.trim() || plan.name,
    intervalCount: option.intervalCount,
    intervalUnit: option.intervalUnit,
    discountPct: option.discountPct,
    unitsPerDelivery: 1,
    isDefault: option.isDefault,
    optionOf: plan.id,
  }))
}

/** A plan row by its id: a plan, or one of a plan's delivery options. */
export function planRow(plans: SubscriptionPlan[], id: string): SubscriptionPlan | undefined {
  return plans.flatMap(offeredRows).find((row) => row.id === id) ?? plans.find((plan) => plan.id === id)
}

/**
 * The plans a shopper can pick for a product in a store: active ones, the
 * preselected one first, a plan sold by delivery options as its options, each
 * as it sells that product (planForProduct).
 */
export function plansForProduct(plans: SubscriptionPlan[], channelId: string, productId: number): SubscriptionPlan[] {
  return plans
    .filter((p) => p.channelId === channelId && p.status === 'Active' && p.productIds.includes(productId))
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
    .flatMap(offeredRows)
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
  /** For a delivery option: the shopper label it sits under ("Subscribe and save"). */
  group?: string
}

/** How a product is sold: once or on a plan (the default), or only on a plan (a starter kit). */
export type PurchaseOptionSetting = 'both' | 'subscription'

/**
 * A product's options in the order a shopper reads them: its plans (a plan sold by
 * delivery options as its options), then buying once, each priced from `unit` (the
 * chosen variant's price). A plan tied to one variant is priced from that variant's
 * instead, when `unitOf` knows it (null: a variant the product does not have, so
 * `unit` is used). A product sold only on a plan never has a one-time option: with
 * no plan to offer, it has no option at all.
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
      name: planTitle(plan),
      price: pricePerDelivery(own, plan),
      compareAt: plan.discountPct > 0 ? fullPricePerDelivery(own, plan) : null,
      ...(plan.optionOf ? { group: plan.name } : {}),
    }
  })
  if (sold === 'subscription') return subscribed
  return [...subscribed, { id: ONE_TIME, plan: null, name: 'One-time purchase', price: unit, compareAt: null }]
}

/** The delivery options of one plan, as the product page shows them: under the plan's label, with the most they save. */
export interface OptionGroup {
  /** The plan they belong to. */
  planId: string
  label: string
  /** The largest discount among them; 0 when none takes anything off. */
  maxDiscountPct: number
  options: PurchaseOption[]
}

/**
 * How a product's options are laid out. `single` holds the plans of one fixed
 * delivery and buying once, in the order given; each plan sold by delivery
 * options follows as a group. A store with only such plans therefore reads
 * "One-time purchase" first, then "Subscribe and save" with its frequencies.
 */
export function optionLayout(options: PurchaseOption[]): { single: PurchaseOption[]; groups: OptionGroup[] } {
  const groups: OptionGroup[] = []
  for (const option of options) {
    const planId = option.plan?.optionOf
    if (!planId || !option.group) continue
    let group = groups.find((g) => g.planId === planId)
    if (!group) groups.push(group = { planId, label: option.group, maxDiscountPct: 0, options: [] })
    group.options.push(option)
    group.maxDiscountPct = Math.max(group.maxDiscountPct, option.plan!.discountPct)
  }
  return { single: options.filter((option) => !option.group), groups }
}

/**
 * The option chosen when the page opens. A plan of one fixed delivery that is
 * preselected leads, as it always did. Delivery options wait behind buying once
 * unless the store's theme puts the subscription first (`subscriptionFirst`):
 * then the plan's default option is chosen. A product sold only on a plan (no
 * one-time option) starts on its first plan.
 */
export function defaultOptionId(options: PurchaseOption[], subscriptionFirst = false): string {
  const grouped = options.filter((o) => o.group)
  if (subscriptionFirst && grouped.length) return (grouped.find((o) => o.plan?.isDefault) ?? grouped[0]!).id
  const preselected = options.find((o) => o.plan?.isDefault && !o.group)?.id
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
  /** Percent off, as agreed: what a product swapped in later is priced at. Absent on a line saved before it was kept. */
  discountPct?: number
  /** The line is a delivery option of a plan: it reads by its frequency ("every 2 months"), not by units. */
  byFrequency?: true
  /** What later deliveries send. Absent: they send the line's own product. */
  renewsAs?: RenewalStep
  /** The merchant chose what `renewsAs` sends (a swap), not the plan's own rule: a change of plan keeps it. */
  swapped?: true
  /** Orders before the shopper can cancel, as agreed when they bought. Absent: any time. */
  minOrders?: number
}

/** A line's plan, with the renewal step worked out for its product (renewalStep), when the plan has one for it. */
export function linePlan(plan: SubscriptionPlan, renewal?: RenewalStep): LinePlan {
  const { id, name, intervalCount, intervalUnit, unitsPerDelivery, freeShipping, discountPct } = plan
  return {
    id, name, intervalCount, intervalUnit, unitsPerDelivery, freeShipping, discountPct,
    ...(plan.optionOf ? { byFrequency: true as const } : {}),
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
 * writes the price as the store does; `lineQty` is how many of the line were bought.
 */
export function renewsAsLine(step: RenewalStep, currency: string, formatMoney: (amount: Money) => string, lineQty = 1): string {
  const each = fromDecimal(step.price, currency)
  return `Renews as ${stepLabel({ ...step, qty: step.qty * lineQty })}, ${formatMoney(money(each.amount * lineQty, currency))} per delivery`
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

// ── Plans sold by delivery options ───────────────────────────────────────────

/** What the merchant fills in for a plan sold by delivery options. */
export interface OptionPlanInput {
  /** For the merchant only; unique in the store. */
  name: string
  /** What shoppers read on the product page and in the cart. */
  shopperLabel: string
  status: PlanStatus
  options: PlanOption[]
  productIds: number[]
}

/** A product can be on this many plans. */
export const MAX_PLANS_PER_PRODUCT = 3
/** A plan can offer this many delivery options. */
export const MAX_PLAN_OPTIONS = 6

/** "Every 3, 6 or 12 months", "Every month", "Every 2 weeks or every month". */
export function optionsSummary(options: PlanOption[]): string {
  if (!options.length) return 'No options'
  const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
  const list = (parts: (string | number)[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} or ${parts[parts.length - 1]}` : String(parts[0]))
  const unit = options[0]!.intervalUnit
  if (options.length === 1 || options.some((o) => o.intervalUnit !== unit)) return sentence(list(options.map(intervalLabel)))
  return `Every ${list(options.map((o) => o.intervalCount))} ${unit}s`
}

/** "10–30%", "20%", or "—" when no option takes anything off. A plan of one fixed delivery reads its own discount. */
export function discountRange(plan: Pick<SubscriptionPlan, 'discountPct' | 'options'>): string {
  const all = plan.options?.length ? plan.options.map((o) => o.discountPct) : [plan.discountPct]
  const low = Math.min(...all)
  const high = Math.max(...all)
  if (high <= 0) return '—'
  return low === high ? `${high}%` : `${low}–${high}%`
}

/** The options with exactly one default: the first one marked, else the first. */
export function withOneDefault(options: PlanOption[]): PlanOption[] {
  const lead = options.find((o) => o.isDefault) ?? options[0]
  return options.map((option) => ({ ...option, isDefault: option === lead }))
}

export interface OptionPlanErrors {
  name?: string
  shopperLabel?: string
  /** About the options as a whole: none, too many, or two the same. */
  options?: string
  /** By option id. */
  rows: Record<string, { intervalCount?: string; discountPct?: string }>
  productIds?: string
}

/**
 * What stops a plan sold by delivery options from being saved. `others` are the
 * store's other plans, with each product's name for the message about its limit.
 */
export function optionPlanErrors(
  input: OptionPlanInput,
  others: Pick<SubscriptionPlan, 'name' | 'productIds'>[] = [],
  productName: (id: number) => string = (id) => `Product ${id}`,
): OptionPlanErrors {
  const errors: OptionPlanErrors = { rows: {} }
  const name = input.name.trim().toLowerCase()
  if (!name) errors.name = 'Give the plan a name. Only you see it.'
  else if (others.some((plan) => plan.name.trim().toLowerCase() === name)) errors.name = 'Another plan in this store has this name.'
  if (!input.shopperLabel.trim()) errors.shopperLabel = 'Say what shoppers read, for example “Subscribe and save”.'

  if (!input.options.length) errors.options = 'Add at least one delivery option.'
  else if (input.options.length > MAX_PLAN_OPTIONS) errors.options = `A plan can offer up to ${MAX_PLAN_OPTIONS} delivery options.`
  const seen = new Set<string>()
  for (const option of input.options) {
    const row: { intervalCount?: string; discountPct?: string } = {}
    if (!isWhole(option.intervalCount, 1, 12)) row.intervalCount = 'Enter a whole number from 1 to 12.'
    if (!(option.discountPct >= 0 && option.discountPct <= 90)) row.discountPct = 'Enter a discount from 0 to 90.'
    if (Object.keys(row).length) errors.rows[option.id] = row
    const frequency = intervalLabel(option)
    if (seen.has(frequency) && !errors.options) errors.options = `Two options deliver ${frequency}. Keep one of them.`
    seen.add(frequency)
  }

  const full = input.productIds.find((id) => others.filter((plan) => plan.productIds.includes(id)).length >= MAX_PLANS_PER_PRODUCT)
  if (full !== undefined) errors.productIds = `${productName(full)} is already on ${MAX_PLANS_PER_PRODUCT} plans. A product can have up to ${MAX_PLANS_PER_PRODUCT}.`
  return errors
}

export function hasOptionPlanErrors(errors: OptionPlanErrors): boolean {
  return !!(errors.name || errors.shopperLabel || errors.options || errors.productIds || Object.keys(errors.rows).length)
}

/**
 * The plan to save for what the merchant filled in. Its own interval and discount
 * mirror the default option, so every list that reads a plan as one delivery still
 * shows something true.
 */
export function planFromOptions(input: OptionPlanInput): PlanInput {
  const options = withOneDefault(input.options)
  const lead = options.find((o) => o.isDefault)
  return {
    name: input.name.trim(),
    shopperLabel: input.shopperLabel.trim(),
    options,
    intervalCount: lead?.intervalCount ?? 1,
    intervalUnit: lead?.intervalUnit ?? 'month',
    discountPct: lead?.discountPct ?? 0,
    unitsPerDelivery: 1,
    freeShipping: false,
    benefits: [],
    productIds: [...input.productIds],
    isDefault: false,
    status: input.status,
  }
}
