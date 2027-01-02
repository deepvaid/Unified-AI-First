<script setup lang="ts">
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { invoiceStanding, isUnpaid } from '@/b2b/invoices'
import { localDateKey as invoiceDay } from '@/maropay/model'
import TradePaymentDrawer from '@/components/b2b/TradePaymentDrawer.vue'
import type { Invoice } from '@/b2b/invoices'
import type { LinePriceList } from '@/b2b/pricing'
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCommerceStore, FULFILLMENT_STAGES, TENDER_LABELS, type OrderAddress, type OrderLineItem } from '@/stores/useCommerce'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpAlert from '@/components/MpAlert.vue'
import MaropayRefundDrawer from '@/components/maropay/MaropayRefundDrawer.vue'
import { formatMoneyParts } from '@/utils/formatMoneyParts'
import { useChannelLabel } from '@/composables/useChannelLabel'
import { useResponsiveTableHeaders, type ResponsiveHeader } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { keepFocusOnPage } from '@/utils/returnFocus'
import { useMaropayStore } from '@/stores/useMaropay'
import { formatMoney, isPositive } from '@/maropay/money'
import { refundMessage, takenBy } from '@/maropay/model'
import { isManualKind } from '@/maropay/providers'
import { formatDay } from '@/maropay/readiness'
import { intervalLabel } from '@/subscriptions/plans'
import { allowedActions, deliveryText, orderSequence, sendsText, statusLabel } from '@/subscriptions/contracts'
import type { SubscriptionContract } from '@/subscriptions/contracts'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import MpDialog from '@/components/MpDialog.vue'
import { STEP_HINTS, canSend, fulfillmentNumber, nextStep, orderStagePosition } from '@/commerce/fulfillment'
import { amountRefunded, leftToRefund, orderStatusOf, refundedByHand, refundState } from '@/commerce/orderRules'
import { useRefundsStore } from '@/stores/useRefunds'
import { orderTotal, refundGoes, taxRows, totalRows } from '@/commerce/registerSales'
import { taxLabel } from '@/b2b/tax'
import { useRetailStore } from '@/stores/useRetail'
import { useContactsStore } from '@/stores/useContacts'
import { cancelConsequences } from './cancelOrder'
import MarkFulfilledDialog from './MarkFulfilledDialog.vue'
import { lineImage as imageOf, linkedProduct, placeLine, variantLine as variantOf } from './orderLines'
import type { RefundResult } from '@/services/maropay/mockAdapter'
import { calendarDay } from '@/utils/displayDate'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { orderAddressProblems } from '@/commerce/orderEdits'
import { regionRequired } from '@/storefront/addressRules'

const route = useRoute()
const router = useRouter()
const store = useCommerceStore()
const channelLabel = useChannelLabel()
const retail = useRetailStore()

const accountId = computed(() => route.params.accountId as string)
const selectedInvoice = ref<Invoice>()
const tradeAccounts = useTradeAccountsStore()
const invoice = computed(() => order.value && tradeAccounts.invoiceFor(order.value.channelId ?? null, order.value.id))
const order = computed(() => store.getOrderById(Number(route.params.orderId)))
/** The business a trade order is for. */
const company = computed(() => (order.value?.companyId ? tradeAccounts.companyById(order.value.companyId) : undefined))
const ordersListRoute = computed(() => ({ name: 'SalesOrders', params: { accountId: accountId.value } }))


const toast = useToast()
function notify(text: string) { toast.success(text) }

// ── Header actions ────────────────────────────────────────────────
const cancelDialog = ref(false)
function confirmCancel() {
  if (!order.value || !store.cancelOrder(order.value.id)) return
  if (canRefund.value) toast.success(`Order cancelled. ${money(String(refundable.value)).formatted} is still to be refunded.`, { action: { label: 'Refund', onClick: openRefund } })
  else notify('Order cancelled')
}

function printInvoice() {
  notify(`Invoice for ${order.value?.orderNumber} sent to printer`)
}

// ── Maropay payment ───────────────────────────────────────────────
// Orders Maropay tracks carry a payment id; the payment itself (status,
// refunds, what's left) lives in Maropay, so the order reads it from there.
const maropay = useMaropayStore()
const payment = computed(() => (order.value?.paymentId ? maropay.paymentById(order.value.paymentId) ?? null : null))
const paymentBreakdown = computed(() => (payment.value ? maropay.breakdownFor(payment.value.id) : null))
const paymentRoute = computed(() => (payment.value ? { name: 'MaropayPaymentDetail', params: { accountId: accountId.value, paymentId: payment.value.id } } : null))
const paymentProviderLabel = computed(() => {
  if (!payment.value) return null
  const label = takenBy(payment.value)
  // "Original provider" only for history taken before the store used Maropay; a current provider is simply named.
  return payment.value.provider === 'maropay' ? 'Maropay' : payment.value.legacy ? `${label} (original provider)` : label
})
const canRecordManual = computed(() => payment.value?.status === 'processing' && isManualKind(payment.value.provider) && maropay.can('capture', payment.value.channelId))
const canCapturePayment = computed(() => payment.value?.status === 'authorised' && maropay.can('capture', payment.value.channelId))
const canVoidPayment = computed(() => payment.value?.status === 'authorised' && maropay.can('void', payment.value.channelId))
const captureDialog = ref(false)
const voidDialog = ref(false)
const maropayRefundOpen = ref(false)

function capturePayment() {
  if (!payment.value) return
  const result = maropay.capture(payment.value.id, `capture_${payment.value.id}`)
  if (result.ok) notify(`Captured ${formatMoney(payment.value.amount)}`)
  else toast.error(result.error.message)
}

function voidPayment() {
  if (!payment.value) return
  const result = maropay.voidPayment(payment.value.id)
  if (result.ok) notify('Authorisation cancelled — the shopper won’t be charged')
  else toast.error(result.error.message)
}

/** A manual payment (bank deposit, cheque, cash on delivery) arrived, or never did. */
function recordManual(outcome: 'received' | 'not_received') {
  if (!payment.value) return
  const result = maropay.markManualPayment(payment.value.id, outcome, `manual_${payment.value.id}_${outcome}`)
  if (!result.ok) return toast.error(result.error.message)
  notify(outcome === 'received' ? `Marked as paid — ${formatMoney(payment.value.amount)} received` : 'Marked as not received')
  void keepFocusOnPage()
}

function onMaropayRefunded({ refund }: RefundResult) {
  notify(refundMessage(refund))
}

// Refund dialog (orders Maropay doesn't track)
const refundReasons = computed(() => useRefundsStore().reasons.map((reason) => reason.label))
const refundDialog = ref(false)
const refundAmount = ref('')
const refundReason = ref<string | null>(null)
function openRefund() {
  if (payment.value) {
    maropayRefundOpen.value = true
    return
  }
  refundAmount.value = refundable.value.toFixed(2)
  refundReason.value = null
  refundDialog.value = true
}
/** Money that arrived outside the store goes back outside it: the merchant sends it. */
const byHand = computed(() => !!order.value && refundedByHand(order.value))
const refundValid = computed(() => {
  const amt = parseFloat(refundAmount.value)
  return !Number.isNaN(amt) && amt > 0 && amt <= refundable.value
})
/** A sale paid in more than one way: where the amount typed goes back. */
const refundSplit = computed(() => (order.value && refundValid.value ? refundGoes(order.value, parseFloat(refundAmount.value), (n) => money(String(n)).formatted) : ''))
function submitRefund() {
  if (!order.value || !refundValid.value || !refundReason.value) return
  const amount = parseFloat(refundAmount.value).toFixed(2)
  const result = store.refundOrder(order.value.id, amount, refundReason.value)
  if (!result.ok) {
    toast.error(result.message)
    return
  }
  refundDialog.value = false
  notify(byHand.value ? `Refund of ${money(amount).formatted} recorded. Send the money to the shopper yourself.` : `Refunded ${money(amount).formatted}`)
}

/** What has been given back on the order, and what still can be. */
const refunded = computed(() => (order.value ? amountRefunded(order.value) : 0))
const refundable = computed(() => (order.value ? leftToRefund(order.value) : 0))
const canCancel = computed(() => !!order.value && store.cancelStateOf(order.value).allowed)
const cancelNotes = computed(() => (order.value ? cancelConsequences(order.value, invoice.value || undefined) : []))
const canRefund = computed(() => {
  const p = payment.value
  if (p) return p.status !== 'disputed' && maropay.can('refund', p.channelId) && isPositive(paymentBreakdown.value?.remainingRefundable ?? { amount: 0, currency: p.amount.currency })
  return !!order.value && refundState(order.value).allowed
})

// Da Vinci sends the merchant here to finish a refund or a cancellation (`?start=refund&amount=25`): the form
// opens filled in, and nothing happens until it is confirmed here. Once, so a reload does not open it again.
watch(() => route.query.start, async (start) => {
  if (!start || !order.value) return
  const amount = Number(route.query.amount)
  const { start: _start, amount: _amount, ...query } = route.query
  await router.replace({ query })
  if (start === 'refund' && canRefund.value) {
    openRefund()
    if (amount > 0 && amount <= refundable.value) refundAmount.value = amount.toFixed(2)
  } else if (start === 'cancel' && canCancel.value) cancelDialog.value = true
}, { immediate: true })

// ── Customer ──────────────────────────────────────────────────────
/** The buyer's own page in Contacts, when they are a contact. */
const contact = computed(() => {
  const email = order.value?.customer.email.trim().toLowerCase()
  return email?.includes('@') ? useContactsStore().contacts.find((c) => c.email.trim().toLowerCase() === email) : undefined
})
/** Their phone; null on an order that came without one (kept as a dash). */
const phone = computed(() => (order.value && /\d/.test(order.value.phone) ? order.value.phone : null))
/** Where a register sale was rung up; it has no address or phone. */
const soldAt = computed(() => (order.value?.pos ? [
  { label: 'Store', value: order.value.pos.locationName ?? retail.locationName(order.value.pos.locationId) },
  { label: 'Register', value: order.value.pos.registerName ?? retail.registerName(order.value.pos.registerId) },
  { label: 'Staff', value: retail.staffName(order.value.pos.staffId) },
] : []))

// ── Address editing (small drawers) ───────────────────────────────
const addressDrawer = ref(false)
const addressKind = ref<'shipping' | 'billing'>('shipping')
const addressForm = ref<OrderAddress>({ name: '', line1: '', city: '', region: '', postalCode: '', country: '' })
/** Said once Save has been pressed; each goes as its field is put right. */
const addressTried = ref(false)
const addressErrors = computed(() => (addressTried.value ? orderAddressProblems(addressForm.value) : {}))
function openAddressDrawer(kind: 'shipping' | 'billing') {
  if (!order.value) return
  addressKind.value = kind
  addressForm.value = { ...(kind === 'shipping' ? order.value.shippingAddress : order.value.billingAddress) }
  addressTried.value = false
  addressDrawer.value = true
}
function saveAddress() {
  addressTried.value = true
  if (!order.value || Object.keys(addressErrors.value).length) return
  store.updateOrderAddress(order.value.id, addressKind.value, { ...addressForm.value })
  addressDrawer.value = false
  notify(`${addressKind.value === 'shipping' ? 'Shipping' : 'Billing'} address updated`)
}

// ── Line items ────────────────────────────────────────────────────
/**
 * The status, coupon and discount columns are there when they say something: lines that stand apart,
 * or that share a status the top of the page does not show ("Processing" only means not shipped yet);
 * a line that has a coupon or a discount.
 */
const lineStatus = (li: OrderLineItem): string => shown.value?.lineStatus ?? li.status
const showStatus = computed(() => {
  const statuses = new Set(order.value?.lineItems.map(lineStatus))
  // Worked out from the fulfillment, a line's status can only repeat it.
  return statuses.size > 1 || (!shown.value?.lineStatus && [...statuses].some((s) => s !== 'Processing' && s !== shown.value?.status))
})
const { visibleHeaders: itemColumns, isVisible } = useResponsiveTableHeaders(computed((): (ResponsiveHeader & { title: string; class?: string })[] => {
  const lines = order.value?.lineItems ?? []
  return [
    { title: 'Product', key: 'product' },
    ...(showStatus.value ? [{ title: 'Status', key: 'status', hideBelow: 'sm' as const }] : []),
    { title: 'Price', key: 'price', class: 'text-right', hideBelow: 'sm' as const },
    { title: 'Qty', key: 'qty', class: 'text-center', hideBelow: 'sm' as const },
    ...(lines.some((li) => li.coupon) ? [{ title: 'Coupon', key: 'coupon', hideBelow: 'md' as const }] : []),
    ...(lines.some((li) => li.discountPct) ? [{ title: 'Discount', key: 'discount', class: 'text-right', hideBelow: 'md' as const }] : []),
    { title: 'Total', key: 'total', class: 'text-right' },
  ]
}))
const discountText = (li: OrderLineItem): string => `${+li.discountPct.toFixed(1)}%`
/** Which price list a product was sold by, as it was then. With one on the order, a line without says so too. */
const priceListText = ({ title, pct, usualPrice, from, forCustomer }: LinePriceList): string => {
  const usual = money(usualPrice).formatted
  return `Price list: ${title}${forCustomer ? ', for this customer' : ''}${from ? `, the price from ${from}` : ''} (${pct > 0 ? `${pct}% off ${usual}` : `usually ${usual}`})`
}
const anyPriceList = computed(() => !!order.value?.lineItems.some((li) => li.priceList))
function productRoute(li: OrderLineItem) {
  const product = linkedProduct(store.products, li)
  return product && { name: 'ProductEdit', params: { accountId: accountId.value, productId: product.id } }
}

function lineTotal(qty: number, price: string, discountPct: number): string {
  return (qty * parseFloat(price) * (1 - discountPct / 100)).toFixed(2)
}

// ── Subscriptions ─────────────────────────────────────────────────
// Every subscription this order started or renewed (one per line bought on a plan),
// found by the order on its history: its product may have changed since. Only on an
// order with a line on a plan: checkout ids start again at a Maropay scenario reset,
// so a one-time order can take an old subscription order's id.
const subscriptions = useSubscriptionsStore()
const orderSubscriptions = computed(() => (order.value?.lineItems.some((li) => li.plan) ? subscriptions.contractsOfOrder(order.value.id) : []))

function subscriptionFacts(contract: SubscriptionContract): { label: string; value: string }[] {
  const n = order.value ? orderSequence(contract, order.value.id) : null
  const next = contract.status === 'Active' && contract.nextChargeOn ? calendarDay(contract.nextChargeOn)
    : contract.status === 'Payment failed' || contract.status === 'Paused' ? statusLabel(contract) : 'None'
  const frequency = intervalLabel(contract.plan)
  return [
    { label: 'Plan', value: contract.plan.name },
    { label: 'Frequency', value: frequency.charAt(0).toUpperCase() + frequency.slice(1) },
    ...(contract.plan.renewsAs ? [{ label: 'Renews as', value: sendsText(contract) }] : []),
    ...(n ? [{ label: 'This order', value: `Order ${n}` }] : []),
    { label: 'Next order', value: next },
  ]
}

// Cancel uses the subscription's own rule: the merchant can always cancel, before a plan's minimum orders too.
const subCancelDialog = ref(false)
const subToCancel = ref<SubscriptionContract | null>(null)
const subCancelReasons = computed(() => (subToCancel.value ? subscriptions.selfServiceFor(subToCancel.value.channelId).cancelReasons : []))
const subCancelReason = ref('')

function askCancelSubscription(contract: SubscriptionContract) {
  subToCancel.value = contract
  subCancelReason.value = subCancelReasons.value[0] ?? ''
  subCancelDialog.value = true
}

function confirmCancelSubscription() {
  const contract = subToCancel.value
  if (!contract || !subscriptions.cancel(contract.id, subCancelReason.value, 'merchant')) return
  subCancelDialog.value = false
  notify(`Subscription ${contract.number} cancelled. Nothing more will be charged.`)
}

// The lines read as on the fulfillment page (./orderLines.ts).
const variantLine = (li: OrderLineItem): string => variantOf(store.products, li)
const lineImage = (li: OrderLineItem): string | undefined => imageOf(store.products, li)

// ── Money formatting (symbol / integer / demoted cents) ───────────
function money(value: string) {
  return formatMoneyParts(parseFloat(value || '0'), order.value?.currency ?? 'USD')
}
const heroMoney = computed(() => money(order.value ? String(orderTotal(order.value)) : '0'))
/** Tax already in the prices, of a register sale or of a store whose prices have it in them: a line under the total, as on the receipt. */
const taxIncluded = computed(() => {
  const totals = order.value?.pos?.totals
  const tax = order.value?.tax
  return totals?.taxMode === 'inclusive' ? taxRows(totals) : tax?.included ? [{ label: taxLabel(tax), amount: parseFloat(tax.amount) }] : []
})

// ── Fulfillment stepper ───────────────────────────────────────────
const linkedFulfillment = computed(() => order.value ? store.fulfillments.find(f => f.orderId === order.value!.id) : undefined)
/** The order reads as its fulfillment does where it has one (Picked, as FF-x is); only the display follows. */
const shown = computed(() => order.value ? store.shownFulfillmentOf(order.value) : undefined)
const stageIndex = computed(() => shown.value && order.value ? orderStagePosition(shown.value, order.value.status) : 1)
/** An order with a fulfillment is packed and shipped there; one without is marked fulfilled here. */
const canMarkFulfilled = computed(() => !!order.value && !linkedFulfillment.value && store.fulfillStateOf(order.value).allowed)
const fulfillDialog = ref(false)
/** What to do next: its fulfillment's step while the order reads as its fulfillment does, or why there is none. */
const nextHint = computed(() => {
  if (!order.value || !shown.value) return null
  if (!canSend(order.value)) return stageIndex.value > 3 ? null : `The order is ${order.value.status === 'Cancelled' ? 'cancelled' : 'refunded'}. Nothing more is sent for it.`
  const step = linkedFulfillment.value && shown.value.lineStatus ? nextStep(linkedFulfillment.value.status) : null
  return step && STEP_HINTS[step]
})

// ── Tags ──────────────────────────────────────────────────────────
const tagSuggestions = ['VIP', 'Wholesale', 'Repeat Customer', 'Gift', 'Rush', 'Local Pickup']
function onTagsChange(tags: unknown) {
  if (!order.value || !Array.isArray(tags)) return
  store.setOrderTags(order.value.id, tags.map(String))
}

// ── Timeline / internal notes ─────────────────────────────────────
const noteText = ref('')
function addNote() {
  if (!order.value || !noteText.value.trim()) return
  store.addOrderNote(order.value.id, noteText.value)
  noteText.value = ''
  notify('Note added')
}
// Leaving with a note typed and not added asks first; so does going on to another order.
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(computed(() => !!noteText.value.trim()), {
  title: 'Discard this note?',
  message: 'The internal note you typed has not been added to the order. Leaving now will discard it.',
  confirmLabel: 'Discard note',
  beforeUnload: true,
})
const timelineNewestFirst = computed(() => order.value ? [...order.value.timeline].reverse() : [])

// Typed glyph for each timeline entry, inferred from its text (store only stores note|event)
function timelineIcon(entry: { kind: string; text: string }): string {
  if (entry.kind === 'note') return 'message-square'
  const t = entry.text.toLowerCase()
  if (t.includes('placed') || t.includes('draft order')) return 'shopping-bag'
  if (t.includes('payment') || t.includes('captured')) return 'credit-card'
  if (t.includes('shipped') || t.includes('tracking')) return 'truck'
  if (t.includes('refund')) return 'undo-2'
  if (t.includes('cancel')) return 'ban'
  return 'circle-dot'
}
</script>

<template>
  <div v-if="order && shown" class="d-flex flex-column gap-4">
    <MpPageHeader
      :title="`Order ${order.orderNumber}`"
      eyebrow="Commerce · Orders"
      :subtitle="`Placed ${calendarDay(order.date)} · ${channelLabel(order)}`"
      :back-to="ordersListRoute"
    >
      <template #title-append>
        <div class="d-flex align-center flex-wrap ga-2">
          <MpStatusChip :status="orderStatusOf(order)" type="order" size="sm" variant="flat" title="Order status" />
          <MpStatusChip :status="order.paymentStatus" type="payment" size="sm" title="Payment status" />
          <MpStatusChip :status="shown.status" type="fulfillment" size="sm" title="Fulfillment status" />
        </div>
      </template>
      <template #actions>
        <v-btn variant="flat" color="surface" prepend-icon="printer" class="text-none" @click="printInvoice">Print Invoice</v-btn>
        <v-btn variant="flat" color="surface" prepend-icon="undo-2" class="text-none" :disabled="!canRefund" @click="openRefund">Refund</v-btn>
        <v-btn variant="tonal" color="error" prepend-icon="ban" class="text-none" :disabled="!canCancel" @click="cancelDialog = true">Cancel Order</v-btn>
      </template>
    </MpPageHeader>

    <div class="order-detail-layout mp-enter">
      <!-- ═══ LEFT COLUMN ═══════════════════════════════════════════ -->
      <div class="d-flex flex-column gap-4 min-width-0">

        <!-- What was bought, and what it comes to -->
        <v-card flat border rounded="lg" class="overflow-hidden">
          <div class="mp-card-inset pb-0"><MpSectionHeader icon="package" :title="`Products (${order.lineItems.length})`" /></div>
          <v-table density="comfortable" class="od-items-table">
            <thead>
              <tr>
                <th v-for="column in itemColumns" :key="column.key" scope="col" :class="column.class">{{ column.title }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(li, i) in order.lineItems" :key="i">
                <td>
                  <div class="d-flex align-center ga-3">
                    <v-avatar :size="48" rounded="lg" class="border flex-shrink-0" color="surface-variant">
                      <v-img v-if="lineImage(li)" :src="lineImage(li)" alt="" cover />
                      <v-icon v-else size="20">package</v-icon>
                    </v-avatar>
                    <div class="min-width-0">
                      <RouterLink v-if="productRoute(li)" :to="productRoute(li)!" class="mp-link text-body-2">{{ li.product }}</RouterLink>
                      <div v-else class="text-body-2 font-weight-medium">{{ li.product }}</div>
                      <div v-if="variantLine(li)" class="text-body-2">{{ variantLine(li) }}</div>
                      <div v-if="li.vehicle" class="text-caption d-flex align-center ga-1">
                        <v-icon size="12">car</v-icon>
                        Fits {{ li.vehicle }}
                      </div>
                      <div class="text-caption text-medium-emphasis">{{ li.sku }}</div>
                      <div v-if="li.plan" class="text-caption d-flex align-center ga-1">
                        <v-icon size="12">repeat</v-icon>
                        Subscription: {{ li.plan.name }} ({{ deliveryText({ qty: li.qty, plan: li.plan }) }})
                      </div>
                      <div v-if="li.priceList" class="text-caption">
                        <v-icon size="12" class="mr-1">tag</v-icon>{{ priceListText(li.priceList) }}
                      </div>
                      <div v-else-if="li.priceSet" class="text-caption"><v-icon size="12" class="mr-1">pencil</v-icon>{{ li.priceSet.by }} set this price. Theirs is {{ money(li.priceSet.instead).formatted }}</div>
                      <div v-else-if="anyPriceList" class="text-caption text-medium-emphasis">Usual price</div>
                      <!-- What has no room for its own column is said here. -->
                      <MpStatusChip v-if="showStatus && !isVisible('status')" :status="lineStatus(li)" type="fulfillment" size="sm" class="my-1" />
                      <div v-if="!isVisible('price')" class="text-body-2">{{ li.qty }} × {{ money(li.price).formatted }}</div>
                      <div v-if="li.coupon && !isVisible('coupon')" class="text-caption">Coupon {{ li.coupon }}</div>
                      <div v-if="li.discountPct && !isVisible('discount')" class="text-caption">{{ discountText(li) }} off</div>
                    </div>
                  </div>
                </td>
                <td v-if="isVisible('status')"><MpStatusChip :status="lineStatus(li)" type="fulfillment" size="sm" /></td>
                <td v-if="isVisible('price')" class="text-right text-medium-emphasis text-no-wrap"><span class="mp-money">{{ money(li.price).symbol }}{{ money(li.price).integer }}<span class="mp-money__cents">.{{ money(li.price).cents }}</span></span></td>
                <td v-if="isVisible('qty')" class="text-center text-medium-emphasis">{{ li.qty }}</td>
                <td v-if="isVisible('coupon')" class="text-body-2 text-medium-emphasis">{{ li.coupon ?? '—' }}</td>
                <td v-if="isVisible('discount')" class="text-right text-medium-emphasis">{{ li.discountPct ? discountText(li) : '—' }}</td>
                <td class="text-right font-weight-semibold text-no-wrap"><span class="mp-money">{{ money(lineTotal(li.qty, li.price, li.discountPct)).symbol }}{{ money(lineTotal(li.qty, li.price, li.discountPct)).integer }}<span class="mp-money__cents">.{{ money(lineTotal(li.qty, li.price, li.discountPct)).cents }}</span></span></td>
              </tr>
            </tbody>
          </v-table>
          <div class="pa-5 pt-4 d-flex flex-column gap-2 od-totals">
            <div v-for="(row, i) in totalRows(order)" :key="i" class="d-flex justify-space-between text-body-2"><span class="text-medium-emphasis">{{ row.label }}</span><span class="mp-money">{{ money(String(row.amount)).formatted }}</span></div>
            <div class="d-flex justify-space-between align-baseline pt-3 mt-1 od-total-row">
              <span class="text-body-2 font-weight-medium">Net payable ({{ order.currency }})</span>
              <span class="od-total-amount mp-money">{{ heroMoney.symbol }}{{ heroMoney.integer }}<span class="mp-money__cents">.{{ heroMoney.cents }}</span></span>
            </div>
            <div v-for="row in taxIncluded" :key="row.label" class="d-flex justify-space-between text-body-2 text-medium-emphasis"><span>Includes {{ row.label }}</span><span class="mp-money">{{ money(String(row.amount)).formatted }}</span></div>
            <div v-if="order.tax?.exempt" class="text-body-2 text-medium-emphasis">Sold without tax, by certificate {{ order.tax.exempt.number || order.tax.exempt.certificate }}</div>
            <div v-if="order.pos?.totals.tip" class="d-flex justify-space-between text-body-2 text-medium-emphasis"><span>Tip, paid on top</span><span class="mp-money">{{ money(String(order.pos.totals.tip)).formatted }}</span></div>
          </div>
        </v-card>

        <!-- Payment -->
        <v-card flat border rounded="lg" class="pa-5">
          <MpSectionHeader icon="credit-card" title="Payment">
            <template #actions>
              <MpStatusChip :status="order.paymentStatus" type="payment" size="sm" />
              <v-btn v-if="paymentRoute" size="small" variant="text" class="text-none" append-icon="arrow-right" :to="paymentRoute">View in Maropay</v-btn>
            </template>
          </MpSectionHeader>
          <TradePaymentDrawer v-model="selectedInvoice" />
          <MpAlert v-if="order.overCredit && order.status === 'On Hold'" tone="warning" live="off" class="mb-4" title="Over the company’s credit">
            {{ money(order.overCredit).formatted }} over its limit. Nothing is packed until you let it go.
            <template #actions><v-btn variant="outlined" size="small" @click="store.releaseOrder(order.id)">Let it go</v-btn></template>
          </MpAlert>
          <MpAlert v-if="invoice" tone="info" :title="invoice.number" class="mb-4">
            {{ invoiceStanding(invoice, invoiceDay(Date.now()), order.paymentStatus === 'Refunded') }}
            <template #actions>
              <v-btn variant="text" @click="selectedInvoice = invoice">{{ invoice.receipt ? 'View payment' : isUnpaid(invoice) ? 'Record payment' : 'View invoice' }}</v-btn>
            </template>
          </MpAlert>
          <MpAlert v-else-if="payment?.status === 'authorised'" tone="warning" live="off" class="mb-4" :title="payment.authorisationExpiresAt ? `Capture by ${formatDay(payment.authorisationExpiresAt)}` : 'Waiting for capture'">
            The payment is authorised but not taken yet. Capture it before then, or the authorisation lapses.
            <template v-if="canCapturePayment || canVoidPayment" #actions>
              <v-btn v-if="canCapturePayment" size="small" variant="outlined" class="text-none" @click="captureDialog = true">Capture {{ formatMoney(payment.amount) }}</v-btn>
              <v-btn v-if="canVoidPayment" size="small" variant="text" class="text-none" @click="voidDialog = true">Cancel authorisation</v-btn>
            </template>
          </MpAlert>
          <MpAlert v-else-if="payment?.status === 'processing' && isManualKind(payment.provider)" tone="info" live="off" class="mb-4" :title="`Awaiting ${payment.methodLabel}`">
            The shopper chose {{ payment.methodLabel }}. Mark the order as paid once the money arrives.
            <template v-if="canRecordManual" #actions>
              <v-btn size="small" variant="outlined" class="text-none" @click="recordManual('received')">Mark as paid</v-btn>
              <v-btn size="small" variant="text" class="text-none" @click="recordManual('not_received')">Payment didn’t arrive</v-btn>
            </template>
          </MpAlert>
          <MpAlert v-else-if="payment?.status === 'processing'" tone="info" live="off" class="mb-4" title="Payment processing">
            {{ payment.methodLabel }} can take a few business days to confirm, so the order stays Pending until the shopper’s bank confirms.
          </MpAlert>
          <dl class="mp-label-value mt-2">
            <div>
              <dt>Reference</dt>
              <dd>{{ order.paymentReference }}</dd>
            </div>
            <div>
              <dt>Method</dt>
              <dd v-if="order.tenders && order.tenders.length > 1">
                <div v-for="(t, i) in order.tenders" :key="i">{{ TENDER_LABELS[t.type] }} {{ money(String(t.amount + (t.tip ?? 0))).formatted }}</div>
              </dd>
              <dd v-else>{{ order.paymentMethod }}</dd>
            </div>
            <div v-if="paymentProviderLabel">
              <dt>Provider</dt>
              <dd>{{ paymentProviderLabel }}</dd>
            </div>
            <div>
              <dt>Captured</dt>
              <dd>{{ calendarDay(order.paymentCapturedAt) }}</dd>
            </div>
            <!-- A trade buyer's own purchase order number, when they gave one at checkout. -->
            <div v-if="order.poNumber">
              <dt>PO number</dt>
              <dd>{{ order.poNumber }}</dd>
            </div>
            <!-- The store's own fields, as they were filled in; the quote it was ordered from is one of them. -->
            <div v-for="value in order.own" :key="value.label">
              <dt>{{ value.label }}</dt>
              <dd><RouterLink v-if="value.label === 'Quote' && order.channelId" class="mp-link" :to="{ name: 'QuoteDetail', params: { accountId, channelId: order.channelId, number: value.value } }">{{ value.value }}</RouterLink><template v-else>{{ value.value }}</template></dd>
            </div>
            <div v-if="paymentBreakdown && isPositive(paymentBreakdown.refunded)">
              <dt>Refunded</dt>
              <dd>{{ formatMoney(paymentBreakdown.refunded) }} · {{ formatMoney(paymentBreakdown.remainingRefundable) }} left to refund</dd>
            </div>
            <div v-else-if="refunded">
              <dt>Refunded</dt>
              <dd>{{ money(String(refunded)).formatted }} · {{ money(String(refundable)).formatted }} left to refund</dd>
            </div>
          </dl>
        </v-card>

        <!-- Fulfillment -->
        <v-card flat border rounded="lg" class="pa-5">
          <MpSectionHeader icon="package-check" title="Fulfillment">
            <template #actions>
              <MpStatusChip :status="shown.status" type="fulfillment" size="sm" show-icon class="align-self-center" />
            </template>
          </MpSectionHeader>
          <div class="my-5">
            <MpWizardSteps :steps="[...FULFILLMENT_STAGES]" :current="stageIndex" />
            <!-- The next step and the way to it; the button goes under the sentence where there is no room beside it. -->
            <div v-if="nextHint || linkedFulfillment || canMarkFulfilled" class="d-flex flex-wrap align-center justify-space-between ga-3 mt-4">
              <p v-if="nextHint" class="text-body-2 text-medium-emphasis mb-0">{{ nextHint }}</p>
              <v-btn v-if="canMarkFulfilled" size="small" variant="outlined" class="text-none" @click="fulfillDialog = true">Mark fulfilled</v-btn>
              <v-btn v-if="linkedFulfillment" size="small" variant="outlined" class="text-none" append-icon="arrow-right" :to="{ name: 'FulfillmentDetail', params: { accountId, fulfillmentId: linkedFulfillment.id } }">Open {{ fulfillmentNumber(linkedFulfillment.id) }}</v-btn>
            </div>
          </div>
          <dl class="mp-label-value">
            <div>
              <dt>Fulfilled from</dt>
              <dd>{{ store.pickedFrom(order) }}</dd>
            </div>
            <div v-if="shown.tracking">
              <dt>Tracking</dt>
              <dd>{{ shown.tracking.courier }} · {{ shown.tracking.number }}</dd>
            </div>
          </dl>
        </v-card>

        <!-- Addresses -->
        <div v-if="!order.pos" class="od-address-row">
          <v-card v-for="kind in (['shipping', 'billing'] as const)" :key="kind" flat border rounded="lg" class="pa-5">
            <MpSectionHeader :icon="kind === 'shipping' ? 'truck' : 'receipt'" :title="kind === 'shipping' ? 'Shipping Address' : 'Billing Address'">
              <template #actions>
                <v-btn icon="pencil" variant="text" size="small" density="comfortable" :aria-label="`Edit ${kind} address`" @click="openAddressDrawer(kind)" />
              </template>
            </MpSectionHeader>
            <dl class="mp-label-value od-address-grid mt-1">
              <div>
                <dt>Recipient</dt>
                <dd>{{ (kind === 'shipping' ? order.shippingAddress : order.billingAddress).name }}</dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>
                  {{ (kind === 'shipping' ? order.shippingAddress : order.billingAddress).line1 }}<br>
                  {{ placeLine(kind === 'shipping' ? order.shippingAddress : order.billingAddress) }}
                </dd>
              </div>
              <div>
                <dt>Country</dt>
                <dd>{{ (kind === 'shipping' ? order.shippingAddress : order.billingAddress).country }}</dd>
              </div>
              <!-- The signature choice and delivery instructions the shopper gave at checkout. -->
              <div v-if="kind === 'shipping' && order.notes">
                <dt>Notes</dt>
                <dd class="text-pre-line">{{ order.notes }}</dd>
              </div>
            </dl>
          </v-card>
        </div>
      </div>

      <!-- ═══ RIGHT SIDEBAR (sticky) ════════════════════════════════ -->
      <div class="od-sidebar d-flex flex-column gap-4">
        <!-- Customer -->
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader icon="user" title="Customer" />
          <div class="d-flex align-center ga-3">
            <v-avatar color="primary" size="40" class="font-weight-bold flex-shrink-0" aria-hidden="true">{{ order.customer.avatar }}</v-avatar>
            <div class="od-customer">
              <RouterLink v-if="contact" :to="{ name: 'ContactDetail', params: { accountId, id: contact.id } }" class="mp-link text-body-2">{{ order.customer.name }}</RouterLink>
              <div v-else class="text-body-2 font-weight-medium">{{ order.customer.name }}</div>
              <div v-if="order.customer.email.includes('@')"><a :href="`mailto:${order.customer.email}`" class="text-body-2 text-medium-emphasis od-link">{{ order.customer.email }}</a></div>
              <div v-if="phone"><a :href="`tel:${phone}`" class="text-body-2 text-medium-emphasis od-link">{{ phone }}</a></div>
            </div>
          </div>
          <template v-if="company || order.placedBy">
            <v-divider class="my-4" />
            <dl class="mp-label-value mp-label-value--inline">
              <div v-if="company"><dt>Company</dt><dd><RouterLink :to="{ name: 'CompanyDetail', params: { accountId, id: company.id } }" class="mp-link">{{ company.name }}</RouterLink></dd></div>
              <div v-if="order.placedBy"><dt>Placed by</dt><dd>{{ order.placedBy }}, your team</dd></div>
            </dl>
          </template>
          <template v-if="soldAt.length">
            <v-divider class="my-4" />
            <dl class="mp-label-value mp-label-value--inline">
              <div v-for="row in soldAt" :key="row.label">
                <dt>{{ row.label }}</dt>
                <dd>{{ row.value }}</dd>
              </div>
            </dl>
          </template>
        </v-card>

        <!-- Subscriptions this order started or renewed -->
        <v-card v-for="sub in orderSubscriptions" :key="sub.id" flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader icon="repeat" :title="`Subscription ${sub.number}`">
            <template #actions>
              <MpStatusChip :status="statusLabel(sub)" type="subscription" size="sm" />
            </template>
          </MpSectionHeader>
          <dl class="mp-label-value mp-label-value--inline">
            <div v-for="fact in subscriptionFacts(sub)" :key="fact.label">
              <dt>{{ fact.label }}</dt>
              <dd>{{ fact.value }}</dd>
            </div>
          </dl>
          <div class="d-flex align-center flex-wrap ga-2 mt-4">
            <v-btn size="small" variant="text" class="text-none" append-icon="arrow-right" :to="{ name: 'SubscriptionDetail', params: { accountId, subscriptionId: sub.id } }">View subscription</v-btn>
            <v-btn v-if="allowedActions(sub).includes('cancel')" size="small" variant="text" color="error" class="text-none" @click="askCancelSubscription(sub)">Cancel subscription</v-btn>
          </div>
        </v-card>

        <!-- Tags -->
        <v-card flat border rounded="lg" class="pa-5">
          <MpSectionHeader icon="tags" title="Tags" />
          <v-combobox
            :model-value="order.tags"
            :items="tagSuggestions"
            label="Tags"
            multiple
            chips
            closable-chips
            placeholder="e.g. VIP, gift"
            @update:model-value="onTagsChange"
          />
        </v-card>

        <!-- Timeline -->
        <v-card flat border rounded="lg" class="pa-5">
          <MpSectionHeader icon="history" :title="`Timeline (${order.timeline.length})`" />
          <v-textarea
            v-model="noteText"
            label="Internal note"
            rows="3"
            auto-grow
          />
          <div class="d-flex justify-end mt-3 mb-4">
            <v-btn size="small" color="primary" variant="flat" class="text-none" :disabled="!noteText.trim()" @click="addNote">Add Note</v-btn>
          </div>
          <div class="od-timeline">
            <div v-for="entry in timelineNewestFirst" :key="entry.id" class="od-event">
              <span class="od-event__icon" :class="{ 'od-event__icon--note': entry.kind === 'note' }">
                <v-icon size="13">{{ timelineIcon(entry) }}</v-icon>
              </span>
              <div class="min-width-0">
                <div class="od-event__head">
                  <span class="od-event__title">{{ entry.text }}</span>
                  <span class="od-event__time mp-money">{{ calendarDay(entry.date) }}</span>
                </div>
                <div v-if="entry.kind === 'note'" class="od-event__meta">Internal note</div>
              </div>
            </div>
          </div>
        </v-card>
      </div>
    </div>

    <!-- ── Cancel confirmation ─────────────────────────────────────── -->
    <MpConfirmDialog
      v-model="cancelDialog"
      title="Cancel this order?"
      :message="`Cancel ${order.orderNumber} for ${order.customer.name}? Nothing more is sent for it. This cannot be undone.`"
      :consequences="cancelNotes"
      confirm-label="Cancel order"
      cancel-label="Keep order"
      danger
      @confirm="confirmCancel"
    />

    <MpConfirmDialog
      v-model="confirmLeave"
      :title="leaveTitle"
      :message="leaveMessage"
      :confirm-label="leaveConfirmLabel"
      danger
      @confirm="noteText = ''; discardAndLeave()"
    />

    <MarkFulfilledDialog v-model="fulfillDialog" :order="order" />

    <!-- ── Cancel a subscription this order belongs to ─────────────── -->
    <MpDialog
      v-model="subCancelDialog"
      :title="`Cancel subscription ${subToCancel?.number ?? ''}?`"
      :subtitle="subToCancel ? `${subToCancel.customer.name} · ${subToCancel.product}` : undefined"
      icon="circle-x"
      tone="error"
      size="sm"
    >
      <p class="text-body-2 mb-0">Every future charge stops and nothing more is sent. This order stays as it is. This can’t be undone: the customer would have to subscribe again.</p>
      <v-select v-model="subCancelReason" :items="subCancelReasons" label="Reason *" />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="subCancelDialog = false">Keep subscription</v-btn>
        <v-btn color="error" variant="flat" class="text-none" @click="confirmCancelSubscription">Cancel subscription</v-btn>
      </template>
    </MpDialog>

    <!-- ── Maropay: capture, cancel and refund go to the payment's provider ── -->
    <template v-if="payment">
      <MpConfirmDialog
        v-model="captureDialog"
        :title="`Capture ${formatMoney(payment.amount)}?`"
        message="The shopper is charged now."
        :consequences="['The order is marked Paid.', 'The money joins a Maropay payout once it settles.']"
        confirm-label="Capture"
        @confirm="capturePayment"
      />
      <MpConfirmDialog
        v-model="voidDialog"
        title="Cancel this authorisation?"
        message="The shopper won’t be charged, and the hold on their card is released."
        :consequences="['You can’t capture this payment afterwards.', 'The order stays open — cancel it separately if you won’t fulfil it.']"
        confirm-label="Cancel authorisation"
        danger
        @confirm="voidPayment"
      />
      <MaropayRefundDrawer
        v-if="paymentBreakdown"
        v-model="maropayRefundOpen"
        :payment="payment"
        :remaining="paymentBreakdown.remainingRefundable"
        :store-name="maropay.channelName(payment.channelId)"
        :refund="(amount, reason, key) => maropay.refund(payment!.id, amount, reason, key)"
        @refunded="onMaropayRefunded"
      />
    </template>

    <!-- ── Refund dialog ────────────────────────────────────────────── -->
    <MpDrawerWrapper v-model="refundDialog" :title="`Refund ${order.orderNumber}`" size="sm">
      <MpAlert v-if="byHand" tone="info" live="off" title="Send the money yourself">
        This order was paid outside the store, so nothing is sent from here. This records the refund on the order.
      </MpAlert>
      <div class="text-body-2 text-medium-emphasis">Up to {{ money(String(refundable)).formatted }}{{ byHand ? '' : `, back to ${order.paymentMethod}` }}.<template v-if="refunded">{{ ` ${money(String(refunded)).formatted} has been refunded already.` }}</template><template v-if="order.pos"> Stock stays as it is: to put items back in stock, refund the sale at the register.</template></div>
      <MpAlert v-if="refundSplit" tone="info" live="polite">Give back {{ refundSplit }}.</MpAlert>
      <MpFormGrid>
        <v-text-field v-model="refundAmount" label="Refund amount" :prefix="heroMoney.symbol" type="number" />
        <v-select v-model="refundReason" :items="refundReasons" label="Reason *" placeholder="Choose a reason" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="refundDialog = false">Cancel</v-btn>
        <v-btn color="error" variant="flat" class="text-none" :disabled="!refundValid || !refundReason" @click="submitRefund">Issue Refund</v-btn>
      </template>
    </MpDrawerWrapper>

    <!-- ── Address drawer ───────────────────────────────────────────── -->
    <MpDrawerWrapper v-model="addressDrawer" :title="addressKind === 'shipping' ? 'Edit Shipping Address' : 'Edit Billing Address'" size="sm">
      <MpFormGrid :cols="2">
        <v-text-field v-model="addressForm.name" label="Full name *" :error-messages="addressErrors.name" class="mp-form-grid__full" />
        <v-text-field v-model="addressForm.line1" label="Address *" :error-messages="addressErrors.line1" class="mp-form-grid__full" />
        <v-text-field v-model="addressForm.city" label="City *" :error-messages="addressErrors.city" />
        <v-text-field v-model="addressForm.region" :label="regionRequired(addressForm.country) ? 'State / Region *' : 'State / Region'" :error-messages="addressErrors.region" />
        <v-text-field v-model="addressForm.postalCode" label="Postal code *" :error-messages="addressErrors.postalCode" />
        <v-text-field v-model="addressForm.country" label="Country *" :error-messages="addressErrors.country" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="addressDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="saveAddress">Save Address</v-btn>
      </template>
    </MpDrawerWrapper>
  </div>

  <!-- ── Not found ─────────────────────────────────────────────────── -->
  <div v-else class="pa-10">
    <MpErrorState
      emphasis="prominent"
      illustration="not-found"
      title="Order not found"
      description="This order may have been removed, or the link is incorrect."
      action-label="Back to Sales Orders"
      action-icon="arrow-left"
      @action="router.push(ordersListRoute)"
    />
  </div>
</template>

<style scoped>
.order-detail-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 20px;
  align-items: start;
}
/* A column is as wide as the page, never its widest content: the line-items table scrolls in its own card. */
.order-detail-layout > * {
  min-width: 0;
}

.od-sidebar {
  position: sticky;
  top: 16px;
}

@media (max-width: 1100px) {
  .order-detail-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .od-sidebar {
    position: static;
  }
}

.od-address-grid {
  grid-template-columns: 1fr;
  gap: 14px;
}
.od-address-grid dd {
  line-height: 1.5;
}

.od-address-row {
  display: flex;
  gap: 16px;
}
.od-address-row > * {
  flex: 1 1 0;
  min-width: 0;
}

@media (max-width: 800px) {
  .od-address-row {
    flex-direction: column;
  }
  .od-address-row > * {
    flex-basis: auto;
  }
}

/* Silent line-items table: transparent header, hairline rows */
.od-items-table :deep(th) {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  color: rgb(var(--v-theme-on-surface-variant));
  background: transparent;
}
.od-items-table :deep(tbody td) {
  font-size: 14px;
}

/* Totals block */
.od-total-row {
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.od-total-amount {
  font-size: 16px;
  font-weight: 700;
}

/* A long email wraps inside the side column. */
.od-customer {
  min-width: 0;
  overflow-wrap: anywhere;
}

.od-link {
  text-decoration: none;
}
.od-link:hover {
  color: rgb(var(--v-theme-primary));
  text-decoration: underline;
}

/* Timeline — typed-glyph rail with a connecting hairline */
.od-timeline {
  display: flex;
  flex-direction: column;
  gap: 18px;
  position: relative;
}
.od-event {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  position: relative;
}
/* connecting line between glyph nodes */
.od-event:not(:last-child)::before {
  content: '';
  position: absolute;
  left: 12px;
  top: 26px;
  bottom: -18px;
  width: 1px;
  background: rgba(var(--v-theme-on-surface), 0.1);
}
.od-event__icon {
  flex-shrink: 0;
  width: 25px;
  height: 25px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgb(var(--v-theme-surface));
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  color: rgb(var(--v-theme-on-surface-variant));
  z-index: 1;
}
.od-event__icon--note {
  border-color: rgba(var(--v-theme-primary), 0.35);
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.06);
}
.od-event__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.od-event__title {
  font-size: 13px;
  font-weight: 550;
  line-height: 1.4;
  color: rgb(var(--v-theme-on-surface));
  min-width: 0;
}
.od-event__time {
  flex-shrink: 0;
  font-size: 12px;
  color: rgb(var(--v-theme-on-surface-variant));
}
.od-event__meta {
  margin-top: 2px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgb(var(--v-theme-on-surface-variant));
}
</style>
