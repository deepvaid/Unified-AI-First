<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCommerceStore } from '@/stores/useCommerce'
import { useDemoStores } from '@/stores/useDemoStores'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { useProductStores } from '@/composables/useProductStores'
import { useRenewalCharge } from '@/composables/useRenewalCharge'
import { useToast } from '@/composables/useToast'
import { productPicture } from '@/utils/productPicture'
import { keepFocusOnPage } from '@/utils/returnFocus'
import { localDateKey } from '@/maropay/model'
import { addressProblems, countryName, regionRequired } from '@/storefront/addressRules'
import { formatStorePrice } from '@/storefront/price'
import { MAX_QTY } from '@/storefront/cart'
import { lineVariantText } from '@/storefront/shopperOrders'
import { allowedActions, cancelOpensOn, chargeAmount, dayLabel, deliveryText, failedChargeText, failureText, minimumTakenOn, nextAfterCharge, ordersPlaced, rescheduleError, sendsText, statusLabel, swappedSinceFailure } from '@/subscriptions/contracts'
import type { ContractAction, ContractAddress, ContractEvent } from '@/subscriptions/contracts'
import { ordinal, planTitle } from '@/subscriptions/plans'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpErrorState from '@/components/MpErrorState.vue'

/**
 * One subscription, as the merchant sees it: who holds it, what they get, when
 * they are charged next, how they pay, and everything that has happened to it.
 * The actions are the same ones the shopper has on the store's /account page,
 * plus the merchant's own: move the charge date, swap the product renewals send,
 * cancel before the plan's minimum orders, and charge now (which checks the
 * product first and places a renewal order). Rules: src/subscriptions/contracts.ts.
 */
const route = useRoute()
const router = useRouter()
const commerce = useCommerceStore()
const subscriptions = useSubscriptionsStore()
const demoStores = useDemoStores()
const toast = useToast()
const renewals = useRenewalCharge()

const accountId = computed(() => String(route.params.accountId ?? '2000290'))
const contract = computed(() => subscriptions.contractById(String(route.params.subscriptionId)))
const listRoute = computed(() => ({ name: 'Subscribers', params: { accountId: accountId.value } }))

const stores = useProductStores(accountId).stores
const store = computed(() => stores.value.find((s) => s.id === contract.value?.channelId))
const product = computed(() => commerce.products.find((p) => p.id === contract.value?.productId))
const price = computed(() => (contract.value ? formatStorePrice(chargeAmount(contract.value), store.value?.webStore?.locale) : ''))
/** The choice it was bought in, as an order line reads it ("Can"); empty when it had none. */
const choice = computed(() => (contract.value?.variantTitle
  ? lineVariantText(product.value, { sku: contract.value.sku, variantTitle: contract.value.variantTitle })
  : ''))

function can(action: ContractAction): boolean {
  return !!contract.value && allowedActions(contract.value).includes(action)
}

/** The plan's minimum orders, while it still holds the customer: how many are placed, and when cancelling opens (only while it runs: a held or paused one has no date ahead to count from). */
const commitment = computed(() => {
  const c = contract.value
  const min = c?.plan.minOrders ?? 0
  if (!c || min <= 1 || c.status === 'Cancelled') return null
  const placed = ordersPlaced(c)
  return placed < min ? { min, placed, opensOn: c.status === 'Active' ? cancelOpensOn(c) : null } : null
})

const facts = computed(() => {
  const c = contract.value
  if (!c) return []
  const min = c.plan.minOrders ?? 0
  const placed = ordersPlaced(c)
  const orders = min <= 1 ? String(placed) : placed < min ? `${placed} of ${min} before cancelling` : `${placed}: the ${min}-order minimum is met`
  return [
    { label: 'Next charge', value: c.status === 'Active' ? dayLabel(c.nextChargeOn!) : c.status === 'Payment failed' ? failedChargeText(c, today()) : c.status === 'Paused' ? 'Paused' : 'None' },
    { label: 'Per delivery', value: price.value },
    { label: 'Delivery', value: deliveryText(c) },
    ...(c.plan.renewsAs ? [{ label: 'Renews as', value: sendsText(c) }] : []),
    { label: 'Orders', value: orders },
    { label: 'Started', value: dayLabel(c.startedOn) },
    { label: 'Store', value: store.value?.name ?? '—' },
  ]
})

/** Why the last renewal was not charged, and what the merchant can do about it. */
const failure = computed(() => {
  const c = contract.value
  if (c?.status !== 'Payment failed') return null
  const reason = c.failure?.reason ?? 'payment'
  const why = failureText(c.failure ?? { reason }, c)
  const due = c.nextChargeOn ? ` due ${dayLabel(c.nextChargeOn)}` : ''
  const tries = c.failure
    ? `Tried ${c.failure.attempts} ${c.failure.attempts === 1 ? 'time' : 'times'}. ${c.failure.nextRetryOn ? `Next retry ${dayLabel(c.failure.nextRetryOn)}.` : 'No more retries are planned.'}`
    : ''
  if (reason !== 'payment' && swappedSinceFailure(c)) {
    const problem = subscriptions.sendProblem(c)
    return problem
      ? { reason, title: 'The product was changed, but this renewal still can’t be sent', text: `${problem}, so a retry would not charge or send anything. Swap the product again, or retry once it is back in stock.` }
      : {
          reason, title: 'The product was changed: this renewal can be retried',
          text: `${why}, so the renewal${due} was not charged or sent. It now sends ${sendsText(c)}. Retry it to check the stock and charge ${c.paymentMethod}.`,
        }
  }
  switch (reason) {
    case 'payment': return {
      reason, title: 'The last renewal payment failed',
      text: `${why}, so the renewal${due} was not charged or sent. ${tries} Retry the payment, or ask the customer to pay again from their account page.`,
    }
    case 'out_of_stock': return {
      reason, title: 'The last renewal is on hold: out of stock',
      text: `${why}, so the renewal${due} was not charged or sent. ${tries} Retry once it is back in stock (Retry checks the stock again), or swap the product renewals send.`,
    }
    case 'product_removed': return {
      reason, title: 'The last renewal is on hold: product no longer sold',
      text: `${why}, so the renewal${due} was not charged or sent. Swap the product renewals send, then retry.`,
    }
  }
})

const address = computed(() => {
  const a = contract.value?.customer.address
  if (!a) return []
  // An address with a state reads "San Francisco, CA 94105"; one without (Sweden) "114 51 Stockholm", as it is written there.
  const place = a.region ? `${a.city}, ${[a.region, a.postalCode].filter(Boolean).join(' ')}` : [a.postalCode, a.city].filter(Boolean).join(' ')
  return [a.line1, place, a.country].filter(Boolean)
})

const WHO: Record<ContractEvent['actor'], string> = { customer: 'By the customer', merchant: 'By the store' }

function orderRoute(event: ContractEvent) {
  return event.order ? { name: 'OrderDetail', params: { accountId: accountId.value, orderId: String(event.order.id) } } : undefined
}

function nextDate(): string {
  return dayLabel(subscriptions.contractById(contract.value!.id)!.nextChargeOn!)
}

// ── Skip, pause, resume ──────────────────────────────────────────────
function skip(): void {
  if (contract.value && subscriptions.skipNext(contract.value.id, 'merchant')) toast.success(`Next delivery skipped. Next charge ${nextDate()}.`)
}

function pause(): void {
  if (!contract.value || !subscriptions.pause(contract.value.id, 'merchant')) return
  toast.success('Subscription paused. Nothing is charged or sent until it is resumed.')
  void keepFocusOnPage()
}

function resume(): void {
  if (!contract.value || !subscriptions.resume(contract.value.id, 'merchant')) return
  toast.success(`Subscription resumed. Next charge ${nextDate()}.`)
  void keepFocusOnPage()
}

// ── Change date ──────────────────────────────────────────────────────
const dateDrawer = ref(false)
const newDate = ref('')
const dateTried = ref(false)
const today = (): string => localDateKey(Date.now())
const dateError = computed(() => (dateTried.value ? rescheduleError(newDate.value, today()) : null))

function openDate(): void {
  newDate.value = contract.value?.nextChargeOn ?? ''
  dateTried.value = false
  dateDrawer.value = true
}

function saveDate(): void {
  dateTried.value = true
  if (!contract.value || dateError.value) return
  // The same date changes nothing: the drawer just closes.
  const moved = subscriptions.reschedule(contract.value.id, newDate.value, 'merchant')
  dateDrawer.value = false
  if (moved) toast.success(`Next charge moved to ${nextDate()}.`)
}

// ── Change plan ──────────────────────────────────────────────────────
const planDrawer = ref(false)
const newPlanId = ref('')
const otherPlans = computed(() => (contract.value ? subscriptions.plansToChangeTo(contract.value) : []))
const planOptions = computed(() => otherPlans.value.map((plan) => {
  // Quoted from the subscription as the change would leave it.
  const c = contract.value!
  const moved = subscriptions.onPlan(c, plan.id)!
  const more = minimumTakenOn(c, plan)
  // The title of a delivery option already says how often it comes.
  const parts = [
    plan.optionOf && c.qty === 1 ? '' : deliveryText(moved),
    moved.plan.renewsAs ? `sends ${sendsText(moved)}` : '',
    `${formatStorePrice(chargeAmount(moved), store.value?.webStore?.locale)} per delivery`,
    more ? `${more} more orders before the customer can cancel` : '',
  ].filter(Boolean)
  return { title: planTitle(plan), value: plan.id, subtitle: parts.join(' · ') }
}))
/** Under the field: what the plan picked comes to, since the closed field shows only its name. */
const planHint = computed(() => {
  const c = contract.value
  const picked = planOptions.value.find((option) => option.value === newPlanId.value)
  if (!c?.nextChargeOn || !picked) return undefined
  return `${picked.subtitle.charAt(0).toUpperCase()}${picked.subtitle.slice(1)}. Now on ${c.plan.name}. The new plan starts with the next charge, on ${dayLabel(c.nextChargeOn)}.`
})

function openPlan(): void {
  newPlanId.value = otherPlans.value[0]?.id ?? ''
  planDrawer.value = true
}

function savePlan(): void {
  if (!contract.value || !subscriptions.changePlan(contract.value.id, newPlanId.value, 'merchant')) return
  planDrawer.value = false
  toast.success(`Plan changed to ${contract.value.plan.name}: ${price.value} per delivery.`)
}

// ── Swap product ─────────────────────────────────────────────────────
// What later deliveries send: another of the store's products (hidden ones too, such
// as a refill), in one of its variants. The first order stays what it was.
const swapDrawer = ref(false)
const swapProductId = ref<number | null>(null)
const swapVariantId = ref<number | null>(null)
const swapTried = ref(false)
const storeProducts = computed(() => commerce.products.filter((p) => p.channelIds?.includes(contract.value?.channelId ?? '') && p.publishStatus === 'Published'))
const swapOptions = computed(() => storeProducts.value.map((p) => ({ title: p.name, value: p.id, subtitle: p.hiddenFromStorefront ? 'Hidden from the storefront' : undefined })))
const swapVariants = computed(() => {
  const variants = storeProducts.value.find((p) => p.id === swapProductId.value)?.detail?.variantsList ?? []
  return variants.length > 1 ? variants.map((v) => ({ title: v.title, value: v.id })) : []
})
/** The variant picked, for a product with a choice to make. */
const swapVariant = computed(() => (swapVariants.value.length ? swapVariantId.value ?? undefined : undefined))
/** A product is picked, and its variant when it has a choice. */
const swapChosen = computed(() => swapProductId.value !== null && (!swapVariants.value.length || swapVariant.value !== undefined))
/** The chosen product as each renewal would send it, priced. */
const swapStep = computed(() => {
  const c = contract.value
  if (!c || !swapChosen.value || swapProductId.value === null) return undefined
  return subscriptions.swapStep(c, swapProductId.value, swapVariant.value)
})
const swapPrice = computed(() => {
  const c = contract.value
  const step = swapStep.value
  return c && step ? formatStorePrice(chargeAmount({ price: step.price, qty: c.qty, currency: c.currency }), store.value?.webStore?.locale) : ''
})
/** Why the chosen product could not be sent now; empty when it can. */
const swapProblem = computed(() => {
  const c = contract.value
  const step = swapStep.value
  return c && step ? subscriptions.sendProblem({ ...c, plan: { ...c.plan, renewsAs: step } }) : ''
})
/** Renewals already send this: nothing to change. */
const swapSame = computed(() => {
  const c = contract.value
  const step = swapStep.value
  if (!c || !step) return false
  const now = c.plan.renewsAs ?? { productId: c.productId, variantId: c.variantId }
  return now.productId === step.productId && (!swapVariants.value.length || now.variantId === step.variantId)
})
const swapError = computed(() => {
  if (!swapTried.value) return undefined
  if (swapProductId.value === null) return 'Pick a product.'
  if (swapVariants.value.length && swapVariantId.value === null) return 'Pick a variant.'
  return swapSame.value ? 'Renewals already send this. Pick another product or variant.' : undefined
})

function openSwap(): void {
  const c = contract.value
  if (!c) return
  const now = c.plan.renewsAs ?? { productId: c.productId, variantId: c.variantId }
  // Start on what renewals send now, when the store still sells it.
  swapProductId.value = storeProducts.value.some((p) => p.id === now.productId) ? now.productId : null
  swapVariantId.value = now.variantId ?? null
  swapTried.value = false
  swapDrawer.value = true
}

function onSwapProduct(): void {
  swapVariantId.value = swapVariants.value[0]?.value ?? null
}

function saveSwap(): void {
  swapTried.value = true
  const c = contract.value
  if (!c || swapError.value || swapProductId.value === null) return
  if (!subscriptions.swapProduct(c.id, swapProductId.value, swapVariant.value, 'merchant')) return
  swapDrawer.value = false
  toast.success(`Each renewal now sends ${sends.value}: ${price.value} per delivery.${retrying.value ? ' Retry the renewal to charge it.' : ''}`)
}

// ── Change quantity ──────────────────────────────────────────────────
const qtyDrawer = ref(false)
const newQty = ref<number | string>(1)
const qtyTried = ref(false)
const qtyError = computed(() => {
  if (!qtyTried.value) return undefined
  const qty = Number(newQty.value)
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return `Enter a whole number from 1 to ${MAX_QTY}.`
  return qty === contract.value?.qty ? 'That is the quantity now.' : undefined
})
const sends = computed(() => (contract.value ? sendsText(contract.value) : ''))
/** The quantity being typed, as each delivery would send and cost it; empty while it is not a quantity. */
const qtyHint = computed(() => {
  const c = contract.value
  const qty = Number(newQty.value)
  if (!c || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return ''
  return `Each delivery sends ${sendsText({ ...c, qty })} for ${formatStorePrice(chargeAmount({ ...c, qty }), store.value?.webStore?.locale)}, from the next charge.`
})

function openQty(): void {
  newQty.value = contract.value?.qty ?? 1
  qtyTried.value = false
  qtyDrawer.value = true
}

function saveQty(): void {
  qtyTried.value = true
  if (!contract.value || qtyError.value) return
  if (!subscriptions.setQty(contract.value.id, Number(newQty.value), 'merchant')) return
  qtyDrawer.value = false
  toast.success(`Quantity changed to ${contract.value.qty}: ${price.value} per delivery from the next charge.`)
}

// ── Change delivery address ──────────────────────────────────────────
const addressDrawer = ref(false)
const addressForm = ref<ContractAddress>({ line1: '', city: '', region: '', postalCode: '', country: '' })
/** Where the store's checkout delivers, and where the subscription goes now when that is another. */
const countries = computed(() => {
  const c = contract.value
  if (!c) return []
  return [...new Set([...demoStores.countriesOf(c.channelId), countryName(c.customer.address?.country ?? '')])].filter(Boolean)
})
const addressTried = ref(false)
const addressErrors = computed(() => {
  if (!addressTried.value) return {}
  const a = addressForm.value
  return { ...addressProblems(a), ...(a.country.trim() ? {} : { country: 'Choose a country.' }) }
})

function openAddress(): void {
  const a = contract.value?.customer.address
  addressForm.value = a ? { ...a, country: countryName(a.country) } : { line1: '', city: '', region: '', postalCode: '', country: '' }
  addressTried.value = false
  addressDrawer.value = true
}

function saveAddress(): void {
  addressTried.value = true
  if (!contract.value || Object.keys(addressErrors.value).length) return
  // An unchanged address changes nothing: the drawer just closes.
  const changed = subscriptions.setAddress(contract.value.id, { ...addressForm.value }, 'merchant')
  addressDrawer.value = false
  if (changed) toast.success('Delivery address changed. The next delivery goes there.')
}

// ── Charge now / retry ───────────────────────────────────────────────
const chargeDialog = ref(false)
const retrying = computed(() => contract.value?.status === 'Payment failed')
/** A retry after the card was declined is a payment; after a stock or product failure, the product is checked again first. */
const retryingPayment = computed(() => retrying.value && (contract.value?.failure?.reason ?? 'payment') === 'payment')
const afterCharge = computed(() => {
  const c = contract.value
  return c?.nextChargeOn ? dayLabel(nextAfterCharge(c, today())) : ''
})
const chargeTitle = computed(() => {
  if (retryingPayment.value) return `Retry the payment of ${price.value}?`
  return retrying.value ? 'Retry the renewal?' : `Charge ${price.value} now?`
})
const chargeMessage = computed(() => {
  const c = contract.value
  if (!c) return ''
  const problem = subscriptions.sendProblem(c)
  if (problem) return `${problem}, so nothing would be charged or sent and the renewal would be on hold. Swap the product renewals send, or wait until it is available.`
  const placed = `${c.paymentMethod} is charged ${price.value} and a renewal order is placed for ${c.customer.name}, sending ${sends.value}.`
  return retrying.value && !retryingPayment.value ? `The product and its stock are checked again first. If it can be sent, ${placed}` : placed
})

function charge(): void {
  if (!contract.value) return
  const order = renewals.charge(contract.value.id)
  if (!order) return
  toast.success(`Charged ${price.value} to ${contract.value.paymentMethod}. Renewal order ${order.number} is placed.`, {
    action: { label: 'View order', onClick: () => void router.push({ name: 'OrderDetail', params: { accountId: accountId.value, orderId: String(order.id) } }) },
    durationMs: 10000,
  })
}

// ── Cancel ───────────────────────────────────────────────────────────
// The reasons the store lists for its shoppers (Subscriptions › Settings).
const cancelDialog = ref(false)
const REASONS = computed(() => (contract.value ? subscriptions.selfServiceFor(contract.value.channelId).cancelReasons : []))
const reason = ref('')

function openCancel(): void {
  reason.value = REASONS.value[0] ?? ''
  cancelDialog.value = true
}

function confirmCancel(): void {
  if (!contract.value || !subscriptions.cancel(contract.value.id, reason.value, 'merchant')) return
  cancelDialog.value = false
  toast.success('Subscription cancelled. Nothing more will be charged.')
}

// Da Vinci sends the merchant here to finish something (`?start=cancel`): its form opens, and nothing happens until it is
// confirmed here. Once, so a reload does not open it again.
const STARTS: Record<string, [ContractAction, () => void]> = {
  cancel: ['cancel', openCancel], charge: ['charge', () => { chargeDialog.value = true }], retry: ['retry', () => { chargeDialog.value = true }],
  plan: ['changePlan', openPlan], quantity: ['quantity', openQty], product: ['swap', openSwap], address: ['address', openAddress],
}
watch(() => route.query.start, async (start) => {
  const [action, open] = STARTS[String(start ?? '')] ?? []
  if (!start) return
  const { start: _start, ...query } = route.query
  await router.replace({ query })
  if (action && can(action)) open!()
  else if (action) toast.warning(contract.value?.status === 'Cancelled' ? 'This subscription is cancelled already.' : 'That can’t be done with the subscription as it stands now.')
}, { immediate: true })
</script>

<template>
  <div v-if="contract" class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      eyebrow="Commerce · Subscribers"
      :title="`Subscription ${contract.number}`"
      :subtitle="`${contract.customer.name} · ${contract.product}, ${contract.plan.name}`"
      :back-to="listRoute"
    >
      <template #title-append>
        <MpStatusChip :status="statusLabel(contract)" type="subscription" />
      </template>
      <template #actions>
        <v-btn v-if="can('skip')" variant="outlined" prepend-icon="skip-forward" class="text-none" @click="skip">Skip next delivery</v-btn>
        <v-btn v-if="can('pause')" variant="outlined" prepend-icon="pause" class="text-none" @click="pause">Pause</v-btn>
        <v-btn v-if="can('resume')" color="primary" variant="flat" prepend-icon="play" class="text-none" @click="resume">Resume</v-btn>
        <v-btn v-if="can('charge')" color="primary" variant="flat" prepend-icon="credit-card" class="text-none" @click="chargeDialog = true">Charge now</v-btn>
        <v-btn v-if="can('retry')" color="primary" variant="flat" prepend-icon="rotate-cw" class="text-none" @click="chargeDialog = true">{{ retryingPayment ? 'Retry payment' : 'Retry renewal' }}</v-btn>
        <MpRowActionsMenu v-if="can('cancel')" ariaLabel="More subscription actions" :item-label="contract.number">
          <MpMenuItem v-if="can('reschedule')" icon="calendar" title="Change next charge date" @click="openDate" />
          <MpMenuItem v-if="can('changePlan') && otherPlans.length" icon="repeat" title="Change plan" @click="openPlan" />
          <MpMenuItem v-if="can('swap')" icon="replace" title="Swap product" @click="openSwap" />
          <MpMenuItem v-if="can('quantity')" icon="hash" title="Change quantity" @click="openQty" />
          <MpMenuItem v-if="can('address')" icon="map-pin" title="Change delivery address" @click="openAddress" />
          <v-divider v-if="can('reschedule') || can('swap')" class="my-1" />
          <MpMenuItem icon="circle-x" title="Cancel subscription" danger @click="openCancel" />
        </MpRowActionsMenu>
      </template>
    </MpPageHeader>

    <MpAlert v-if="failure" :tone="failure.reason === 'payment' ? 'error' : 'warning'" :title="failure.title">
      {{ failure.text }}
      <template v-if="failure.reason !== 'payment'" #actions>
        <v-btn v-if="can('swap')" size="small" variant="outlined" class="text-none" @click="openSwap">Swap product</v-btn>
        <v-btn v-if="can('retry')" size="small" variant="text" class="text-none" @click="chargeDialog = true">Retry renewal</v-btn>
      </template>
    </MpAlert>
    <MpAlert v-else-if="contract.status === 'Paused'" tone="warning" title="This subscription is paused">
      Nothing is charged or sent until it is resumed. The customer can resume it from their account page.
    </MpAlert>
    <MpAlert v-else-if="contract.status === 'Cancelled'" tone="info" title="This subscription is cancelled">
      Cancelled on {{ dayLabel(contract.history[0]!.date) }}<template v-if="contract.cancelReason">. Reason: {{ contract.cancelReason }}</template>. Nothing more is charged.
    </MpAlert>

    <div class="d-flex ga-5 sd-layout">
      <!-- Who and how they pay -->
      <div class="sd-layout__side d-flex flex-column ga-4">
        <v-card variant="flat" border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Customer" :heading-level="2" />
          <p class="text-body-2 font-weight-medium mb-1">{{ contract.customer.name }}</p>
          <p class="text-body-2 text-medium-emphasis mb-0">{{ contract.customer.email }}</p>
          <template v-if="address.length">
            <v-divider class="my-4" />
            <p class="mp-meta-label mb-1">Delivers to</p>
            <p v-for="line in address" :key="line" class="text-body-2 mb-0">{{ line }}</p>
          </template>
        </v-card>

        <v-card variant="flat" border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Payment method" :heading-level="2" />
          <div class="d-flex align-center ga-3">
            <v-icon size="20" class="text-medium-emphasis">credit-card</v-icon>
            <div>
              <p class="text-body-2 font-weight-medium mb-0">{{ contract.paymentMethod }}</p>
              <p class="text-caption text-medium-emphasis mb-0">Saved at checkout for the repeat charges</p>
            </div>
          </div>
        </v-card>
      </div>

      <!-- What they get, and what has happened -->
      <div class="sd-layout__body min-width-0 d-flex flex-column ga-4">
        <v-card variant="flat" border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Subscription" :heading-level="2" />
          <div class="d-flex align-center ga-3 mb-4">
            <v-avatar :size="48" rounded="lg" class="border flex-shrink-0" color="surface-variant">
              <v-img v-if="product && productPicture(product)" :src="productPicture(product)" alt="" cover />
              <v-icon v-else size="20">package</v-icon>
            </v-avatar>
            <div class="min-width-0">
              <p class="text-body-2 font-weight-medium mb-0">
                <RouterLink v-if="product" :to="{ name: 'ProductEdit', params: { accountId, productId: product.id } }" class="mp-link">{{ contract.product }}</RouterLink>
                <template v-else>{{ contract.product }}</template>
                <template v-if="choice"> · {{ choice }}</template>
              </p>
              <p class="text-caption text-medium-emphasis mb-0">
                {{ contract.sku }}<template v-if="contract.variantTitle"> · {{ contract.variantTitle }}</template> · {{ contract.plan.name }}
              </p>
            </div>
          </div>
          <dl class="mp-label-value sd-facts">
            <div v-for="fact in facts" :key="fact.label">
              <dt>{{ fact.label }}</dt>
              <dd>{{ fact.value }}</dd>
            </div>
          </dl>
          <p v-if="commitment" class="text-body-2 text-medium-emphasis mt-4 mb-0">
            The customer can cancel after {{ commitment.min }} orders: order {{ commitment.placed }} of {{ commitment.min }} is placed<template v-if="commitment.opensOn">, so they can cancel from {{ dayLabel(commitment.opensOn) }}, after their {{ ordinal(commitment.min) }} order</template>. You can cancel it for them any time.
          </p>
        </v-card>

        <v-card variant="flat" border rounded="lg" class="mp-card-inset">
          <MpSectionHeader :title="`History (${contract.history.length})`" :heading-level="2" />
          <div role="list">
            <MpListRow
              v-for="(event, index) in contract.history"
              :key="`${event.date}-${index}`"
              role="listitem"
              variant="divided"
              :title="event.text"
              :subtitle="`${dayLabel(event.date)} · ${WHO[event.actor]}`"
            >
              <template v-if="event.order" #trailing>
                <v-btn size="small" variant="text" class="text-none" append-icon="arrow-right" :to="orderRoute(event)">Order {{ event.order.number }}</v-btn>
              </template>
            </MpListRow>
          </div>
        </v-card>
      </div>
    </div>

    <MpDrawerWrapper v-model="dateDrawer" title="Change next charge date" :subtitle="`${contract.customer.name} · ${contract.product}`" size="sm">
      <!-- The grid keeps a lone field at its own height: a field placed straight in the drawer's column stretches to fill it. -->
      <MpFormGrid>
        <v-text-field
          v-model="newDate"
          label="Next charge *"
          type="date"
          :min="today()"
          :hint="dateError ? undefined : 'Later charges follow from this date.'"
          persistent-hint
          :error-messages="dateError ?? undefined"
        />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="dateDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="check" @click="saveDate">Save date</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpDrawerWrapper v-model="planDrawer" title="Change plan" :subtitle="[contract.customer.name, contract.product, choice].filter(Boolean).join(' · ')" size="sm">
      <MpFormGrid>
        <v-select
          v-model="newPlanId"
          :items="planOptions"
          :item-props="(item: { subtitle: string }) => ({ subtitle: item.subtitle })"
          label="New plan *"
          :hint="planHint"
          persistent-hint
        />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="planDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="check" @click="savePlan">Change plan</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpDrawerWrapper v-model="swapDrawer" title="Swap product" :subtitle="`${contract.customer.name} · now ${sends}`" size="sm">
      <MpFormGrid>
        <v-select
          v-model="swapProductId"
          :items="swapOptions"
          :item-props="(item: { subtitle?: string }) => ({ subtitle: item.subtitle })"
          label="Each renewal sends *"
          hint="The first order stays as it was. A product hidden from the storefront, such as a refill, can be sent too."
          persistent-hint
          :error-messages="swapProductId === null ? swapError : undefined"
          @update:model-value="onSwapProduct"
        />
        <v-select
          v-if="swapVariants.length"
          v-model="swapVariantId"
          :items="swapVariants"
          label="Variant *"
          :error-messages="swapProductId !== null && swapVariant === undefined ? swapError : undefined"
        />
      </MpFormGrid>
      <MpAlert v-if="swapChosen" :tone="swapSame && swapTried ? 'error' : swapProblem ? 'warning' : 'info'" live="polite">
        <template v-if="swapStep">
          Each renewal sends {{ sendsText({ ...contract, plan: { ...contract.plan, renewsAs: swapStep } }) }}: <strong>{{ swapPrice }}</strong> per delivery, at the plan’s discount on today’s price<template v-if="swapSame">. That is what renewals send now</template>.
          <template v-if="swapProblem">{{ swapProblem }}, so a renewal charged now would go on hold.</template>
        </template>
        <template v-else>That product has no price in this store’s currency, so it can’t be sent.</template>
      </MpAlert>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="swapDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="check" @click="saveSwap">Swap product</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpDrawerWrapper v-model="qtyDrawer" title="Change quantity" :subtitle="`${contract.customer.name} · now ${sends}`" size="sm">
      <MpFormGrid>
        <v-text-field
          v-model.number="newQty"
          label="Quantity *"
          type="number"
          min="1"
          :max="MAX_QTY"
          :hint="qtyError ? undefined : qtyHint"
          persistent-hint
          :error-messages="qtyError"
        />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="qtyDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="check" @click="saveQty">Save quantity</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpDrawerWrapper v-model="addressDrawer" title="Change delivery address" :subtitle="`${contract.customer.name} · from the next delivery`">
      <MpFormGrid :cols="2">
        <v-text-field v-model="addressForm.line1" label="Street address *" placeholder="418 Maple Avenue" class="mp-form-grid__full" :error-messages="addressErrors.line1" />
        <v-text-field v-model="addressForm.city" label="City *" placeholder="Minneapolis" :error-messages="addressErrors.city" />
        <v-text-field v-model="addressForm.region" :label="regionRequired(addressForm.country) ? 'State or region *' : 'State or region'" placeholder="MN" :error-messages="addressErrors.region" />
        <v-text-field v-model="addressForm.postalCode" label="Postal code *" placeholder="55401" :error-messages="addressErrors.postalCode" />
        <v-select v-model="addressForm.country" :items="countries" label="Country *" :error-messages="addressErrors.country" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="addressDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="check" @click="saveAddress">Save address</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      v-model="chargeDialog"
      :title="chargeTitle"
      :message="chargeMessage"
      :consequences="afterCharge && !subscriptions.sendProblem(contract) ? [`The next charge moves to ${afterCharge}.`] : undefined"
      :confirm-label="retryingPayment ? 'Retry payment' : retrying ? 'Retry renewal' : 'Charge now'"
      @confirm="charge"
    />

    <MpDialog v-model="cancelDialog" title="Cancel this subscription?" :subtitle="`${contract.customer.name} · ${contract.product}`" icon="circle-x" tone="error" size="sm">
      <p class="text-body-2 mb-0">Every future charge stops and nothing more is sent. This can’t be undone: the customer would have to subscribe again.</p>
      <p v-if="commitment" class="text-body-2 mb-0">
        The customer has had {{ commitment.placed }} of the {{ commitment.min }} orders they need before they can cancel it themselves. You can cancel it for them.
      </p>
      <v-select v-model="reason" :items="REASONS" label="Reason *" />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="cancelDialog = false">Keep subscription</v-btn>
        <v-btn color="error" variant="flat" class="text-none" @click="confirmCancel">Cancel subscription</v-btn>
      </template>
    </MpDialog>
  </div>

  <MpErrorState
    v-else
    emphasis="prominent"
    illustration="not-found"
    title="Subscription not found"
    description="It may belong to a store that was restored to its original data."
    action-label="Back to subscribers"
    action-icon="arrow-left"
    @action="router.push(listRoute)"
  />
</template>

<style scoped>
/* The two columns stack on the page's own width, like the detail archetype. */
.sd-layout {
  flex-wrap: wrap;
}

.sd-layout__side {
  flex: 1 1 var(--mp-layout-detailSidebarWidth);
}

.sd-layout__body {
  flex: 999 1 var(--mp-layout-formMaxWidth);
}

.sd-facts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-component-card-gap);
}
</style>
