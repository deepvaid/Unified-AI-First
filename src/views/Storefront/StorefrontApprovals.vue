<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ApprovalRequest } from '@/b2b/approvals'
import { requestSays } from '@/b2b/approvals'
import { quoteSums } from '@/b2b/quotes'
import { money, parseDecimal, zero } from '@/maropay/money'
import { unitsToSell } from '@/storefront/cart'
import { placedOn } from '@/storefront/shopperOrders'
import { useCommerceStore } from '@/stores/useCommerce'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
import MpDialog from '@/components/MpDialog.vue'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontBusinessNav from './StorefrontBusinessNav.vue'
import { useBuyerLines } from './buyerLines'

// /account/approvals: orders that wait for somebody at the company. Whoever may approve sees what is on each, what it
// does to the month of the buyer who asks, and places it or says no. The one who asked sees where theirs stand.
const { storefront, currency, placeOnAccount } = useBuyerLines()
const team = useTradeTeamStore()
const trade = useTradeAccountsStore()
const commerce = useCommerceStore()
const format = storefront.formatExact
const buyer = storefront.trade.buyer
const requests = computed(() => (buyer.value ? team.requestsOf(buyer.value) : []))
const mine = (request: ApprovalRequest) => request.buyer.id === buyer.value?.id
const waiting = computed(() => requests.value.filter((request) => request.status === 'Waiting' && !mine(request)))
const totalOf = (request: ApprovalRequest) => quoteSums(request.lines, currency.value).total
const cost = (price: string, qty: number) => format(money((parseDecimal(price, currency.value) ?? zero(currency.value)).amount * qty, currency.value))
const shortOf = (request: ApprovalRequest) => request.lines.filter((line) => unitsToSell(commerce.products.find(({ id }) => id === line.productId), line.variantId) < line.qty).map(({ name }) => name)
const who = (request: ApprovalRequest) => trade.buyerFor(request.channelId, request.buyer.email, request.companyId)
const spent = (request: ApprovalRequest) => { const one = who(request); return one ? format(team.spentThisMonth(one, currency.value)) : '' }
const orderOf = (request: ApprovalRequest) => (request.orderId ? commerce.getOrderById(request.orderId) : undefined)
const numberOf = (orderNumber: string) => orderNumber.replace('#', '')

const busy = ref('')
const failed = ref<Record<string, string>>({})
async function approve(request: ApprovalRequest) {
  const one = who(request)
  if (!buyer.value || busy.value) return
  if (!one) { failed.value = { ...failed.value, [request.id]: `${request.buyer.name} no longer buys for this company.` }; return }
  busy.value = request.id
  const terms = trade.creditFor(one.company)
  // On account it is ordered now. A company that pays at checkout: whoever asked goes and pays.
  const onAccount = terms.paymentTerms !== 'none' && team.can(one, 'account')
  const order = onAccount ? await placeOnAccount(one, request.lines.map((line) => ({ product: line.name, sku: line.sku, qty: line.qty, price: line.price, productId: line.productId, ...(line.variantId !== undefined && { variantId: line.variantId, variantTitle: line.option ?? '' }) })), totalOf(request), { poNumber: request.poNumber, own: [...(request.own ?? []), { label: 'Approved by', value: buyer.value.name, buyer: true }] }) : null
  busy.value = ''
  if (onAccount && !order) { failed.value = { ...failed.value, [request.id]: `It comes to more than the ${format(terms.available)} of credit ${one.company.name} has left.` }; return }
  team.decide(request, buyer.value, { status: 'Approved', ...(order && { orderId: order.id }) })
  storefront.announce(order ? `Order ${order.orderNumber} is placed for ${request.buyer.name}.` : `${request.number} is approved. ${request.buyer.name} pays it at checkout.`)
}
const declining = ref<ApprovalRequest>()
const reason = ref('')
function decline() {
  if (declining.value && buyer.value) team.decide(declining.value, buyer.value, { status: 'Declined', ...(reason.value.trim() && { reason: reason.value.trim() }) })
  declining.value = undefined
  reason.value = ''
}
</script>

<template>
  <div class="sfb">
    <StorefrontBusinessNav />
    <div class="sfb__head"><div><h1 class="sf-page-title">Approvals</h1><p v-if="buyer" class="sfb__sub sf-muted">{{ waiting.length ? `${waiting.length} ${waiting.length === 1 ? 'order waits' : 'orders wait'} for you.` : storefront.trade.can('approve') ? 'Nothing waits for you.' : 'Orders you asked for, and where they stand.' }}</p></div></div>
    <div v-if="!buyer" class="sfb__empty"><p>Approvals are for business accounts. Sign in with the email your company buys with.</p><StorefrontAnchor href="/account" class="sf-button">Sign in</StorefrontAnchor></div>
    <div v-else-if="!requests.length" class="sfb__empty"><p><strong>No requests yet</strong></p><p>{{ buyer.isCompanyAdmin ? 'Give a buyer a limit on the Company page. Orders above it wait here for you.' : 'An order you may not place by yourself waits here until it is approved.' }}</p><StorefrontAnchor v-if="buyer.isCompanyAdmin" href="/account/company" class="sf-button">Open Company</StorefrontAnchor></div>
    <ul v-else class="sfb__list">
      <li v-for="request in requests" :key="request.id" class="sfb__card sfa">
        <div class="sfb__what">
          <h2 class="sfb__name">{{ mine(request) ? request.number : request.buyer.name }}, {{ format(totalOf(request)) }}</h2>
          <span class="sfb__fact">{{ [...(mine(request) ? [] : [request.number]), trade.companyById(request.companyId)?.name, `asked ${placedOn(request.askedAt)}`, request.poNumber && `PO ${request.poNumber}`].filter(Boolean).join(' · ') }}</span>
          <span v-if="request.status === 'Waiting' && !mine(request)" class="sfb__fact">Ordered {{ spent(request) }} this month before it</span>
        </div>
        <span class="sfb__mark" :class="{ 'is-due': request.status === 'Waiting' }">{{ requestSays(request) }}</span>
        <p v-if="request.note" class="sfa__wide">“{{ request.note }}”</p>
        <table class="sfb__table sfa__wide">
          <thead class="sfb__sr"><tr><th scope="col">Product</th><th scope="col">Quantity</th><th scope="col">Total</th></tr></thead>
          <tbody><tr v-for="line in request.lines" :key="line.sku"><th scope="row">{{ [line.name, line.option].filter(Boolean).join(', ') }}<span class="sfb__fact d-block">{{ line.sku }}</span></th><td class="is-num">{{ line.qty }} × {{ cost(line.price, 1) }}</td><td class="is-num">{{ cost(line.price, line.qty) }}</td></tr></tbody>
        </table>
        <p v-if="request.status === 'Waiting' && shortOf(request).length" class="sf-field__error sfa__wide">Not all in stock now: {{ shortOf(request).join(', ') }}.</p>
        <p v-if="failed[request.id]" class="sf-field__error sfa__wide" role="alert">{{ failed[request.id] }}</p>
        <div v-if="request.status === 'Waiting' && !mine(request)" class="sfb__actions sfa__wide">
          <button type="button" class="sf-button" :disabled="busy === request.id || !!shortOf(request).length" @click="approve(request)">Approve and order</button>
          <button type="button" class="sf-button sf-button--secondary" @click="declining = request">Say no</button>
        </div>
        <p v-else-if="request.status === 'Waiting'" class="sfb__fact sfa__wide">{{ request.why }} {{ team.approvers(request).map(({ name }) => name).join(' or ') || 'The store' }} decides.</p>
        <p v-else class="sfb__fact sfa__wide">
          {{ request.status === 'Approved' ? 'Approved' : 'Declined' }} by {{ request.decidedBy }} on {{ placedOn(request.decidedAt!) }}{{ request.reason ? `: ${request.reason}` : '.' }}
          <StorefrontAnchor v-if="orderOf(request)" :href="`/account/orders/${numberOf(orderOf(request)!.orderNumber)}`" class="sfb__link">See order {{ orderOf(request)!.orderNumber }}</StorefrontAnchor>
          <StorefrontAnchor v-else-if="request.status === 'Approved' && mine(request)" :href="`/checkout?request=${request.number}`" class="sf-button">Pay and order</StorefrontAnchor>
        </p>
      </li>
    </ul>
    <MpDialog :model-value="!!declining" size="sm" :title="`Say no to ${declining?.buyer.name ?? ''}?`" subtitle="They read your words, and can ask again." @update:model-value="(now: boolean) => { if (!now) declining = undefined }">
      <div class="sf-field"><label for="sfa-why">Why? (optional)</label><textarea id="sfa-why" v-model="reason" class="sf-input sfa__note" rows="3" maxlength="300" /></div>
      <template #footer><button type="button" class="sf-button sf-button--secondary" @click="declining = undefined">Cancel</button><button type="button" class="sf-button" @click="decline">Say no</button></template>
    </MpDialog>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped src="./storefront-business.css"></style>
<style scoped>
.sfa {
  align-items: flex-start;
}

.sfa h2 {
  margin: 0;
}

.sfa__wide {
  flex-basis: 100%;
  margin: 0;
}

.sfa .sfb__table th,
.sfa .sfb__table td {
  padding-inline: 0 12px;
}

.sfa .sfb__table .is-num:last-child {
  padding-inline-end: 0;
}

.sfa__note {
  height: auto;
  padding-block: 10px;
  resize: vertical;
}
</style>
