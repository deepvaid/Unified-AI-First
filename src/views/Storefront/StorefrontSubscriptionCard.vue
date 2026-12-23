<script lang="ts">
/**
 * The question a subscription card asks before an action happens. The account page
 * keeps one open at a time across all its cards, and closes it on sign-out.
 */
export type SubscriptionQuestion =
  | { action: 'skip'; date: string }
  | { action: 'orderNow' | 'pause' | 'changePlan' | 'quantity' | 'address' | 'cancel' }
</script>

<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue'
import { localDateKey } from '@/maropay/model'
import { useCommerceStore } from '@/stores/useCommerce'
import { MAX_QTY } from '@/stores/useStorefrontCart'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { addressProblems, regionRequired } from '@/storefront/addressRules'
import { placedOn } from '@/storefront/shopperOrders'
import { cancelOpensOn, chargeAmount, deliveryName, deliveryText, failureText, minimumTakenOn, nextAfterCharge, ordersPlaced, sendsText, shopperStatusLabel, swappedSinceFailure, upcomingCharges } from '@/subscriptions/contracts'
import type { ContractAction, ContractAddress, SubscriptionContract } from '@/subscriptions/contracts'
import { deliverySummary, minimumText, ordinal, planTitle } from '@/subscriptions/plans'
import type { SubscriptionPlan } from '@/subscriptions/plans'
import { changesClosed } from '@/subscriptions/settings'
import StorefrontAnchor from './StorefrontAnchor.vue'
import { STOREFRONT } from './storefrontContext'
import { productHandle, storefrontProducts } from './storefrontCatalog'

// One of the shopper's subscriptions, on their account page (/account): what they
// get, what it costs per delivery, what later deliveries send ("Renews as 3 ×
// Unwind Refill" after a starter kit), the next three deliveries, and what they may
// do with it. Order now, skip any of the next three deliveries, pause or resume, change
// plan, quantity or delivery address, cancel with a reason, or try a declined
// payment again: each only as the store's self-service settings and its cutoff
// before a charge allow (subscriptions.shopperActions). A plan's minimum orders
// hold cancelling back, and the card says when it opens; a renewal held because the
// store cannot send the product says so, and is never offered as a payment to retry.
//
// Every action asks first, under the card. The page keeps one question open across
// its cards (`asking`, v-model) and says what happened (`done`) where a screen
// reader hears it. The rules are in src/subscriptions/ (contracts.ts, settings.ts).

const props = defineProps<{
  contract: SubscriptionContract
  /** The question open on this card; null while none is. */
  asking: SubscriptionQuestion | null
}>()

const emit = defineEmits<{
  'update:asking': [question: SubscriptionQuestion | null]
  /** An action was taken (or refused): what to tell the shopper. */
  done: [text: string]
}>()

const storefront = inject(STOREFRONT)!
const commerce = useCommerceStore()
const subscriptions = useSubscriptionsStore()
const formatMoney = storefront.formatExact
/** A day the way the store writes dates, as the orders on the same page: "Dec 5, 2026". */
const dayLabel = (date: string): string => placedOn(date, storefront.ownMoneyFormat.value)
const today = (): string => localDateKey(Date.now())

const c = computed(() => props.contract)
const product = computed(() => commerce.products.find((p) => p.id === c.value.productId))
/** Its page, only when the store's shoppers see the product (the list the product page opens from). */
const productHref = computed(() => {
  const p = product.value
  return p && storefrontProducts(commerce.products, c.value.channelId).some((sold) => sold.id === p.id) ? `/products/${productHandle(p)}` : null
})

// ── What they may do ─────────────────────────────────────────────────

const settings = computed(() => subscriptions.selfServiceFor(c.value.channelId))
const actions = computed(() => subscriptions.shopperActions(c.value))
/** A store that shows prices to approved trade buyers only shows this shopper none, and no way to order (storefrontContext). */
const pricesShown = computed(() => storefront.trade.pricesShown.value)
/** The actions that name a price or place an order. */
const PRICED: ContractAction[] = ['charge', 'retry', 'changePlan', 'quantity']
function can(action: ContractAction): boolean {
  return actions.value.includes(action) && (action !== 'changePlan' || subscriptions.plansToChangeTo(c.value).length > 0)
    && (pricesShown.value || !PRICED.includes(action))
}

/** The next three charge dates while it runs; any one can be skipped. */
const upcoming = computed(() => (c.value.status === 'Active' ? upcomingCharges(c.value, 3) : []))

/** The plan's minimum still holds cancelling back: when it opens. Empty once it is met. */
const cancelNote = computed(() => {
  const min = c.value.plan.minOrders ?? 0
  if (c.value.status === 'Cancelled' || can('cancel') || min <= 1 || ordersPlaced(c.value) >= min) return ''
  const opens = c.value.status === 'Active' ? cancelOpensOn(c.value) : null
  return `You can cancel once your ${ordinal(min)} delivery is charged${opens ? `, on ${dayLabel(opens)}` : ''}.`
})

/** The store's cutoff has passed for the coming delivery: why skip, pause and the other changes are gone. */
const closedNote = computed(() => {
  const days = settings.value.cutoffDays
  if (c.value.status !== 'Active' || !changesClosed(c.value, settings.value, today())) return ''
  return `It’s too late to change your ${dayLabel(c.value.nextChargeOn!)} delivery: changes close ${days} ${days === 1 ? 'day' : 'days'} before each one.`
})

/** Why the last renewal was not charged, as the shopper reads it. */
const alert = computed(() => {
  if (c.value.status !== 'Payment failed') return ''
  const reason = c.value.failure?.reason ?? 'payment'
  if (reason !== 'payment' && swappedSinceFailure(c.value)) return `${failureText(c.value.failure ?? { reason }, c.value)}, so we changed the product: your next delivery sends ${sendsText(c.value)}. It is on hold and nothing has been charged yet.`
  switch (reason) {
    case 'payment': return `We couldn’t take your last payment with ${c.value.paymentMethod}, so your delivery is on hold.`
    case 'out_of_stock': return `${failureText(c.value.failure ?? { reason }, c.value)}, so your delivery is on hold and nothing was charged. You can wait for it to come back, or cancel.`
    case 'product_removed': return `${failureText(c.value.failure ?? { reason }, c.value)}, so your delivery is on hold and nothing was charged. Write to us to choose another product, or cancel.`
  }
})

/** What another plan comes to, quoted from the subscription as the change would leave it, with the minimum it takes on. */
function termsOn(plan: SubscriptionPlan): string {
  const moved = subscriptions.onPlan(c.value, plan.id)!
  return [
    // A delivery option's name already says how often it comes.
    plan.optionOf && c.value.qty === 1 ? '' : deliveryText(moved),
    moved.plan.renewsAs ? `sends ${sendsText(moved)}` : '',
    `${formatMoney(chargeAmount(moved))} per delivery`,
    minimumTakenOn(c.value, plan) ? minimumText(plan) : '',
  ].filter(Boolean).join(' · ')
}

// ── The question under the card ──────────────────────────────────────

const ids = computed(() => `sf-sub-${c.value.id}`)
const planId = ref('')
const reason = ref('')
const pauseCount = ref(1)
const qty = ref(1)
const address = ref<ContractAddress>({ line1: '', city: '', region: '', postalCode: '', country: '' })
/** Set once Save address was pressed: each field then says what is wrong with it. */
const addressTried = ref(false)
const addressErrors = computed(() => (addressTried.value ? addressProblems(address.value) : {}))

function ask(question: SubscriptionQuestion): void {
  emit('update:asking', question)
}

// The question takes focus as it opens, and the button that asked it gets it back when it is closed unanswered.
const card = ref<HTMLElement | null>(null)
let asker: HTMLElement | null = null
const ASK_LABELS: Record<SubscriptionQuestion['action'], string> = {
  skip: 'Skip a delivery', orderNow: 'Order now', pause: 'Pause', changePlan: 'Change plan', quantity: 'Change quantity', address: 'Change address', cancel: 'Cancel subscription',
}
const askBlock = computed(() => ({ role: 'group', tabindex: -1, 'aria-label': props.asking ? ASK_LABELS[props.asking.action] : undefined }))

async function close(): Promise<void> {
  emit('update:asking', null)
  await nextTick()
  asker?.focus()
}

function isOpen(action: SubscriptionQuestion['action'], date?: string): boolean {
  return props.asking?.action === action && (props.asking.action !== 'skip' || props.asking.date === date)
}

// Each question opens on the subscription as it is now.
watch(() => props.asking, async (question, was) => {
  if (!question) return
  planId.value = subscriptions.plansToChangeTo(c.value)[0]?.id ?? ''
  reason.value = settings.value.cancelReasons[0] ?? ''
  pauseCount.value = 1
  qty.value = c.value.qty
  address.value = { ...(c.value.customer.address ?? { line1: '', city: '', region: '', postalCode: '', country: storefront.checkout.value.countries[0] ?? '' }) }
  addressTried.value = false
  // Not for a card that is drawn with its question open.
  if (was === undefined) return
  await nextTick()
  asker = card.value?.querySelector<HTMLElement>('[aria-expanded="true"]') ?? null
  card.value?.querySelector<HTMLElement>('.sf-sub__ask')?.focus()
}, { immediate: true })

const latest = () => subscriptions.contractById(c.value.id)!

// ── The actions ──────────────────────────────────────────────────────

function skip(date: string): void {
  const wasNext = date === c.value.nextChargeOn
  if (!subscriptions.skipDate(c.value.id, date, 'customer')) return
  emit('done', wasNext
    ? `Skipped. Your next ${deliveryName(c.value)} is now ${dayLabel(latest().nextChargeOn!)}.`
    : `Skipped the delivery of ${dayLabel(date)}. Your next ${deliveryName(c.value)} is still ${dayLabel(latest().nextChargeOn!)}.`)
}

/** Order now, and Try the payment again: the next delivery is charged now and its order placed, or the card says why not. */
function charge(): void {
  const amount = formatMoney(chargeAmount(c.value))
  const result = subscriptions.chargeNow(c.value.id, 'customer')
  emit('done', result.ok
    ? `Thank you. We took ${amount} with ${c.value.paymentMethod} and placed order ${result.order.number}: ${sendsText(c.value)}.`
    : result.message)
}

/** A store that limits a pause pauses for a number of deliveries; otherwise until the shopper resumes. */
const pauseLimit = computed(() => settings.value.maxPauseDeliveries)
const pauseEndsOn = computed(() => upcomingCharges(c.value, pauseCount.value + 1)[pauseCount.value])

function pause(): void {
  if (pauseLimit.value) {
    const count = pauseCount.value
    if (subscriptions.pauseFor(c.value.id, count, 'customer')) {
      emit('done', `Paused for ${count} ${count === 1 ? 'delivery' : 'deliveries'}. Your next ${deliveryName(c.value)} is ${dayLabel(latest().nextChargeOn!)}.`)
    }
    return
  }
  if (subscriptions.pause(c.value.id, 'customer')) emit('done', `Your ${c.value.product} subscription is paused. Nothing is charged or sent until you resume it.`)
}

function resume(): void {
  if (!subscriptions.resume(c.value.id, 'customer')) return
  emit('done', `Welcome back. Your next ${deliveryName(c.value)} is ${dayLabel(latest().nextChargeOn!)}.`)
}

function changePlan(): void {
  if (!subscriptions.changePlan(c.value.id, planId.value, 'customer')) return
  const now = latest()
  // A delivery option keeps its plan's name: what changed is how often it comes.
  const what = now.plan.byFrequency ? `now comes ${deliverySummary(now.plan)}` : `is now on ${now.plan.name}`
  emit('done', `Your ${c.value.product} subscription ${what}: ${formatMoney(chargeAmount(now))} per delivery, from ${dayLabel(now.nextChargeOn!)}.`)
}

const qtyValid = computed(() => Number.isInteger(qty.value) && qty.value >= 1 && qty.value <= MAX_QTY)

function changeQty(): void {
  if (!qtyValid.value) return
  if (qty.value === c.value.qty) {
    void close()
    return
  }
  if (!subscriptions.setQty(c.value.id, qty.value, 'customer')) return
  const now = latest()
  emit('done', `Updated. Each delivery now sends ${sendsText(now)} for ${formatMoney(chargeAmount(now))}, from ${dayLabel(now.nextChargeOn!)}.`)
}

const regionLabel = computed(() => storefront.checkout.value.regionLabel)
const postcodeLabel = computed(() => (address.value.country === 'United States' ? 'ZIP code' : 'Postcode'))
const countries = computed(() => {
  const list = storefront.checkout.value.countries
  return address.value.country && !list.includes(address.value.country) ? [...list, address.value.country] : list
})

function changeAddress(): void {
  const a = address.value
  addressTried.value = true
  if (Object.keys(addressErrors.value).length) {
    void nextTick(() => card.value?.querySelector<HTMLElement>('.sf-sub__ask [aria-invalid="true"]')?.focus())
    return
  }
  if (!subscriptions.setAddress(c.value.id, a, 'customer')) {
    void close()
    return
  }
  emit('done', `Your ${c.value.product} subscription now delivers to ${a.line1.trim()}, ${a.city.trim()}.`)
}

function cancel(): void {
  if (subscriptions.cancel(c.value.id, reason.value, 'customer')) emit('done', `Your ${c.value.product} subscription is cancelled. Nothing more will be charged.`)
}
</script>

<template>
  <article ref="card" class="sf-sub" :class="{ 'sf-sub--ended': c.status === 'Cancelled', 'sf-sub--sections': storefront.sectionsDrawing.value }" :aria-labelledby="`${ids}-name`" @keydown.esc="asking && close()">
    <div class="sf-sub__top">
      <span class="sf-sub__thumb" aria-hidden="true">
        <img v-if="product?.imageUrls?.[0]" :src="product.imageUrls[0]" alt="">
        <v-icon v-else size="28">package</v-icon>
      </span>
      <div class="sf-sub__what">
        <h3 :id="`${ids}-name`" class="sf-sub__name">
          <StorefrontAnchor v-if="productHref" :href="productHref">{{ c.product }}</StorefrontAnchor>
          <template v-else>{{ c.product }}</template>
        </h3>
        <p class="sf-muted"><template v-if="c.variantTitle">{{ c.variantTitle }} · </template>{{ c.plan.name }} · {{ deliveryText(c) }}</p>
      </div>
      <span class="sf-sub__status" :class="`sf-sub__status--${c.status.toLowerCase().replace(' ', '-')}`">{{ shopperStatusLabel(c) }}</span>
    </div>

    <p v-if="alert" class="sf-sub__alert" role="alert">
      <v-icon size="18" aria-hidden="true">circle-alert</v-icon>
      <span>{{ alert }}</span>
    </p>

    <dl class="sf-sub__facts">
      <div v-if="c.status === 'Active'"><dt>Next delivery</dt><dd>{{ dayLabel(c.nextChargeOn!) }}</dd></div>
      <div v-else-if="c.status === 'Paused'"><dt>Next delivery</dt><dd>Paused</dd></div>
      <div v-else-if="c.status === 'Payment failed'"><dt>{{ c.failure && c.failure.reason !== 'payment' ? 'Delivery due' : 'Payment due' }}</dt><dd>{{ dayLabel(c.nextChargeOn!) }}</dd></div>
      <div v-else><dt>Ended</dt><dd>{{ dayLabel(c.history[0]!.date) }}</dd></div>
      <div v-if="pricesShown"><dt>Per delivery</dt><dd>{{ formatMoney(chargeAmount(c)) }}</dd></div>
      <div v-if="c.plan.renewsAs"><dt>Renews as</dt><dd>{{ sendsText(c) }}</dd></div>
      <div><dt>Paid with</dt><dd>{{ c.paymentMethod }}</dd></div>
      <div><dt>Subscription</dt><dd>{{ c.number }}</dd></div>
    </dl>

    <section v-if="upcoming.length" class="sf-sub__next" :aria-labelledby="`${ids}-next`">
      <h4 :id="`${ids}-next`" class="sf-sub__next-title">Next deliveries</h4>
      <ul class="sf-sub__dates">
        <li v-for="date in upcoming" :key="date" class="sf-sub__date">
          <span>{{ dayLabel(date) }}</span>
          <button v-if="can('skip')" type="button" class="sf-sub__link" :aria-expanded="isOpen('skip', date)" @click="ask({ action: 'skip', date })">
            Skip<span class="sf-sub__sr"> the delivery of {{ dayLabel(date) }}</span>
          </button>
        </li>
      </ul>
    </section>

    <p v-if="closedNote" class="sf-sub__note sf-muted">{{ closedNote }}</p>
    <p v-if="cancelNote" class="sf-sub__note sf-muted">{{ cancelNote }}</p>

    <div v-if="actions.length" class="sf-sub__actions">
      <button v-if="can('retry')" type="button" class="sf-button" @click="charge">Try the payment again</button>
      <button v-if="can('resume')" type="button" class="sf-button" @click="resume">Resume subscription</button>
      <button v-if="can('charge')" type="button" class="sf-button" :aria-expanded="isOpen('orderNow')" @click="ask({ action: 'orderNow' })">Order now</button>
      <button v-if="can('pause')" type="button" class="sf-button sf-button--secondary" :aria-expanded="isOpen('pause')" @click="ask({ action: 'pause' })">Pause</button>
      <button v-if="can('changePlan')" type="button" class="sf-button sf-button--secondary" :aria-expanded="isOpen('changePlan')" @click="ask({ action: 'changePlan' })">Change plan</button>
      <button v-if="can('quantity')" type="button" class="sf-button sf-button--secondary" :aria-expanded="isOpen('quantity')" @click="ask({ action: 'quantity' })">Change quantity</button>
      <button v-if="can('address')" type="button" class="sf-button sf-button--secondary" :aria-expanded="isOpen('address')" @click="ask({ action: 'address' })">Change address</button>
      <button v-if="can('cancel')" type="button" class="sf-sub__link sf-sub__cancel" :aria-expanded="isOpen('cancel')" @click="ask({ action: 'cancel' })">Cancel subscription</button>
    </div>

    <!-- The question each action asks before it happens. -->
    <div v-if="asking?.action === 'skip'" v-bind="askBlock" class="sf-sub__ask">
      <p>
        Skip the delivery of <strong>{{ dayLabel(asking.date) }}</strong>?
        <template v-if="asking.date === c.nextChargeOn && upcoming[1]">Your next one will be {{ dayLabel(upcoming[1]) }}, and nothing is charged before then.</template>
        <template v-else>Your other deliveries stay as they are.</template>
      </p>
      <div class="sf-sub__ask-actions">
        <button type="button" class="sf-button" @click="skip(asking.date)">Skip this delivery</button>
        <button type="button" class="sf-button sf-button--secondary" @click="close">Keep it</button>
      </div>
    </div>

    <div v-else-if="asking?.action === 'orderNow'" v-bind="askBlock" class="sf-sub__ask">
      <p>
        Order your next delivery now? We take <strong>{{ formatMoney(chargeAmount(c)) }}</strong> with {{ c.paymentMethod }} today and send {{ sendsText(c) }}.
        The delivery after it is on {{ dayLabel(nextAfterCharge(c, today())) }}.
      </p>
      <div class="sf-sub__ask-actions">
        <button type="button" class="sf-button" @click="charge">Order now</button>
        <button type="button" class="sf-button sf-button--secondary" @click="close">Not now</button>
      </div>
    </div>

    <form v-else-if="asking?.action === 'pause'" v-bind="askBlock" class="sf-sub__ask" @submit.prevent="pause">
      <template v-if="pauseLimit">
        <label class="sf-field">
          Pause for
          <select v-model.number="pauseCount" class="sf-input">
            <option v-for="n in pauseLimit" :key="n" :value="n">{{ n }} {{ n === 1 ? 'delivery' : 'deliveries' }}</option>
          </select>
        </label>
        <p v-if="pauseEndsOn">Nothing is charged or sent until {{ dayLabel(pauseEndsOn) }}, when your deliveries start again by themselves.</p>
      </template>
      <p v-else>Pause this subscription? Nothing is charged or sent until you resume it, and you can resume whenever you like.</p>
      <div class="sf-sub__ask-actions">
        <button type="submit" class="sf-button">Pause subscription</button>
        <button type="button" class="sf-button sf-button--secondary" @click="close">Keep it running</button>
      </div>
    </form>

    <form v-else-if="asking?.action === 'changePlan'" v-bind="askBlock" class="sf-sub__ask" @submit.prevent="changePlan">
      <fieldset class="sf-sub__choices">
        <legend>Change to</legend>
        <label v-for="plan in subscriptions.plansToChangeTo(c)" :key="plan.id" class="sf-sub__choice">
          <input v-model="planId" type="radio" :name="`${ids}-plan`" :value="plan.id">
          <span>
            <strong>{{ planTitle(plan) }}</strong>
            <span class="sf-muted">{{ termsOn(plan) }}</span>
          </span>
        </label>
      </fieldset>
      <p class="sf-muted">The new plan starts with your next delivery, on {{ dayLabel(c.nextChargeOn!) }}.</p>
      <div class="sf-sub__ask-actions">
        <button type="submit" class="sf-button">Change plan</button>
        <button type="button" class="sf-button sf-button--secondary" @click="close">Keep my plan</button>
      </div>
    </form>

    <form v-else-if="asking?.action === 'quantity'" v-bind="askBlock" class="sf-sub__ask" @submit.prevent="changeQty">
      <label class="sf-field sf-sub__qty">
        Quantity
        <input
          v-model.number="qty"
          class="sf-input"
          type="number"
          inputmode="numeric"
          min="1"
          :max="MAX_QTY"
          :aria-invalid="!qtyValid"
          :aria-describedby="`${ids}-qty-said`"
        >
      </label>
      <p v-if="qtyValid" :id="`${ids}-qty-said`">Each delivery then sends {{ sendsText({ ...c, qty }) }} for {{ formatMoney(chargeAmount({ ...c, qty })) }}, from {{ dayLabel(c.nextChargeOn!) }}.</p>
      <p v-else :id="`${ids}-qty-said`" class="sf-field__error">Enter a whole number from 1 to {{ MAX_QTY }}.</p>
      <div class="sf-sub__ask-actions">
        <button type="submit" class="sf-button">Change quantity</button>
        <button type="button" class="sf-button sf-button--secondary" @click="close">Keep it as it is</button>
      </div>
    </form>

    <form v-else-if="asking?.action === 'address'" v-bind="askBlock" class="sf-sub__ask" novalidate @submit.prevent="changeAddress">
      <p>Where should your deliveries go from your next one, on {{ dayLabel(c.nextChargeOn!) }}?</p>
      <div class="sf-sub__fields">
        <div class="sf-field sf-sub__full">
          <label :for="`${ids}-line1`">Street address</label>
          <input :id="`${ids}-line1`" v-model="address.line1" class="sf-input" autocomplete="address-line1" :aria-invalid="!!addressErrors.line1" :aria-describedby="addressErrors.line1 ? `${ids}-line1-err` : undefined">
          <span v-if="addressErrors.line1" :id="`${ids}-line1-err`" class="sf-field__error">{{ addressErrors.line1 }}</span>
        </div>
        <div class="sf-field">
          <label :for="`${ids}-city`">City</label>
          <input :id="`${ids}-city`" v-model="address.city" class="sf-input" autocomplete="address-level2" :aria-invalid="!!addressErrors.city" :aria-describedby="addressErrors.city ? `${ids}-city-err` : undefined">
          <span v-if="addressErrors.city" :id="`${ids}-city-err`" class="sf-field__error">{{ addressErrors.city }}</span>
        </div>
        <div v-if="regionLabel || regionRequired(address.country)" class="sf-field">
          <label :for="`${ids}-region`">{{ regionLabel ?? 'State' }}{{ regionRequired(address.country) ? '' : ' (optional)' }}</label>
          <input :id="`${ids}-region`" v-model="address.region" class="sf-input" autocomplete="address-level1" :aria-invalid="!!addressErrors.region" :aria-describedby="addressErrors.region ? `${ids}-region-err` : undefined">
          <span v-if="addressErrors.region" :id="`${ids}-region-err`" class="sf-field__error">{{ addressErrors.region }}</span>
        </div>
        <div class="sf-field">
          <label :for="`${ids}-postalCode`">{{ postcodeLabel }}</label>
          <input :id="`${ids}-postalCode`" v-model="address.postalCode" class="sf-input" autocomplete="postal-code" :aria-invalid="!!addressErrors.postalCode" :aria-describedby="addressErrors.postalCode ? `${ids}-postalCode-err` : undefined">
          <span v-if="addressErrors.postalCode" :id="`${ids}-postalCode-err`" class="sf-field__error">{{ addressErrors.postalCode }}</span>
        </div>
        <label class="sf-field">
          Country
          <select v-model="address.country" class="sf-input" autocomplete="country-name">
            <option v-for="country in countries" :key="country">{{ country }}</option>
          </select>
        </label>
      </div>
      <div class="sf-sub__ask-actions">
        <button type="submit" class="sf-button">Save address</button>
        <button type="button" class="sf-button sf-button--secondary" @click="close">Keep my address</button>
      </div>
    </form>

    <form v-else-if="asking?.action === 'cancel'" v-bind="askBlock" class="sf-sub__ask" @submit.prevent="cancel">
      <fieldset class="sf-sub__choices">
        <legend>Why are you cancelling?</legend>
        <label v-for="option in settings.cancelReasons" :key="option" class="sf-sub__choice">
          <input v-model="reason" type="radio" :name="`${ids}-reason`" :value="option">
          <span>{{ option }}</span>
        </label>
      </fieldset>
      <p class="sf-muted">Cancelling stops every future charge.<template v-if="can('pause')"> To take a break instead, pause it.</template></p>
      <div class="sf-sub__ask-actions">
        <button type="submit" class="sf-button">Cancel subscription</button>
        <button type="button" class="sf-button sf-button--secondary" @click="close">Keep my subscription</button>
      </div>
    </form>
  </article>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. Every painted surface
   here sets its own text colour, so a dark theme cannot put dark text on it. */
.sf-sub {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px;
  border: 1px solid var(--sf-input-border, #c9c9c9);
  border-radius: var(--sf-radius, 8px);
}

.sf-sub--ended .sf-sub__thumb {
  opacity: 0.6;
}

.sf-sub__top {
  display: flex;
  align-items: center;
  gap: 16px;
}

.sf-sub__thumb {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  overflow: hidden;
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-surface, #f7f7f5);
  color: #5f5f5f;
}

.sf-sub__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sf-sub__what {
  flex: 1;
  min-width: 0;
}

.sf-sub__what p {
  margin: 4px 0 0;
  font-size: 14px;
}

.sf-sub__name {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.sf-sub__name a {
  color: inherit;
  text-decoration: none;
}

.sf-sub__name a:hover,
.sf-sub__name a:focus-visible {
  text-decoration: underline;
}

.sf-sub__status {
  flex-shrink: 0;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

.sf-sub__status--active {
  background: #e3f2e6;
  color: #1b4d20;
}

.sf-sub__status--paused {
  background: #fff1cc;
  color: #6b4300;
}

.sf-sub__status--cancelled {
  background: #ececec;
  color: #3d3d3d;
}

.sf-sub__status--payment-failed {
  background: #fde4e4;
  color: #8f1414;
}

.sf-sub__alert {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0;
  padding: 12px 14px;
  border-radius: var(--sf-corner, 8px);
  background: #fde4e4;
  color: #8f1414;
  font-size: 14px;
}

.sf-sub__facts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin: 0;
}

.sf-sub__facts dt {
  color: var(--sf-muted, #5f5f5f);
  font-size: 13px;
}

.sf-sub__facts dd {
  margin: 2px 0 0;
  font-size: 15px;
  font-weight: 600;
}

/* The next three deliveries, each with its own Skip. */
.sf-sub__next-title {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 600;
}

.sf-sub__dates {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 15px;
}

.sf-sub__date {
  display: inline-flex;
  align-items: baseline;
  gap: 10px;
}

.sf-sub__date .sf-sub__link {
  font-size: 14px;
}

.sf-sub__note {
  margin: 0;
  font-size: 14px;
}

.sf-sub__link {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.sf-sub__link:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-sub__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.sf-sub__actions,
.sf-sub__ask-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.sf-sub__actions .sf-button,
.sf-sub__ask-actions .sf-button {
  height: 44px;
  padding: 0 18px;
  font-size: 14px;
}

.sf-sub__cancel {
  margin-left: auto;
  font-size: 14px;
}

.sf-sub__ask {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-surface, #f7f7f5);
  color: #121011;
}

.sf-sub__ask:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-sub__ask p {
  margin: 0;
}

.sf-sub__ask .sf-muted {
  color: #5f5f5f;
}

/* The question sits on its own light surface, so its buttons keep the theme's
   brand colour but the secondary one takes this surface's text colour. */
.sf-sub__ask .sf-button--secondary {
  color: #121011 !important;
}

/* Its fields keep their own light fill and ink on that surface, whatever the theme. */
.sf-sub__ask .sf-input {
  background: #ffffff;
  color: #121011;
}

.sf-sub__qty {
  max-width: 160px;
}

.sf-sub__fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.sf-sub__full {
  grid-column: 1 / -1;
}

.sf-sub__choices {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.sf-sub__choices legend {
  margin-bottom: 10px;
  padding: 0;
  font-weight: 600;
}

.sf-sub__choice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  cursor: pointer;
}

.sf-sub__choice input {
  width: 18px;
  height: 18px;
  margin: 2px 0 0;
  flex-shrink: 0;
  accent-color: var(--sf-brand, #121011);
}

.sf-sub__choice > span {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* ── The sections drawing ─────────────────────────────────────────
   Card headings in the theme's heading type; the subscription states in the
   theme's surface and text, their meaning in the dot's colour. */
.sf-sub--sections .sf-sub__name {
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-size: 24px;
  font-weight: var(--sf-heading-weight, 600);
  line-height: 1.2;
  text-transform: var(--sf-heading-case, none);
}

.sf-sub--sections .sf-sub__status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--sf-divider, #e3e3e0);
  border-radius: var(--sf-corner, 999px);
  background: var(--sf-surface, #f7f7f5);
  color: var(--sf-text, #121011);
  font-weight: 500;
}

.sf-sub--sections .sf-sub__status::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--sf-muted, #5f5f5f);
}

.sf-sub--sections .sf-sub__status--active::before { background: #2e6b34; }
.sf-sub--sections .sf-sub__status--paused::before { background: #8a5a00; }
.sf-sub--sections .sf-sub__status--payment-failed::before { background: #b3261e; }

@media (max-width: 640px) {
  .sf-sub {
    padding: 16px;
  }

  .sf-sub__top {
    flex-wrap: wrap;
  }

  .sf-sub__thumb {
    width: 56px;
    height: 56px;
  }

  .sf-sub__facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sf-sub__fields {
    grid-template-columns: 1fr;
  }

  .sf-sub__cancel {
    margin-left: 0;
  }
}
</style>
