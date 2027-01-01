// Subscriptions after the checkout: what one is, what a shopper or a merchant can
// do with it, and what each action changes. Pure rules, like plans.ts beside it:
// no Vue, no Pinia, no `@/` imports, so `npm run test:subscriptions` runs them.
//
// A checkout line bought on a plan starts one subscription ("contract" in the
// build prompt, S8). Every action returns a changed copy with a line added to its
// history, so the shopper's page and the admin show the same story. Renewals are
// charged by hand ("Charge now"): there is no scheduler. A renewal that cannot be
// charged is recorded with its reason and the day it is tried again (1, 3 and 7
// days later), which the merchant's Retry follows.
//
// A plan can renew a product as another one (a starter kit, then refills): the
// line keeps that step (LinePlan.renewsAs, plans.ts), and every renewal ships it.
// A plan can also ask for a number of orders before the shopper can cancel
// (LinePlan.minOrders); the merchant can always cancel.

import { fromDecimal, money, toDecimal } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'
import { addressProblems, countryName } from '../storefront/addressRules.ts'
import { MAX_QTY } from '../storefront/cart.ts'
import { lowestPrice, totalStock } from '../storefront/catalog.ts'
import type { CatalogProduct, StockVariant } from '../storefront/catalog.ts'
import { deliverySummary, intervalLabel, linePlan, nextChargeDate, pricePerDelivery, stepLabel } from './plans.ts'
import type { LinePlan, RenewalStep, SubscriptionPlan } from './plans.ts'

export type ContractStatus = 'Active' | 'Paused' | 'Cancelled' | 'Payment failed'
export const CONTRACT_STATUSES: readonly ContractStatus[] = ['Active', 'Paused', 'Cancelled', 'Payment failed']

/** Who did it: the subscriber on the store, or the merchant in the admin. */
export type ContractActor = 'customer' | 'merchant'

export interface ContractOrder {
  id: number
  number: string
}

export interface ContractEvent {
  /** "YYYY-MM-DD" */
  date: string
  text: string
  actor: ContractActor
  /** The order this event placed: the first one, or a renewal. */
  order?: ContractOrder
  /** An event that placed an order: the first one ('start') or a renewal. What ordersPlaced counts. */
  kind?: 'start' | 'renewal'
}

/**
 * Why a renewal was not charged. The status stays 'Payment failed' whatever the
 * reason (lists, chips and saved data read it); the words follow the reason.
 */
export type FailureReason = 'payment' | 'out_of_stock' | 'product_removed'

export interface ContractFailure {
  reason: FailureReason
  /** Tries so far, the first included. */
  attempts: number
  lastAttemptOn: string
  /** When it is tried again; null once the tries are used up. */
  nextRetryOn: string | null
  /**
   * The product the renewal could not send, by name, as it was then: a swap since
   * does not rename what failed. Absent on a failure saved before it was kept: the
   * subscription's product now.
   */
  product?: string
}

export interface ContractAddress {
  line1: string
  city: string
  region: string
  postalCode: string
  country: string
}

export interface SubscriptionContract {
  id: string
  /** As people say it: "S-1001". */
  number: string
  channelId: string
  customer: { name: string; email: string; address?: ContractAddress }
  productId: number | null
  product: string
  /** The variant bought (its SKU), or the product's own for a product without a choice. */
  sku: string
  /** The variant the shopper chose, and its title then ("Lemon & Ginger"). Absent: the product had no choice to make. */
  variantId?: number
  variantTitle?: string
  /** How many of the plan's deliveries each charge buys; almost always 1. */
  qty: number
  /** The plan as it was bought or last changed. A later edit of the plan does not reach back. */
  plan: LinePlan
  /** One delivery, exact, as a decimal string ("585.90"). */
  price: string
  currency: string
  /** "Visa •••• 4242" */
  paymentMethod: string
  methodId: string
  status: ContractStatus
  startedOn: string
  /** The next charge. Kept while paused (it comes back on resume); null once cancelled. */
  nextChargeOn: string | null
  /** Later charge dates skipped ahead of time (skipDate, pauseFor); the next charge is never one of them. */
  skipped?: string[]
  /** Why the last renewal was not charged, while the status is 'Payment failed'. */
  failure?: ContractFailure
  cancelReason?: string
  /** Newest first. */
  history: ContractEvent[]
}

export const CANCEL_REASONS = ['Too expensive', 'I have too much left', 'I no longer need it', 'Delivery problems', 'Something else'] as const

export type ContractAction = 'skip' | 'reschedule' | 'pause' | 'resume' | 'changePlan' | 'swap' | 'quantity' | 'address' | 'charge' | 'retry' | 'cancel'

/** What allowedActions reads: the status, and for a shopper's cancel the minimum and the orders so far. */
type ActionsOf = Pick<SubscriptionContract, 'status'> & Partial<Pick<SubscriptionContract, 'failure' | 'plan' | 'history'>>

/** A failed renewal the store itself cannot send (out of stock, no longer sold): the shopper is not held to it. */
const storeCannotSend = (contract: ActionsOf): boolean => contract.status === 'Payment failed' && !!contract.failure && contract.failure.reason !== 'payment'

/**
 * What a subscription's status lets someone do with it. The merchant may do
 * everything the status allows, cancel any time, and on a failed renewal retry
 * (which checks the product again) or swap the product. The shopper changes their
 * own deliveries, orders now ('charge'), tries a declined payment again, and may
 * cancel once the plan's minimum orders are placed, or when the store cannot send
 * the product. Which of these a store offers its shoppers: shopperActions (settings.ts).
 */
export function allowedActions(contract: ActionsOf, actor: ContractActor = 'merchant'): ContractAction[] {
  if (actor === 'merchant') {
    switch (contract.status) {
      case 'Active': return ['skip', 'reschedule', 'pause', 'changePlan', 'swap', 'quantity', 'address', 'charge', 'cancel']
      case 'Paused': return ['resume', 'cancel']
      case 'Payment failed': return ['retry', 'swap', 'cancel']
      case 'Cancelled': return []
    }
  }
  const cancel: ContractAction[] = storeCannotSend(contract) || !cancelBlocked(contract) ? ['cancel'] : []
  switch (contract.status) {
    case 'Active': return ['skip', 'pause', 'changePlan', 'quantity', 'address', 'charge', ...cancel]
    case 'Paused': return ['resume', ...cancel]
    case 'Payment failed': return storeCannotSend(contract) ? cancel : ['retry', ...cancel]
    case 'Cancelled': return []
  }
}

/** "2027-02-18" → "18 Feb 2027". */
export function dayLabel(date: string): string {
  return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

/**
 * What the next charge takes: one delivery times the quantity. A subscription that
 * renews as another product is charged that product's delivery (its renewal step).
 */
export function chargeAmount(contract: Pick<SubscriptionContract, 'price' | 'qty' | 'currency'> & { plan?: Pick<LinePlan, 'renewsAs'> }): Money {
  const price = contract.plan?.renewsAs?.price ?? contract.price
  return money(fromDecimal(price, contract.currency).amount * contract.qty, contract.currency)
}

const copyPlan = (plan: LinePlan): LinePlan => ({ ...plan, ...(plan.renewsAs ? { renewsAs: { ...plan.renewsAs } } : {}) })

function withEvent(contract: SubscriptionContract, changes: Partial<SubscriptionContract>, event: ContractEvent): SubscriptionContract {
  return { ...contract, ...changes, history: [event, ...contract.history] }
}

/** "YYYY-MM-DD" plus `days`, counted in UTC from the day's own numbers, so no time zone moves it. */
function addDays(date: string, days: number): string {
  const [year = 1970, month = 1, day = 1] = date.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

/**
 * The charge after `from`, past any skipped dates, and the skipped dates still ahead of it.
 * A skipped date the schedule no longer reaches (it moved) is dropped once passed.
 */
function chargeAfter(from: string, plan: LinePlan, skipped: string[] = []): { next: string; skipped: string[] } {
  let next = nextChargeDate(from, plan)
  while (skipped.includes(next)) next = nextChargeDate(next, plan)
  return { next, skipped: skipped.filter((date) => date > next) }
}

/**
 * What charging a subscription on `chargedOn` leaves ahead. Charged early, the
 * following charge keeps its place (one interval after the date that was due);
 * charged late, after a failed payment, it counts from the day the money was taken.
 */
function afterCharge(contract: Pick<SubscriptionContract, 'nextChargeOn' | 'plan' | 'skipped'>, chargedOn: string): { next: string; skipped: string[] } {
  const due = contract.nextChargeOn && contract.nextChargeOn > chargedOn ? contract.nextChargeOn : chargedOn
  return chargeAfter(due, contract.plan, contract.skipped)
}

// ── Reading one ──────────────────────────────────────────────────────────────

/** The day the next charge moves to when a subscription is charged on `chargedOn`: what a question before the charge says. */
export function nextAfterCharge(contract: Pick<SubscriptionContract, 'nextChargeOn' | 'plan' | 'skipped'>, chargedOn: string): string {
  return afterCharge(contract, chargedOn).next
}

/** What each charge sends, the quantity counted in: the renewal step's product, else the subscription's own. "6 × Unwind Refill". */
export function sendsText(contract: Pick<SubscriptionContract, 'product' | 'variantTitle' | 'qty' | 'plan'>): string {
  const each = contract.plan.renewsAs
    ?? { name: contract.product, qty: contract.plan.unitsPerDelivery, ...(contract.variantTitle ? { variantTitle: contract.variantTitle } : {}) }
  return stepLabel({ ...each, qty: each.qty * contract.qty })
}

/** A subscription's delivery by name: "Unwind delivery", or "delivery of 2 × Clear Focus" once it sends another product than the one bought. */
export function deliveryName(contract: Pick<SubscriptionContract, 'product' | 'variantTitle' | 'qty' | 'plan'>): string {
  return contract.plan.renewsAs ? `delivery of ${sendsText(contract)}` : `${contract.product} delivery`
}

/** How much comes and how often, the quantity counted in: "6 units every 3 months". One unit of a delivery option is its frequency alone. */
export function deliveryText(contract: Pick<SubscriptionContract, 'qty' | 'plan'>): string {
  const { byFrequency, ...plan } = contract.plan
  return deliverySummary({ ...plan, unitsPerDelivery: plan.unitsPerDelivery * contract.qty, ...(byFrequency && contract.qty === 1 ? { byFrequency } : {}) })
}

/**
 * A subscription an earlier version saved, with the marks it did not keep: which
 * events placed an order (the seeded Daybloom ones had none, so they counted 0
 * orders), and that the merchant swapped what it sends, which its history says.
 */
export function withMarks(contract: SubscriptionContract): SubscriptionContract {
  const history = contract.history.map((event): ContractEvent => {
    if (event.kind) return event
    if (event.text.startsWith('Subscription started')) return { ...event, kind: 'start' }
    return event.text.startsWith('Renewal charged to ') ? { ...event, kind: 'renewal' } : event
  })
  const last = history.find((event) => /^(Product changed:|Plan changed from |Delivery changed from )/.test(event.text))
  const swapped = !!contract.plan.renewsAs && !!last?.text.startsWith('Product changed:')
  return { ...contract, history, ...(swapped ? { plan: { ...contract.plan, swapped } } : {}) }
}

/** The orders a subscription has placed: its first one and each renewal charged. A skipped delivery places none. */
export function ordersPlaced(contract: Pick<SubscriptionContract, 'history'>): number {
  return contract.history.filter((event) => event.kind === 'start' || event.kind === 'renewal').length
}

/** Whether the plan's minimum orders still stop the shopper from cancelling. */
function cancelBlocked(contract: Partial<Pick<SubscriptionContract, 'plan' | 'history'>>): boolean {
  const min = contract.plan?.minOrders ?? 0
  return min > 1 && !!contract.history && ordersPlaced({ history: contract.history }) < min
}

/**
 * The next `count` charge dates, in order, from the next charge and past the
 * skipped ones. Empty once cancelled. A paused subscription's dates are those it
 * would have if resumed before the next charge.
 */
export function upcomingCharges(contract: Pick<SubscriptionContract, 'nextChargeOn' | 'plan' | 'skipped'>, count: number): string[] {
  if (!contract.nextChargeOn) return []
  const dates: string[] = []
  let date = contract.nextChargeOn
  while (dates.length < count) {
    if (!contract.skipped?.includes(date)) dates.push(date)
    date = nextChargeDate(date, contract.plan)
  }
  return dates
}

/**
 * The day the shopper can cancel from: the charge date of the order that meets
 * the plan's minimum. Null when there is no minimum, it is met, or the subscription
 * has no charge ahead. The merchant is not held to it.
 */
export function cancelOpensOn(contract: Pick<SubscriptionContract, 'nextChargeOn' | 'plan' | 'skipped' | 'history'>): string | null {
  if (!cancelBlocked(contract)) return null
  const dates = upcomingCharges(contract, contract.plan.minOrders! - ordersPlaced(contract))
  return dates[dates.length - 1] ?? null
}

/** A renewal's order line: what it ships and at what price. */
export interface RenewalLine {
  productId: number | null
  variantId?: number
  variantTitle?: string
  product: string
  sku: string
  qty: number
  /** One delivery, exact, as a decimal string. */
  price: string
  /** The plan as the renewal ships it: its units are the renewal step's. */
  plan: LinePlan
}

/** The fields renewalLine reads from a product. A commerce `Product` satisfies it. */
export interface StockProduct {
  id: number
  publishStatus: string
  inventory: number
  detail?: { variantsList: (StockVariant & { id: number; sku: string })[] }
}

/** Units of a product (in one variant, or the one with its SKU) a renewal can take; null: as many as it needs. */
function unitsOnHand(product: StockProduct, variantId: number | undefined, sku: string): number | null {
  const variants = product.detail?.variantsList ?? []
  const variant = variants.find((v) => v.id === variantId) ?? variants.find((v) => v.sku === sku)
  if (!variant) return variants.length ? totalStock(variants) : product.inventory
  return !variant.manageInventory || variant.allowBackorder ? null : totalStock([variant])
}

/**
 * What the next renewal ships: the saved renewal step when the plan renews as
 * another product, else the subscription's own product. `blocked` says why it
 * cannot be sent from `products` (the store's, hidden ones included): the product
 * or its variant is gone or no longer published, or there are not enough on hand.
 */
export function renewalLine(contract: SubscriptionContract, products: StockProduct[]): { line: RenewalLine; blocked: Exclude<FailureReason, 'payment'> | null } {
  const step = contract.plan.renewsAs
  const line: RenewalLine = step
    ? {
      productId: step.productId,
      ...(step.variantId !== undefined ? { variantId: step.variantId } : {}),
      ...(step.variantTitle ? { variantTitle: step.variantTitle } : {}),
      product: step.name, sku: step.sku, qty: contract.qty, price: step.price,
      plan: { ...copyPlan(contract.plan), unitsPerDelivery: step.qty },
    }
    : {
      productId: contract.productId,
      ...(contract.variantId !== undefined ? { variantId: contract.variantId } : {}),
      ...(contract.variantTitle ? { variantTitle: contract.variantTitle } : {}),
      product: contract.product, sku: contract.sku, qty: contract.qty, price: contract.price,
      plan: copyPlan(contract.plan),
    }
  const product = products.find((p) => p.id === line.productId)
  const variantGone = line.variantId !== undefined && !product?.detail?.variantsList.some((v) => v.id === line.variantId)
  if (!product || product.publishStatus !== 'Published' || variantGone) return { line, blocked: 'product_removed' }
  const onHand = unitsOnHand(product, line.variantId, line.sku)
  const needed = line.qty * line.plan.unitsPerDelivery
  return { line, blocked: onHand !== null && onHand < needed ? 'out_of_stock' : null }
}

/** What a status reads as, to the merchant and the shopper. */
export type StatusLabel = ContractStatus | 'On hold'
export const STATUS_LABELS: readonly StatusLabel[] = ['Active', 'Paused', 'Cancelled', 'On hold', 'Payment failed']

/**
 * A renewal held because the store cannot send the product is "On hold", since no
 * payment failed. The status itself stays.
 */
export function statusLabel(contract: { status: ContractStatus; failure?: Pick<ContractFailure, 'reason'> }): StatusLabel {
  return contract.status === 'Payment failed' && contract.failure && contract.failure.reason !== 'payment' ? 'On hold' : contract.status
}

/** A failure reason as a list shows it, in a word or two: the Failed renewals tab's Reason column. */
export const FAILURE_REASON_LABELS: Readonly<Record<FailureReason, string>> = {
  payment: 'Card declined',
  out_of_stock: 'Out of stock',
  product_removed: 'No longer sold',
}

/**
 * Why the last renewal was not charged, in the words the merchant's and the
 * shopper's pages use: "Unwind Refill is out of stock". The product is the one that
 * failed (ContractFailure.product), else what the subscription sends now.
 */
export function failureText(failure: Pick<ContractFailure, 'reason' | 'product'>, contract: Pick<SubscriptionContract, 'product' | 'paymentMethod' | 'plan'>): string {
  const product = failure.product ?? contract.plan.renewsAs?.name ?? contract.product
  switch (failure.reason) {
    case 'payment': return `${contract.paymentMethod} was declined`
    case 'out_of_stock': return `${product} is out of stock`
    case 'product_removed': return `${product} is no longer sold`
  }
}

/** Whether the merchant changed the product after the renewal was held: what failed is not what a retry sends. */
export function swappedSinceFailure(contract: Pick<SubscriptionContract, 'status' | 'history'>): boolean {
  return contract.status === 'Payment failed' && !!contract.history[0]?.text.startsWith('Product changed:')
}

/** The charge date of a renewal that was not charged. One charged early has not failed on a day still to come. */
export function failedChargeText(contract: Pick<SubscriptionContract, 'nextChargeOn' | 'status' | 'failure'>, today: string): string {
  const date = contract.nextChargeOn!
  if (statusLabel(contract) === 'On hold') return `On hold, due ${dayLabel(date)}`
  return date > today ? `Failed, due ${dayLabel(date)}` : `Failed ${dayLabel(date)}`
}

// ── Starting one ─────────────────────────────────────────────────────────────

export interface ContractStart {
  id: string
  number: string
  channelId: string
  customer: SubscriptionContract['customer']
  productId: number | null
  line: { product: string; sku: string; qty: number; price: string; plan: LinePlan; variantId?: number; variantTitle?: string }
  currency: string
  paymentMethod: string
  methodId: string
  order: ContractOrder
  /** The day of the checkout, which is also the first charge. */
  date: string
}

/** The subscription a checkout line bought on a plan starts. */
export function contractFromLine(start: ContractStart): SubscriptionContract {
  return {
    id: start.id,
    number: start.number,
    channelId: start.channelId,
    customer: start.customer,
    productId: start.productId,
    product: start.line.product,
    sku: start.line.sku,
    ...(start.line.variantId !== undefined ? { variantId: start.line.variantId } : {}),
    ...(start.line.variantTitle ? { variantTitle: start.line.variantTitle } : {}),
    qty: start.line.qty,
    plan: copyPlan(start.line.plan),
    price: start.line.price,
    currency: start.currency,
    paymentMethod: start.paymentMethod,
    methodId: start.methodId,
    status: 'Active',
    startedOn: start.date,
    nextChargeOn: nextChargeDate(start.date, start.line.plan),
    history: [{ date: start.date, text: `Subscription started with order ${start.order.number}`, actor: 'customer', order: start.order, kind: 'start' }],
  }
}

/** The number after the highest one in use: "S-1009" after "S-1008". */
export function nextContractNumber(contracts: Pick<SubscriptionContract, 'number'>[]): string {
  const highest = contracts.reduce((max, c) => Math.max(max, Number(/^S-(\d+)$/.exec(c.number)?.[1] ?? 0)), 1000)
  return `S-${highest + 1}`
}

// ── Actions ──────────────────────────────────────────────────────────────────

/** The contract with its skipped dates set: the key is left off when there are none. */
function setSkipped(contract: SubscriptionContract, skipped: string[]): SubscriptionContract {
  const { skipped: _was, ...rest } = contract
  return skipped.length ? { ...rest, skipped } : rest
}

/** Skips the coming delivery: the next charge moves one interval on (past any delivery skipped already). */
export function skipNext(contract: SubscriptionContract, today: string, actor: ContractActor): SubscriptionContract {
  if (contract.status !== 'Active' || !contract.nextChargeOn) return contract
  const { next, skipped } = chargeAfter(contract.nextChargeOn, contract.plan, contract.skipped)
  return withEvent(setSkipped(contract, skipped), { nextChargeOn: next }, {
    date: today, actor, text: `Skipped the delivery of ${dayLabel(contract.nextChargeOn)}. Next charge ${dayLabel(next)}`,
  })
}

/** How many of the coming charges can be skipped ahead of time: a year of monthly deliveries. */
export const SKIP_AHEAD = 12

/**
 * Skips one coming delivery, chosen by its charge date. The next one is skipNext;
 * a later one is set aside and the dates around it stay where they are. A date
 * that is not one of the coming charges changes nothing.
 */
export function skipDate(contract: SubscriptionContract, date: string, today: string, actor: ContractActor): SubscriptionContract {
  if (contract.status !== 'Active' || !contract.nextChargeOn) return contract
  if (date === contract.nextChargeOn) return skipNext(contract, today, actor)
  if (!upcomingCharges(contract, SKIP_AHEAD).includes(date)) return contract
  return withEvent(setSkipped(contract, [...(contract.skipped ?? []), date].sort()), {}, {
    date: today, actor, text: `Skipped the delivery of ${dayLabel(date)}. Next charge ${dayLabel(contract.nextChargeOn)}`,
  })
}

/** Why a new charge date can't be used, or null when it can. */
export function rescheduleError(date: string, today: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return 'Choose a date.'
  return date > today ? null : 'Choose a date after today.'
}

/** Moves the next charge to a chosen day. Later charges follow from it, so deliveries skipped ahead of time are skipped no more. */
export function reschedule(contract: SubscriptionContract, date: string, today: string, actor: ContractActor): SubscriptionContract {
  if (contract.status !== 'Active' || rescheduleError(date, today) || date === contract.nextChargeOn) return contract
  return withEvent(setSkipped(contract, []), { nextChargeOn: date }, { date: today, actor, text: `Next charge moved to ${dayLabel(date)}` })
}

export function pause(contract: SubscriptionContract, today: string, actor: ContractActor): SubscriptionContract {
  if (contract.status !== 'Active') return contract
  return withEvent(contract, { status: 'Paused' }, { date: today, actor, text: 'Paused. Nothing is charged or sent until it is resumed' })
}

/**
 * Pauses for a number of deliveries and starts again by itself: the next
 * `deliveries` coming charges are skipped. What a shopper's pause is when the store
 * limits how long it lasts (SelfServiceSettings.maxPauseDeliveries).
 */
export function pauseFor(contract: SubscriptionContract, deliveries: number, today: string, actor: ContractActor): SubscriptionContract {
  if (contract.status !== 'Active' || !contract.nextChargeOn || !Number.isInteger(deliveries) || deliveries < 1 || deliveries > SKIP_AHEAD) return contract
  const next = upcomingCharges(contract, deliveries + 1)[deliveries]!
  const skipped = (contract.skipped ?? []).filter((date) => date > next)
  return withEvent(setSkipped(contract, skipped), { nextChargeOn: next }, {
    date: today, actor, text: `Paused for ${deliveries} ${deliveries === 1 ? 'delivery' : 'deliveries'}. Next charge ${dayLabel(next)}`,
  })
}

/** Resumes a paused subscription. A charge date that passed while it was paused becomes today. */
export function resume(contract: SubscriptionContract, today: string, actor: ContractActor): SubscriptionContract {
  if (contract.status !== 'Paused') return contract
  const next = contract.nextChargeOn && contract.nextChargeOn > today ? contract.nextChargeOn : today
  return withEvent(contract, { status: 'Active', nextChargeOn: next }, { date: today, actor, text: `Resumed. Next charge ${dayLabel(next)}` })
}

/** A product as `contractUnitPrice` reads it. A commerce `Product` satisfies it. */
export interface ContractProduct extends Pick<CatalogProduct, 'publishStatus' | 'price'> {
  detail?: { variantsList: { sku: string; price: string }[] }
}

/**
 * What one of the subscription's product costs today, as a decimal string: the
 * variant it was bought on (by SKU), so a plan change keeps the shopper's Can or
 * Starter Pack, else the product's lowest price, as a plan without a choice is sold.
 */
export function contractUnitPrice(product: ContractProduct, contract: Pick<SubscriptionContract, 'sku'>): string {
  const bought = product.detail?.variantsList.find((v) => v.sku === contract.sku && Number.isFinite(Number.parseFloat(v.price)))
  return bought?.price ?? lowestPrice(product)
}

/** The orders a move to `plan` holds the customer to before they can cancel: its minimum, unless they agreed to one when they bought. 0: none. */
export function minimumTakenOn(contract: Pick<SubscriptionContract, 'plan'>, plan: Pick<SubscriptionPlan, 'minOrders'>): number {
  return (contract.plan.minOrders ?? 0) > 1 || (plan.minOrders ?? 0) <= 1 ? 0 : plan.minOrders!
}

/**
 * Moves the subscription to another plan of the same product, at that plan's price
 * for the product's unit price today, renewing as `renewal`: the new plan's rule for
 * the product when it has one, or the product the merchant swapped in, priced on the
 * new plan. The minimum orders agreed when it was bought stay. Without one, a move to
 * a plan with a minimum takes it on, counted from the move: the orders placed so far
 * plus that plan's minimum, so it can't be got round by starting on a plan without one.
 */
export function changePlan(
  contract: SubscriptionContract, plan: SubscriptionPlan, unit: Money, today: string, actor: ContractActor, renewal?: RenewalStep,
): SubscriptionContract {
  if (contract.status !== 'Active' || plan.id === contract.plan.id) return contract
  const { minOrders: _new, ...terms } = linePlan(plan, renewal)
  const more = minimumTakenOn(contract, plan)
  const min = more ? ordersPlaced(contract) + more : contract.plan.minOrders
  const next: LinePlan = {
    ...terms,
    ...(contract.plan.swapped && renewal ? { swapped: true as const } : {}),
    ...(min !== undefined ? { minOrders: min } : {}),
  }
  // Two delivery options of one plan share its name: what changed is how often it comes.
  const sameLabel = !!contract.plan.byFrequency && !!plan.optionOf && contract.plan.name === plan.name
  return withEvent(setSkipped(contract, []), { plan: next, price: toDecimal(pricePerDelivery(unit, plan)) }, {
    date: today,
    actor,
    text: sameLabel
      ? `Delivery changed from ${intervalLabel(contract.plan)} to ${intervalLabel(plan)}`
      : `Plan changed from ${contract.plan.name} to ${plan.name} (${deliveryText({ qty: contract.qty, plan: next })})`,
  })
}

/**
 * The merchant swaps what later deliveries send (another product or variant, or
 * another quantity of it), priced as worked out in `step`. The first order stays
 * what it was. Also on a failed renewal: the fix for a product that is gone or out of stock.
 */
export function swapProduct(contract: SubscriptionContract, step: RenewalStep, today: string, actor: ContractActor): SubscriptionContract {
  if (contract.status !== 'Active' && contract.status !== 'Payment failed') return contract
  const was = contract.plan.renewsAs ?? { productId: contract.productId, variantId: contract.variantId, qty: contract.plan.unitsPerDelivery }
  if (was.productId === step.productId && was.variantId === step.variantId && was.qty === step.qty) return contract
  const plan: LinePlan = { ...copyPlan(contract.plan), renewsAs: { ...step }, swapped: true }
  return withEvent(contract, { plan }, { date: today, actor, text: `Product changed: each renewal now sends ${sendsText({ ...contract, plan })}` })
}

/** Changes how many of the plan's deliveries each charge buys: a whole number from 1 to the most a cart line holds. */
export function setQty(contract: SubscriptionContract, qty: number, today: string, actor: ContractActor): SubscriptionContract {
  if (contract.status !== 'Active' || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY || qty === contract.qty) return contract
  return withEvent(contract, { qty }, { date: today, actor, text: `Quantity changed from ${contract.qty} to ${qty}` })
}

/** Where deliveries go from now on: an address the checkout would take. An unchanged one changes nothing. */
export function setAddress(contract: SubscriptionContract, address: ContractAddress, today: string, actor: ContractActor): SubscriptionContract {
  if (contract.status !== 'Active') return contract
  const clean: ContractAddress = {
    line1: address.line1.trim(), city: address.city.trim(), region: address.region.trim(), postalCode: address.postalCode.trim(), country: countryName(address.country),
  }
  if (!clean.country || Object.keys(addressProblems(clean)).length) return contract
  if (JSON.stringify(clean) === JSON.stringify(contract.customer.address ?? null)) return contract
  return withEvent(contract, { customer: { ...contract.customer, address: clean } }, {
    date: today, actor, text: `Delivery address changed to ${clean.line1}, ${clean.city}`,
  })
}

/** Ends the subscription, with the reason. A shopper the plan's minimum still holds cannot (allowedActions); the merchant always can. */
export function cancel(contract: SubscriptionContract, reason: string, today: string, actor: ContractActor): SubscriptionContract {
  if (contract.status === 'Cancelled' || !reason.trim()) return contract
  if (!allowedActions(contract, actor).includes('cancel')) return contract
  return withEvent(contract, { status: 'Cancelled', nextChargeOn: null, cancelReason: reason.trim() }, {
    date: today, actor, text: `Cancelled. Reason: ${reason.trim()}`,
  })
}

/** Days after a failed try that the next one is made: the first retry a day later, then three, then seven. */
export const RETRY_DAYS = [1, 3, 7] as const

/**
 * A renewal was tried and not charged: the card was declined, or the product it
 * ships is out of stock or no longer sold (nothing was taken). The subscription
 * waits as 'Payment failed' with the reason, the tries so far and when it is tried
 * next; its charge date stays, so a successful retry keeps its place.
 */
export function recordFailure(contract: SubscriptionContract, reason: FailureReason, today: string, actor: ContractActor): SubscriptionContract {
  if (contract.status === 'Cancelled' || contract.status === 'Paused') return contract
  const attempts = (contract.status === 'Payment failed' ? contract.failure?.attempts ?? 1 : 0) + 1
  const wait = RETRY_DAYS[attempts - 1]
  const failure: ContractFailure = {
    reason, attempts, lastAttemptOn: today, nextRetryOn: wait === undefined ? null : addDays(today, wait), product: contract.plan.renewsAs?.name ?? contract.product,
  }
  const then = failure.nextRetryOn ? `Next try ${dayLabel(failure.nextRetryOn)}` : 'No more tries'
  const lead = reason === 'payment' ? 'Renewal payment failed' : 'Renewal not charged'
  return withEvent(contract, { status: 'Payment failed', failure }, { date: today, actor, text: `${lead}: ${failureText(failure, contract)}. ${then}` })
}

/** A renewal was charged and its order placed. The next charge: afterCharge. */
export function recordRenewal(contract: SubscriptionContract, order: ContractOrder, chargedOn: string, actor: ContractActor): SubscriptionContract {
  if (contract.status === 'Cancelled' || contract.status === 'Paused') return contract
  const { next, skipped } = afterCharge(contract, chargedOn)
  const { failure: _cleared, ...rest } = setSkipped(contract, skipped)
  return withEvent(rest, { status: 'Active', nextChargeOn: next }, {
    date: chargedOn, actor, order, kind: 'renewal', text: `Renewal charged to ${contract.paymentMethod}: order ${order.number}. Next charge ${dayLabel(next)}`,
  })
}

// ── Lists ────────────────────────────────────────────────────────────────────

const SHOPPER_ORDER: Record<ContractStatus, number> = { 'Payment failed': 0, Active: 1, Paused: 2, Cancelled: 3 }

/** One shopper's subscriptions in a store: what needs them first, cancelled ones last. */
export function contractsFor(contracts: SubscriptionContract[], channelId: string, email: string): SubscriptionContract[] {
  const wanted = email.trim().toLowerCase()
  return contracts
    .filter((c) => c.channelId === channelId && c.customer.email.toLowerCase() === wanted)
    .sort((a, b) => SHOPPER_ORDER[a.status] - SHOPPER_ORDER[b.status])
}

export function statusCounts(contracts: Pick<SubscriptionContract, 'status' | 'failure'>[]): Record<StatusLabel, number> {
  const counts: Record<StatusLabel, number> = { Active: 0, Paused: 0, Cancelled: 0, 'On hold': 0, 'Payment failed': 0 }
  for (const c of contracts) counts[statusLabel(c)] += 1
  return counts
}

/** The subscriptions an order started or renewed: one per line bought on a plan, so an order with two such lines has two. */
export function contractsOfOrder(contracts: SubscriptionContract[], orderId: number): SubscriptionContract[] {
  return contracts.filter((c) => c.history.some((e) => e.order?.id === orderId))
}

/** Which of a subscription's orders this one is: 1 for its first, 2 for its first renewal. Null when it did not place it. */
export function orderSequence(contract: Pick<SubscriptionContract, 'history'>, orderId: number): number | null {
  const placed = contract.history.filter((event) => event.kind === 'start' || event.kind === 'renewal').reverse()
  const index = placed.findIndex((event) => event.order?.id === orderId)
  return index < 0 ? null : index + 1
}
