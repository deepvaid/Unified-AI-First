import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useCommerceStore } from '@/stores/useCommerce'
import { useMaropayStore } from '@/stores/useMaropay'
import { browserStorage, keepPerChannel } from '@/stores/demoKeep'
import { SEEDED_DEMO_CHANNELS, demoChannelRecord } from '@/stores/useSalesChannels'
import { parseDecimal } from '@/maropay/money'
import { localDateKey } from '@/maropay/model'
import type { CheckoutSession, Payment } from '@/maropay/model'
import { DEMO_STORES, canApplyTheme } from '@/storefront/demoStores'
import { currentBlueprintId, historyFor, snapshotFor } from '@/storefront/demoStores/install'
import type { InstallChannel } from '@/storefront/demoStores/install'
import * as rules from '@/subscriptions/contracts'
import type { ContractActor, ContractAddress, ContractOrder, SubscriptionContract } from '@/subscriptions/contracts'
import { isOnPlan, planForProduct, planRow, plansForProduct, renewalStep, renewalStepOf, unitPriceOf } from '@/subscriptions/plans'
import type { PlanInput, PlanStatus, RenewalStep, SubscriptionPlan } from '@/subscriptions/plans'
import { DEFAULT_SELF_SERVICE, copySelfService, isSelfServiceSettings, keptPromises, shopperActions as shopperActionsFor } from '@/subscriptions/settings'
import type { SelfServiceSettings } from '@/subscriptions/settings'

// The subscription plans stores sell, the subscriptions shoppers hold on them, and
// what each store lets its subscribers do themselves. Only demo stores have any
// (src/storefront/demoStores/): each store's plans, subscriptions and self-service
// settings are kept in this browser in slots of its own (`plans.v2`,
// `subscriptions.v3`, `subscription-settings.v1`; Vitaheal's under `mp.vitaheal-demo.`).
// - Plans come with the theme a store runs. When another theme is applied, the
//   store's own plans (seeded or made in it) stay listed, switched off, beside the
//   ones it brings. A restore puts the seeded ones back and removes the others.
// - Subscriptions are history: applying a theme keeps them; only the store's
//   "Restore original store" puts them back as seeded.
// - Self-service settings start as DEFAULT_SELF_SERVICE; applying a theme and a
//   restore put them back to that.
// The rules are in src/subscriptions/plans.ts and contracts.ts.

/** Saved plans are only read back when they still look like plans. */
function isPlanList(value: unknown): value is SubscriptionPlan[] {
  return Array.isArray(value) && value.every((p: Partial<SubscriptionPlan> | null) =>
    !!p && typeof p.id === 'string' && typeof p.channelId === 'string' && typeof p.name === 'string'
    && typeof p.intervalCount === 'number' && typeof p.unitsPerDelivery === 'number' && typeof p.discountPct === 'number'
    && Array.isArray(p.benefits) && Array.isArray(p.productIds) && (p.renewals === undefined || Array.isArray(p.renewals))
    && (p.options === undefined || (Array.isArray(p.options) && p.options.every((o) => !!o && typeof o.id === 'string' && typeof o.intervalCount === 'number' && typeof o.discountPct === 'number'))))
}

const copy = (plan: SubscriptionPlan): SubscriptionPlan => ({
  ...plan,
  benefits: [...plan.benefits],
  productIds: [...plan.productIds],
  ...(plan.renewals ? { renewals: plan.renewals.map((rule) => ({ ...rule, renewsAs: { ...rule.renewsAs } })) } : {}),
  ...(plan.options ? { options: plan.options.map((option) => ({ ...option })) } : {}),
})

/** Saved subscriptions are only read back when they still look like subscriptions. */
function isContractList(value: unknown): value is SubscriptionContract[] {
  return Array.isArray(value) && value.every((c: Partial<SubscriptionContract> | null) =>
    !!c && typeof c.id === 'string' && typeof c.number === 'string' && typeof c.channelId === 'string'
    && typeof c.customer?.email === 'string' && typeof c.plan?.id === 'string' && typeof c.price === 'string'
    && typeof c.status === 'string' && rules.CONTRACT_STATUSES.includes(c.status) && Array.isArray(c.history))
}

const today = (): string => localDateKey(Date.now())

/** `list` with one store's rows replaced by `rows`, where that store's rows were (else at the end). */
function withStoreRows<T extends { channelId: string }>(list: T[], channelId: string, rows: T[]): T[] {
  const at = list.findIndex((row) => row.channelId === channelId)
  const others = list.filter((row) => row.channelId !== channelId)
  const cut = at < 0 ? others.length : at
  return [...others.slice(0, cut), ...rows, ...others.slice(cut)]
}

/** One store's rows of a saved list (a list saved before stores had slots of their own may hold others'). */
const rowsOf = <T extends { channelId: string }>(list: T[], channelId: string): T[] => list.filter((row) => row.channelId === channelId)

/**
 * The plans a store is seeded with: those of the theme it runs, and, when that is
 * not the one it started from, its own plans switched off.
 */
function seededPlans(channel: InstallChannel): SubscriptionPlan[] {
  const running = currentBlueprintId(channel, browserStorage())
  const brought = running ? snapshotFor(channel, running, today()).plans : []
  const original = channel.webStore?.blueprint?.original
  if (!original || original === running) return brought
  const own = snapshotFor(channel, original, today()).plans.map((plan): SubscriptionPlan => ({ ...plan, status: 'Paused' }))
  return [...own, ...brought]
}

/** The ids of the plans another theme than the store's own brings into it: a later Apply replaces those, and keeps the rest. */
function broughtPlanIds(channel: InstallChannel): Set<string> {
  const original = channel.webStore?.blueprint?.original
  return new Set(DEMO_STORES.filter((blueprint) => blueprint.id !== original)
    .flatMap((blueprint) => snapshotFor(channel, blueprint.id, today()).plans.map((plan) => plan.id)))
}

/** The subscriptions a store had before the demo: a demo store's own, whatever theme it runs. */
const seededContracts = (channelId: string): SubscriptionContract[] => historyFor(channelId, today())?.subscriptions ?? []

/**
 * What charging a subscription came to: the renewal's order, or why nothing was
 * taken. `failed` when the renewal could not be sent (its product is gone or out of
 * stock) and that was recorded on the subscription as a failed renewal; a shopper's
 * early Order now records nothing, so it has no `failed`.
 */
export type ChargeResult = { ok: true; order: ContractOrder } | { ok: false; message: string; failed?: rules.FailureReason }

export const useSubscriptionsStore = defineStore('subscriptions', () => {
  const plans = ref<SubscriptionPlan[]>([])
  const contracts = ref<SubscriptionContract[]>([])
  /** What each store lets its subscribers do themselves, by sales channel id. */
  const selfService = ref<Record<string, SelfServiceSettings>>({})

  /** The store's plans as seeded now (inside an action or event: it reads the sales channels store). */
  const reseededPlans = (channelId: string): SubscriptionPlan[] => {
    const channel = demoChannelRecord(channelId)
    return channel ? seededPlans(channel) : []
  }

  // `null` from another tab: it restored the store or applied a theme, so seed it again.
  // v2: plans carry renewal rules and a minimum number of orders (2026-12-07); those saved before are not read again.
  const keptPlans = keepPerChannel('plans', 2, isPlanList, {
    read: (channelId) => rowsOf(plans.value, channelId),
    take: (channelId, saved) => {
      plans.value = withStoreRows(plans.value, channelId, saved ? rowsOf(saved, channelId) : reseededPlans(channelId))
    },
  })
  // v2: Vitaheal's subscriptions are in US dollars (2026-11-26); those saved in kronor are not read again.
  // v3: a subscription keeps its renewal step, its minimum orders and why a renewal failed (2026-12-07); those saved before are not read again.
  const keptContracts = keepPerChannel('subscriptions', 3, isContractList, {
    read: (channelId) => rowsOf(contracts.value, channelId),
    take: (channelId, saved) => {
      contracts.value = withStoreRows(contracts.value, channelId, saved ? rowsOf(saved, channelId).map(rules.withMarks) : seededContracts(channelId))
    },
  })
  const keptSelfService = keepPerChannel('subscription-settings', 1, isSelfServiceSettings, {
    read: (channelId) => selfServiceFor(channelId),
    take: (channelId, saved) => {
      selfService.value[channelId] = copySelfService(saved ?? DEFAULT_SELF_SERVICE)
    },
  })

  /** The stores whose plans and subscriptions are seeded and kept (attachStore): each only once. */
  const attached = new Set<string>()

  /**
   * Seeds a store's plans as the theme it runs now has them and its subscriptions as
   * it had them before the demo, then keeps both: what this browser saved is read,
   * never cleared. A subscription a shopper buys on the store is saved from then on.
   */
  function attachStore(channel: InstallChannel): void {
    if (attached.has(channel.id)) return
    attached.add(channel.id)
    plans.value = withStoreRows(plans.value, channel.id, seededPlans(channel))
    contracts.value = withStoreRows(contracts.value, channel.id, seededContracts(channel.id))
    selfService.value[channel.id] = copySelfService(DEFAULT_SELF_SERVICE)
    keptPlans.attach(channel.id)
    keptContracts.attach(channel.id)
    keptSelfService.attach(channel.id)
  }
  for (const channel of SEEDED_DEMO_CHANNELS) attachStore(channel)

  /** The store's record when it can take a theme (inside an action: it reads the sales channels store). */
  const demoChannel = (channelId: string): InstallChannel | undefined => {
    const channel = demoChannelRecord(channelId)
    return canApplyTheme(channel) ? channel : undefined
  }

  /**
   * Brings a store that can take a theme in with what this browser saved for it,
   * as the app starts (a store made from a theme; src/stores/useDemoStores.ts).
   * Nothing saved is cleared. Does nothing a second time, or for a store that
   * cannot take a theme.
   */
  function attachDemo(channelId: string): void {
    const channel = demoChannel(channelId)
    if (channel) attachStore(channel)
  }

  /**
   * The store's plans follow the theme it runs now (contract: reseedDemo). On its own
   * theme they go back as seeded (a restore, a seed fix). On another theme the plans
   * that theme brings come in, the plans an earlier theme brought go, and the store's
   * own plans, seeded or made in it, stay listed, switched off. Its subscriptions stay,
   * and are kept from now on if they were not yet. A store that cannot take a theme is left alone.
   */
  function reseedDemo(channelId: string): void {
    const channel = demoChannel(channelId)
    if (!channel) return
    attachStore(channel)
    const running = currentBlueprintId(channel, browserStorage())
    const seeded = seededPlans(channel)
    let next = seeded
    if (running && running !== channel.webStore?.blueprint?.original) {
      const brought = broughtPlanIds(channel)
      // Paused, and no longer the one preselected: the plans the theme brings offer their own.
      const own = rowsOf(plans.value, channelId).filter((plan) => !brought.has(plan.id)).map((plan): SubscriptionPlan => ({ ...copy(plan), status: 'Paused', isDefault: false }))
      next = [...own, ...snapshotFor(channel, running, today()).plans]
    }
    plans.value = withStoreRows(plans.value, channelId, next)
    // As seeded: the store follows its seed again. Otherwise the watcher saves the plans it keeps; when
    // they are the ones already shown (a second Apply), the slot already holds them, so it is left alone.
    if (JSON.stringify(next) === JSON.stringify(seeded)) {
      keptPlans.clear(channelId)
      keptPlans.adopt(channelId)
    }
    // What subscribers may do themselves starts again from the defaults.
    keptSelfService.clear(channelId)
    selfService.value[channelId] = copySelfService(DEFAULT_SELF_SERVICE)
    keptSelfService.adopt(channelId)
  }

  /** Puts the store's subscriptions back as seeded (contract: restoreDemoHistory, a restore only). */
  function restoreDemoHistory(channelId: string): void {
    const channel = demoChannel(channelId)
    if (!channel) return
    attachStore(channel)
    keptContracts.clear(channelId)
    contracts.value = withStoreRows(contracts.value, channelId, seededContracts(channelId))
    keptContracts.adopt(channelId)
  }

  /** What a store lets its subscribers do themselves; the defaults for a store that keeps none. */
  function selfServiceFor(channelId: string): SelfServiceSettings {
    return selfService.value[channelId] ?? DEFAULT_SELF_SERVICE
  }

  function saveSelfService(channelId: string, next: SelfServiceSettings): void {
    selfService.value[channelId] = copySelfService(next)
  }

  /** A store's own words about its subscriptions, promising no skip or pause it has switched off. */
  function promiseOn(channelId: string, text: string): string {
    return keptPromises(text, selfServiceFor(channelId))
  }

  /** The plans a shopper can pick for a product in a store, their benefits as the store's self-service settings keep them. */
  function offeredFor(channelId: string, productId: number): SubscriptionPlan[] {
    return plansForProduct(plans.value, channelId, productId)
      .map((plan) => ({ ...plan, benefits: plan.benefits.map((benefit) => promiseOn(channelId, benefit)).filter(Boolean) }))
  }

  /** Every plan a product is attached to, paused ones too, as the admin lists them. */
  function plansWithProduct(productId: number): SubscriptionPlan[] {
    return plans.value.filter((p) => p.productIds.includes(productId))
  }

  /** A store has one preselected plan: making this one the default takes it from the others. */
  function keepOneDefault(plan: SubscriptionPlan): void {
    if (!plan.isDefault) return
    for (const other of plans.value) {
      if (other.id !== plan.id && other.channelId === plan.channelId) other.isDefault = false
    }
  }

  function createPlan(channelId: string, input: PlanInput): SubscriptionPlan {
    const next = plans.value.reduce((max, p) => Math.max(max, Number(/^plan-(\d+)$/.exec(p.id)?.[1] ?? 0)), 0) + 1
    const plan = copy({ ...input, id: `plan-${next}`, channelId })
    plans.value.push(plan)
    keepOneDefault(plan)
    return plan
  }

  function updatePlan(id: string, input: PlanInput): void {
    const index = plans.value.findIndex((p) => p.id === id)
    const current = plans.value[index]
    if (!current) return
    const plan = copy({ ...input, id, channelId: current.channelId })
    plans.value[index] = plan
    keepOneDefault(plan)
  }

  /** Puts a plan with an id of its own in the list, or in place of the one that has it (a store Da Vinci made: src/storeMaker/). */
  function putPlan(plan: SubscriptionPlan): void {
    const index = plans.value.findIndex((p) => p.id === plan.id)
    if (index < 0) plans.value.push(copy(plan))
    else plans.value[index] = copy(plan)
    keepOneDefault(plan)
  }

  function setPlanStatus(id: string, status: PlanStatus): void {
    const plan = plans.value.find((p) => p.id === id)
    if (!plan) return
    plan.status = status
    if (status === 'Active') keepOneDefault(plan)
  }

  function deletePlan(id: string): void {
    plans.value = plans.value.filter((p) => p.id !== id)
  }

  /** How many shoppers hold an active subscription on a plan, or on one of its delivery options. */
  function activeSubscribers(planId: string): number {
    return contracts.value.filter((c) => c.status === 'Active' && isOnPlan(c.plan.id, planId)).length
  }

  /** How many shoppers a plan, or one of its delivery options, still has: everyone who has not cancelled. */
  function subscribersOn(planId: string): number {
    return contracts.value.filter((c) => c.status !== 'Cancelled' && isOnPlan(c.plan.id, planId)).length
  }

  // ── Subscriptions ────────────────────────────────────────────────────
  // What shoppers hold. Both the shopper's page and the admin call these, so a
  // change on one shows on the other, with who made it in the history.

  function contractById(id: string): SubscriptionContract | undefined {
    return contracts.value.find((c) => c.id === id)
  }

  /** One shopper's subscriptions in a store. */
  function contractsOf(channelId: string, email: string): SubscriptionContract[] {
    return rules.contractsFor(contracts.value, channelId, email)
  }

  /** The subscriptions an order started or renewed: one per line it bought on a plan. */
  function contractsOfOrder(orderId: number): SubscriptionContract[] {
    return rules.contractsOfOrder(contracts.value, orderId)
  }

  /** Puts a changed copy in place. Returns whether the rule changed anything. */
  function change(id: string, rule: (contract: SubscriptionContract) => SubscriptionContract): boolean {
    const index = contracts.value.findIndex((c) => c.id === id)
    const current = contracts.value[index]
    if (!current) return false
    const next = rule(current)
    if (next === current) return false
    contracts.value[index] = next
    return true
  }

  /** Puts a subscription back in place as it is given: what a card showed, or what it was before. False when it is not there, or no other. */
  const put = (contract: SubscriptionContract): boolean => change(contract.id, (current) => (JSON.stringify(current) === JSON.stringify(contract) ? current : contract))

  /** What the shopper may do with a subscription today, under its store's self-service settings. */
  function shopperActions(contract: SubscriptionContract) {
    return shopperActionsFor(contract, selfServiceFor(contract.channelId), today())
  }

  const skipNext = (id: string, actor: ContractActor) => change(id, (c) => rules.skipNext(c, today(), actor))
  /** Skips one of the coming deliveries, chosen by its charge date. */
  const skipDate = (id: string, date: string, actor: ContractActor) => change(id, (c) => rules.skipDate(c, date, today(), actor))
  const reschedule = (id: string, date: string, actor: ContractActor) => change(id, (c) => rules.reschedule(c, date, today(), actor))
  const pause = (id: string, actor: ContractActor) => change(id, (c) => rules.pause(c, today(), actor))
  /** Pauses for a number of deliveries (a store that limits a shopper's pause): it starts again by itself. */
  const pauseFor = (id: string, deliveries: number, actor: ContractActor) => change(id, (c) => rules.pauseFor(c, deliveries, today(), actor))
  const resume = (id: string, actor: ContractActor) => change(id, (c) => rules.resume(c, today(), actor))
  const cancel = (id: string, reason: string, actor: ContractActor) => change(id, (c) => rules.cancel(c, reason, today(), actor))
  const setQty = (id: string, qty: number, actor: ContractActor) => change(id, (c) => rules.setQty(c, qty, today(), actor))
  const setAddress = (id: string, address: ContractAddress, actor: ContractActor) => change(id, (c) => rules.setAddress(c, address, today(), actor))

  /** A store's products, hidden ones included: what a renewal can ship. */
  const storeProducts = (channelId: string) => useCommerceStore().products.filter((p) => p.channelIds?.includes(channelId))

  /**
   * What each later delivery would send after a swap to another of the store's
   * products (in `variantId`, when it has a choice): as many as each delivery sends
   * now, at the plan's discount on its price today. Undefined when the store has no
   * such product or variant. The Swap product drawer prices its choice with it.
   */
  function swapStep(contract: SubscriptionContract, productId: number, variantId: number | undefined): RenewalStep | undefined {
    // The discount it was bought at; one saved without it goes by its plan (or delivery option) now.
    const discountPct = contract.plan.discountPct ?? planRow(plans.value, contract.plan.id)?.discountPct ?? 0
    const qty = contract.plan.renewsAs?.qty ?? contract.plan.unitsPerDelivery
    return stepOf(contract, { productId, variantId }, qty, discountPct)
  }

  function stepOf(contract: SubscriptionContract, sent: { productId: number; variantId?: number }, qty: number, discountPct: number): RenewalStep | undefined {
    const product = storeProducts(contract.channelId).find((p) => p.id === sent.productId)
    return product && renewalStepOf(product, { ...(sent.variantId !== undefined ? { variantId: sent.variantId } : {}), qty, discountPct }, contract.currency)
  }

  /**
   * The merchant swaps what each later delivery sends (swapStep). Also the fix for
   * a failed renewal whose product is gone or out of stock; Retry then charges it.
   */
  function swapProduct(id: string, productId: number, variantId: number | undefined, actor: ContractActor = 'merchant'): boolean {
    const contract = contractById(id)
    const step = contract && swapStep(contract, productId, variantId)
    return !!step && change(id, (c) => rules.swapProduct(c, step, today(), actor))
  }

  /** The other plans a subscription's product is sold on, and that it can move to (onPlan). */
  function plansToChangeTo(contract: SubscriptionContract): SubscriptionPlan[] {
    if (contract.productId === null) return []
    return offeredFor(contract.channelId, contract.productId).filter((p) => p.id !== contract.plan.id && onPlan(contract, p.id))
  }

  /**
   * A subscription as a move to another plan (or one of a plan's delivery options) leaves
   * it: what the questions before the move quote, and what changePlan then saves. At that
   * plan's price for the product today, renewing as the new plan's rule for the product
   * says, or still as the product the merchant swapped in, at the new plan's units and
   * discount. The price is the variant it holds; a subscription saved without one goes by
   * its SKU. Undefined when what it sends is no longer sold.
   */
  function onPlan(contract: SubscriptionContract, planId: string, actor: ContractActor = 'merchant'): SubscriptionContract | undefined {
    const found = planRow(plans.value, planId)
    const product = useCommerceStore().products.find((p) => p.id === contract.productId)
    const unit = product
      ? contract.variantId !== undefined
        ? unitPriceOf(product, contract.variantId, contract.currency)
        : parseDecimal(rules.contractUnitPrice(product, contract), contract.currency)
      : null
    if (!found || !product || !unit) return undefined
    const plan = planForProduct(found, product.id)
    const rule = renewalStep(plan, product.id, storeProducts(contract.channelId), contract.currency)
    const swap = contract.plan.swapped ? contract.plan.renewsAs : undefined
    const renewal = swap ? stepOf(contract, swap, rule?.qty ?? plan.unitsPerDelivery, plan.discountPct) : rule
    if (swap && !renewal) return undefined
    return rules.changePlan(contract, plan, unit, today(), actor, renewal)
  }

  /** Moves a subscription to another plan, as onPlan quotes it. */
  const changePlan = (id: string, planId: string, actor: ContractActor): boolean => change(id, (c) => onPlan(c, planId, actor) ?? c)

  /** A checkout just placed its order: each line bought on a plan starts a subscription. */
  function startFromCheckout(session: CheckoutSession, payment: Payment): void {
    const order = session.order
    if (!order) return
    // The line names its product; an older session only has the SKU, looked up
    // within the store, since a theme copied to another store keeps its SKUs.
    const products = useCommerceStore().products.filter((p) => p.channelIds?.includes(session.channelId))
    for (const line of session.lineItems) {
      if (!line.plan) continue
      const number = rules.nextContractNumber(contracts.value)
      contracts.value.unshift(rules.contractFromLine({
        id: `sub-${number.slice(2)}`,
        number,
        channelId: session.channelId,
        customer: { name: session.customer.name, email: session.customer.email, ...(session.customer.address ? { address: { ...session.customer.address } } : {}) },
        productId: line.productId ?? products.find((p) => p.sku === line.sku)?.id ?? null,
        line: {
          product: line.product, sku: line.sku, qty: line.qty, price: line.price, plan: line.plan,
          ...(line.variantId !== undefined ? { variantId: line.variantId } : {}),
          ...(line.variantTitle ? { variantTitle: line.variantTitle } : {}),
        },
        currency: session.amount.currency,
        paymentMethod: payment.methodLabel,
        methodId: session.methodId,
        order: { id: order.id, number: order.orderNumber },
        date: order.date,
      }))
    }
  }

  /** Why the next renewal could not be sent if it were charged now ("Unwind Refill is out of stock"); empty when it can. */
  function sendProblem(contract: SubscriptionContract): string {
    const { blocked } = rules.renewalLine(contract, storeProducts(contract.channelId))
    return blocked ? rules.failureText({ reason: blocked }, contract) : ''
  }

  /**
   * Charges the next delivery now (the merchant's Charge now, the shopper's Order
   * now), or retries a failed one, on the saved payment method. It first checks the
   * product the renewal ships (its renewal step's, else its own): when that is gone
   * or out of stock nothing is taken, and a failed renewal is recorded with the
   * reason when the merchant charged it, it was a retry, or the charge was due. A
   * shopper's early Order now only says why and changes nothing, so it cannot put a
   * healthy subscription on hold (or let them cancel before the plan's minimum).
   * Otherwise it runs through the store's payment provider like a checkout,
   * so the renewal is an order in Commerce, shipping that product, with a payment of its own.
   */
  function chargeNow(id: string, actor: ContractActor = 'merchant'): ChargeResult {
    const contract = contractById(id)
    if (!contract || !rules.allowedActions(contract, actor).some((a) => a === 'charge' || a === 'retry')) {
      return { ok: false, message: 'This subscription can’t be charged in its current state.' }
    }
    const { line: { productId, plan, ...line }, blocked } = rules.renewalLine(contract, storeProducts(contract.channelId))
    if (blocked) {
      const message = `Nothing was charged: ${rules.failureText({ reason: blocked }, contract)}.`
      const due = contract.nextChargeOn !== null && contract.nextChargeOn <= today()
      if (actor !== 'merchant' && contract.status !== 'Payment failed' && !due) return { ok: false, message }
      change(id, (c) => rules.recordFailure(c, blocked, today(), actor))
      return { ok: false, failed: blocked, message }
    }
    const maropay = useMaropayStore()
    const started = maropay.startCheckout({
      channelId: contract.channelId,
      methodId: contract.methodId,
      flow: 'success',
      amount: rules.chargeAmount(contract),
      customer: { name: contract.customer.name, email: contract.customer.email, ...(contract.customer.address ? { address: { ...contract.customer.address } } : {}) },
      lineItems: [{ ...line, plan, ...(productId !== null ? { productId } : {}) }],
      cardLabel: contract.methodId === 'card' ? contract.paymentMethod : null,
      renewalOf: contract.number,
    })
    if (!started.ok) return { ok: false, message: started.error.message }
    const step = maropay.confirmCheckout(started.value.id)
    if (!step.ok) return { ok: false, message: step.error.message }
    const placed = step.value.session.order
    if (!placed) return { ok: false, message: 'The payment didn’t go through, so nothing was taken.' }
    const order = { id: placed.id, number: placed.orderNumber }
    change(id, (c) => rules.recordRenewal(c, order, placed.date, actor))
    return { ok: true, order }
  }

  return {
    plans, offeredFor, plansWithProduct, createPlan, updatePlan, putPlan, setPlanStatus, deletePlan, activeSubscribers, subscribersOn, attachDemo, reseedDemo, restoreDemoHistory,
    selfServiceFor, saveSelfService, promiseOn, shopperActions,
    contracts, contractById, contractsOf, contractsOfOrder, plansToChangeTo, onPlan,
    put, skipNext, skipDate, reschedule, pause, pauseFor, resume, cancel, changePlan, swapStep, swapProduct, setQty, setAddress, startFromCheckout, sendProblem, chargeNow,
  }
})
