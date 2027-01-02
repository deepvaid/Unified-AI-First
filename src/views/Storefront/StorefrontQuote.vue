<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { invoiceDate } from '@/b2b/invoices'
import { fieldsOn, ownText } from '@/b2b/ownFields'
import { quoteStanding, quoteSums } from '@/b2b/quotes'
import type { QuoteLine } from '@/b2b/quotes'
import { localDateKey } from '@/maropay/model'
import { money, parseDecimal, zero } from '@/maropay/money'
import { unitsToSell } from '@/storefront/cart'
import { placedOn } from '@/storefront/shopperOrders'
import { useCommerceStore } from '@/stores/useCommerce'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import MpDialog from '@/components/MpDialog.vue'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontBusinessNav from './StorefrontBusinessNav.vue'
import { useBuyerLines } from './buyerLines'
import { quoteSays } from './quoteWords'

// One quote (/account/quotes/Q-1002): the store's price beside the buyer's usual one, until when it stands, and "Order at
// this price", which opens checkout with exactly this (StorefrontCheckout, `?quote=`).
const route = useRoute()
const router = useRouter()
const { storefront, channelId, currency } = useBuyerLines()
const desk = useTradeDeskStore()
const commerce = useCommerceStore()
const format = storefront.formatExact
const buyer = storefront.trade.buyer
const today = localDateKey(Date.now())
const quote = computed(() => (buyer.value ? desk.quotesOf(buyer.value).find(({ number }) => number === route.params.number) : undefined))
const stands = computed(() => (quote.value ? quoteStanding(quote.value, today) : 'Expired'))
const sums = computed(() => quoteSums(quote.value?.lines ?? [], currency.value))
const priced = computed(() => stands.value !== 'Requested')
/** What the store cannot send now, though it quoted it: ordering waits until it can. */
const shortOf = (line: QuoteLine): string => {
  const left = unitsToSell(commerce.products.find(({ id }) => id === line.productId), line.variantId)
  return left < line.qty ? (left ? `Only ${left} in stock now.` : 'Out of stock now.') : ''
}
const short = computed(() => stands.value === 'Sent' && !!quote.value?.lines.some(shortOf))
const cost = (price: string, qty = 1) => { const one = parseDecimal(price, currency.value) ?? zero(currency.value); return format(money(one.amount * qty, currency.value)) }
const own = computed(() => fieldsOn(desk.allFields(channelId.value), 'quote', true).flatMap((field) => (quote.value?.own?.[field.id] ? [{ label: field.label, value: ownText(field, quote.value.own[field.id]!) }] : [])))
const order = computed(() => (quote.value?.orderId ? commerce.getOrderById(quote.value.orderId) : undefined))

const declining = ref(false)
const reason = ref('')
function decline() {
  if (quote.value) desk.declineQuote(quote.value, 'buyer', reason.value)
  declining.value = false
}
/** The same products and quantities again, for a new price. */
async function askAgain() {
  if (!quote.value || !buyer.value) return
  const again = desk.askQuote(buyer.value, { lines: quote.value.lines.map(({ offer: _offer, ...line }) => line), note: `Again, after ${quote.value.number}.`, own: quote.value.own })
  if (again) await router.push(storefront.link(`/account/quotes/${again.number}`))
}
</script>

<template>
  <div class="sfb">
    <StorefrontBusinessNav />
    <div v-if="!quote" class="sfb__empty"><h1 class="sf-page-title">Quote not found</h1><p>{{ buyer ? 'It may be another company’s, or the link is incorrect.' : 'Sign in with the email your company buys with to see it.' }}</p><StorefrontAnchor :href="buyer ? '/account/quotes' : '/account'" class="sf-button">{{ buyer ? 'See your quotes' : 'Sign in' }}</StorefrontAnchor></div>
    <template v-else>
      <StorefrontAnchor href="/account/quotes" class="sfb__link">All quotes</StorefrontAnchor>
      <div class="sfb__head sfq__head">
        <div><h1 class="sf-page-title">{{ quote.number }}</h1><p class="sfb__sub sf-muted">Asked {{ placedOn(quote.askedAt) }} by {{ quote.buyer.name }}</p></div>
        <span class="sfb__mark" :class="{ 'is-due': stands === 'Sent' }">{{ quoteSays(quote, today) }}</span>
      </div>

      <p v-if="stands === 'Sent'" class="sfq__says">{{ format(sums.total) }} <span>until {{ invoiceDate(quote.validUntil!) }}{{ sums.saved.amount > 0 ? `, ${format(sums.saved)} under your usual price` : '' }}</span></p>
      <p v-else-if="stands === 'Requested'">We usually answer within one working day, and email {{ quote.buyer.email }} when the price is here.</p>
      <p v-else-if="stands === 'Expired'">This price stood until {{ invoiceDate(quote.validUntil!) }}. Ask again, and we send a new one.</p>
      <p v-if="stands === 'Sent' && quote.deposit">You pay {{ quote.deposit }}% when you order. The rest goes on your invoice.</p>
      <div v-if="quote.reply" class="sfb__note"><p><strong>{{ quote.sentBy ?? storefront.chrome.value.wordmark }} wrote:</strong> {{ quote.reply }}</p></div>
      <div v-if="stands === 'Declined' && quote.reason" class="sfb__note"><p>{{ quote.reason }}</p></div>

      <div class="sfb__scroll" role="region" aria-label="Products in this quote" tabindex="0">
        <table class="sfb__table">
          <thead><tr><th scope="col">Product</th><th scope="col" class="is-num">Quantity</th><th scope="col" class="is-num">Each</th><th scope="col" class="is-num">Total</th></tr></thead>
          <tbody>
            <tr v-for="line in quote.lines" :key="line.sku">
              <th scope="row">{{ [line.name, line.option].filter(Boolean).join(', ') }}<span class="sfb__fact d-block">{{ line.sku }}</span><span v-if="stands === 'Sent' && shortOf(line)" class="sf-field__error d-block">{{ shortOf(line) }}</span></th>
              <td class="is-num">{{ line.qty }}</td>
              <td class="is-num">{{ cost(line.offer ?? line.price) }}<s v-if="line.offer && line.offer !== line.price"><span class="sfb__sr">Your usual price </span>{{ cost(line.price) }}</s></td>
              <td class="is-num">{{ cost(line.offer ?? line.price, line.qty) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <dl class="sfb__sums">
        <div class="is-total"><dt>{{ priced ? 'Total' : 'At your usual prices' }}</dt><dd>{{ format(sums.total) }}</dd></div>
      </dl>
      <dl v-if="quote.note || own.length" class="sfq__asked">
        <div v-if="quote.note"><dt>What you wrote</dt><dd>{{ quote.note }}</dd></div>
        <div v-for="value in own" :key="value.label"><dt>{{ value.label }}</dt><dd>{{ value.value }}</dd></div>
      </dl>

      <div class="sfb__actions sfq__foot">
        <template v-if="stands === 'Sent'">
          <p v-if="short" class="sfq__short">We do not have all of it in stock now. Your price stays until {{ invoiceDate(quote.validUntil!) }}.</p>
          <StorefrontAnchor v-else :href="`/checkout?quote=${quote.number}`" class="sf-button">Order at this price</StorefrontAnchor>
          <button type="button" class="sf-button sf-button--secondary" @click="declining = true">Decline</button>
        </template>
        <StorefrontAnchor v-else-if="order" :href="`/account/orders/${order.orderNumber.replace('#', '')}`" class="sf-button sf-button--secondary">See order {{ order.orderNumber }}</StorefrontAnchor>
        <button v-else-if="stands === 'Expired' || stands === 'Declined'" type="button" class="sf-button" @click="askAgain">Ask again</button>
      </div>

      <MpDialog v-model="declining" size="sm" title="Decline this quote?" subtitle="You can ask again at any time.">
        <div class="sf-field"><label for="sfq-why">Why? (optional)</label><textarea id="sfq-why" v-model="reason" class="sf-input sfq__why" rows="3" maxlength="300" placeholder="It helps us do better next time" /></div>
        <template #footer><button type="button" class="sf-button sf-button--secondary" @click="declining = false">Keep it</button><button type="button" class="sf-button" @click="decline">Decline</button></template>
      </MpDialog>
    </template>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped src="./storefront-business.css"></style>
<style scoped>
.sfq__head {
  margin-top: 12px;
}

.sfq__says {
  margin: 0 0 20px;
  font-size: 26px;
  font-weight: 700;
  line-height: 1.3;
  text-wrap: balance;
}

.sfq__says span {
  color: var(--sf-muted, #5f5f5f);
}

.sfq__asked {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 28px 0 0;
}

.sfq__asked dt {
  color: var(--sf-muted, #5f5f5f);
  font-size: 14px;
}

.sfq__asked dd {
  margin: 0;
}

.sfq__foot {
  margin-top: 28px;
}

.sfq__short {
  flex-basis: 100%;
  margin: 0;
}

.sfq__why {
  height: auto;
  padding-block: 10px;
  resize: vertical;
}
</style>
