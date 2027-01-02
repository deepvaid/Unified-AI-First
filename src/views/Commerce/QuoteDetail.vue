<script setup lang="ts">
// One quote (Commerce › B2B › Quotes): what a company asked for, and the store's answer: a price for each product, the
// last day it stands and a few words. The sentence beside the form says the whole offer. The rules are src/b2b/quotes.ts.
// The company orders it in the store; when somebody says yes on the phone, staff place it for them from here.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { invoiceDate, shiftDay, termsLabels } from '@/b2b/invoices'
import { fieldsOn, ownText } from '@/b2b/ownFields'
import { offerProblems, quoteStanding, quoteSums } from '@/b2b/quotes'
import type { QuoteLine } from '@/b2b/quotes'
import { useCompanyCatalog } from '@/composables/useCompanyCatalog'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { localDateKey } from '@/maropay/model'
import { money, parseDecimal, zero } from '@/maropay/money'
import { unitsToSell } from '@/storefront/cart'
import { currencyAffix } from '@/storefront/price'
import { placedOn } from '@/storefront/shopperOrders'
import { useCommerceStore } from '@/stores/useCommerce'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
import { QUOTE_STATUS } from './deskStatus'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const commerce = useCommerceStore()
const accountId = computed(() => String(route.params.accountId))
const quote = computed(() => desk.quoteById(String(route.params.channelId), String(route.params.number)))
const company = computed(() => (quote.value ? trade.companyById(quote.value.companyId) : undefined))
const { channel, currency, format } = useCompanyCatalog(accountId, company, () => quote.value?.buyer.email)
const affix = computed(() => currencyAffix(currency.value, channel.value?.webStore?.locale))
const today = localDateKey(Date.now())
const stands = computed(() => (quote.value ? quoteStanding(quote.value, today) : 'Expired'))
const ownRule = computed(() => useTradeTeamStore().depositOf(String(route.params.channelId)))
const salesperson = computed(() => company.value && useTradeTeamStore().salespersonOf(company.value))
const listRoute = computed(() => ({ name: 'Quotes', params: { accountId: accountId.value } }))
const credit = computed(() => (company.value ? trade.creditFor(company.value) : null))
const own = computed(() => fieldsOn(desk.allFields(String(route.params.channelId)), 'quote').flatMap((field) => (quote.value?.own?.[field.id] ? [{ label: field.label, value: ownText(field, quote.value.own[field.id]!) }] : [])))
const order = computed(() => (quote.value?.orderId ? commerce.getOrderById(quote.value.orderId) : undefined))

/* ── The offer ── */

const editing = ref(false)
const lines = ref<(Omit<QuoteLine, 'qty' | 'offer'> & { qty: number | string; offer: string })[]>([])
const validUntil = ref('')
const reply = ref('')
/** What they pay when they order, in percent; empty for the store's own rule. */
const deposit = ref('')
const depositWrong = computed(() => (deposit.value.trim() && !(Number.isInteger(Number(deposit.value)) && Number(deposit.value) >= 0 && Number(deposit.value) < 100) ? 'Enter 0 to 99.' : ''))
const snapshot = ref('')
const asText = () => JSON.stringify([lines.value.map(({ qty, offer }) => [Number(qty), Number(offer)]), validUntil.value, reply.value, deposit.value])
function load() {
  const one = quote.value
  lines.value = (one?.lines ?? []).map((line) => ({ ...line, offer: line.offer ?? line.price }))
  validUntil.value = one?.validUntil && one.validUntil >= today ? one.validUntil : shiftDay(today, 14)
  reply.value = one?.reply ?? ''
  deposit.value = one?.deposit === undefined ? '' : String(one.deposit)
  editing.value = one?.status === 'Requested'
  tried.value = false
  snapshot.value = asText()
}
const tried = ref(false)
watch(() => quote.value?.id, load, { immediate: true })
const asOffered = computed<QuoteLine[]>(() => lines.value.map((line) => ({ ...line, qty: Number(line.qty) })))
const problems = computed(() => offerProblems(asOffered.value, validUntil.value, today, currency.value))
const sums = computed(() => quoteSums(asOffered.value.filter((_, index) => !problems.value.lines[index]), currency.value))
const units = computed(() => asOffered.value.reduce((sum, { qty }) => sum + (qty || 0), 0))
const each = (price: string, qty = 1) => format(money((parseDecimal(price, currency.value) ?? zero(currency.value)).amount * (qty || 0), currency.value))
const stockOf = (line: Pick<QuoteLine, 'productId' | 'variantId' >) => unitsToSell(commerce.products.find(({ id }) => id === line.productId), line.variantId)
const stockNote = (line: { productId: number; variantId?: number; qty: number | string }) => { const left = stockOf(line); return Number.isFinite(left) ? `${left} in stock` : '' }
const isShort = (line: { productId: number; variantId?: number; qty: number | string }) => stockOf(line) < Number(line.qty)

const percent = ref('')
/** So much off their prices on every line: most offers are one number. */
function takeOff() {
  const off = Number(percent.value)
  if (!(off > 0 && off < 100)) return
  lines.value = lines.value.map((line) => ({ ...line, offer: (Math.round(Number(line.price) * (100 - off)) / 100).toFixed(2) }))
}

const says = computed(() => [
  { text: company.value?.name ?? 'The company', ink: true }, { text: 'pays' }, { text: format(sums.value.total), ink: true }, { text: `for ${units.value} ${units.value === 1 ? 'item' : 'items'}` },
  ...(sums.value.saved.amount > 0 ? [{ text: `, ${format(sums.value.saved)}`, ink: true }, { text: 'less than usual' }] : sums.value.saved.amount < 0 ? [{ text: ', more than usual' }] : [{ text: ', as usual' }]),
  ...(validUntil.value && !problems.value.validUntil ? [{ text: ', until' }, { text: invoiceDate(validUntil.value), ink: true }] : []),
])

function send() {
  tried.value = true
  if (!quote.value || problems.value.validUntil || problems.value.lines.some(Boolean) || depositWrong.value) return
  desk.sendQuote(quote.value, { lines: asOffered.value.map((line) => ({ ...line, offer: Number(line.offer).toFixed(2) })), validUntil: validUntil.value, reply: reply.value.trim(), deposit: deposit.value.trim() ? Number(deposit.value) : undefined })
  toast.success(`${quote.value.number} is with ${quote.value.buyer.name}`)
  load()
}
const declining = ref(false)
const reason = ref('')
function decline() {
  if (!quote.value) return
  desk.declineQuote(quote.value, 'store', reason.value)
  declining.value = false
  load()
}

/** Somebody said yes on the phone: the same order, in the form staff know, at the quote's prices. */
function placeForThem() {
  const one = quote.value
  const who = company.value
  if (!one || !who) return
  const kept = commerce.draftOrders.find(({ from }) => from?.kind === 'quote' && from.id === one.id)
  const id = kept?.id ?? commerce.createDraftOrder({
    customer: one.buyer.name, email: one.buyer.email, phone: '', salesChannel: channel.value?.name ?? '', companyId: who.id, from: { kind: 'quote', id: one.id },
    lineItems: one.lines.map((line, index) => ({ id: index + 1, name: [line.name, line.option].filter(Boolean).join(', '), sku: line.sku, price: Number(line.offer ?? line.price), qty: line.qty, custom: false, productId: line.productId, ...(line.variantId !== undefined && { variantId: line.variantId }), priceSet: true as const })),
    shippingAddress: { name: who.name, ...who.address }, billingAddress: null, shippingMethod: 'Free', discount: { type: 'None', value: 0 }, notes: '',
  }).id
  allowNextLeave()
  void router.push({ name: 'EditCompanyOrder', params: { accountId: accountId.value, draftId: String(id) } })
}
const { confirmLeave, allowNextLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(
  computed(() => editing.value && asText() !== snapshot.value), { title: 'Discard this offer?', message: 'It has not been sent.' })
</script>

<template>
  <div v-if="!quote" class="pa-10"><MpErrorState emphasis="prominent" illustration="not-found" title="Quote not found" description="The link may be incorrect, or the store was restored." action-label="Back to Quotes" action-icon="arrow-left" :heading-level="1" @action="router.push(listRoute)" /></div>
  <div v-else class="h-100 d-flex flex-column ga-5">
    <MpPageHeader :title="quote.number" :subtitle="`Asked ${placedOn(quote.askedAt)} by ${quote.buyer.name}, on ${channel?.name ?? 'a store that was deleted'}.`" :back-to="listRoute">
      <template #title-append><MpStatusChip type="quote" :status="QUOTE_STATUS[stands]" /></template>
    </MpPageHeader>

    <div class="qd">
      <div class="qd__form">
        <v-card v-if="quote.note || own.length" flat border rounded="lg" class="qd__card">
          <MpFormSection :heading-level="2" title="What they asked" />
          <p v-if="quote.note" class="qd__words">{{ quote.note }}</p>
          <dl v-if="own.length" class="mp-label-value mp-label-value--inline"><div v-for="value in own" :key="value.label"><dt>{{ value.label }}</dt><dd>{{ value.value }}</dd></div></dl>
        </v-card>

        <v-card flat border rounded="lg" class="qd__card qd__products">
          <div class="qd__top">
            <MpFormSection :heading-level="2" title="Products" />
            <form v-if="editing" class="qd__off" @submit.prevent="takeOff">
              <v-text-field v-model="percent" aria-label="Percent off every product" placeholder="5" suffix="%" inputmode="decimal" density="compact" hide-details />
              <v-btn type="submit" variant="outlined" size="small">Take off all</v-btn>
            </form>
          </div>
          <ul class="qd__lines" aria-label="Products in this quote">
            <li v-for="(line, index) in lines" :key="line.sku" class="qd__line">
              <div class="qd__what">
                <span class="qd__name">{{ [line.name, line.option].filter(Boolean).join(', ') }}</span>
                <span class="qd__fact">{{ line.sku }} · their price {{ each(line.price) }}<template v-if="stockNote(line)"> · <span :class="{ 'is-short': isShort(line) }">{{ stockNote(line) }}</span></template></span>
              </div>
              <template v-if="editing">
                <v-text-field v-model="line.qty" type="number" min="1" label="Quantity" :error="!!problems.lines[index]" hide-details class="qd__qty" />
                <v-text-field v-model="line.offer" label="Your price" inputmode="decimal" :prefix="affix.prefix" :suffix="affix.suffix" :error="!!problems.lines[index]" hide-details class="qd__price" />
              </template>
              <span v-else class="qd__fact qd__sum">{{ line.qty }} × {{ each(line.offer) }}</span>
              <strong class="qd__total">{{ problems.lines[index] ? '—' : each(line.offer, Number(line.qty)) }}</strong>
              <p v-if="problems.lines[index]" class="qd__problem">{{ problems.lines[index] }}</p>
            </li>
          </ul>
        </v-card>
      </div>

      <aside class="qd__side" aria-label="The offer">
        <v-card flat border rounded="lg" class="qd__card">
          <h2 class="qd__sentence"><template v-for="(part, index) in says" :key="index">{{ index && !part.text.startsWith(',') ? ' ' : '' }}<span :class="{ 'is-ink': 'ink' in part && part.ink }">{{ part.text }}</span></template></h2>
          <template v-if="editing">
            <v-text-field v-model="validUntil" type="date" label="Last day it stands *" :min="today" :error-messages="tried ? problems.validUntil : ''" />
            <v-text-field v-model="deposit" label="Deposit when they order" suffix="%" inputmode="numeric" :placeholder="ownRule.on ? `${ownRule.percent}, as for every order` : 'None'" :error-messages="depositWrong" />
            <v-textarea v-model="reply" label="What you write back" rows="3" auto-grow placeholder="This price holds if it goes out as one delivery." />
            <v-btn color="primary" variant="flat" block @click="send">{{ quote.status === 'Sent' ? 'Send the new price' : 'Send quote' }}</v-btn>
            <v-btn v-if="quote.status === 'Requested'" variant="text" block @click="declining = true">We cannot quote this</v-btn>
            <v-btn v-else variant="text" block @click="load">Keep the offer as it was</v-btn>
            <p class="qd__note">{{ quote.buyer.name }} gets it by email, and finds it under Quotes in the store.</p>
          </template>
          <template v-else>
            <p v-if="quote.reply" class="qd__words">{{ quote.reply }}</p>
            <p v-if="quote.deposit" class="qd__note">They pay {{ quote.deposit }}% when they order.</p>
            <p v-if="stands === 'Sent'" class="qd__note">Sent {{ placedOn(quote.sentAt!) }}{{ quote.sentBy ? ` by ${quote.sentBy}` : '' }}. It waits for {{ quote.buyer.name }}.</p>
            <p v-else-if="stands === 'Expired'" class="qd__note">Nobody ordered it in time. Send it again with a new last day.</p>
            <p v-else-if="stands === 'Declined'" class="qd__note">{{ quote.closedBy === 'buyer' ? `${quote.buyer.name} declined it` : 'You declined it' }} on {{ placedOn(quote.closedAt!) }}{{ quote.reason ? `: ${quote.reason}` : '.' }}</p>
            <p v-else-if="order" class="qd__note">Ordered {{ placedOn(quote.closedAt!) }}.</p>
            <v-btn v-if="order" variant="outlined" block :to="{ name: 'OrderDetail', params: { accountId, orderId: String(order.id) } }">Open order {{ order.orderNumber }}</v-btn>
            <v-btn v-if="stands === 'Sent'" color="primary" variant="flat" block @click="placeForThem">Place the order for them</v-btn>
            <v-btn v-if="stands === 'Sent' || stands === 'Expired'" variant="outlined" block @click="editing = true">{{ stands === 'Sent' ? 'Change the offer' : 'Send again' }}</v-btn>
          </template>
        </v-card>
        <v-card v-if="company && credit" flat border rounded="lg" class="qd__card">
          <dl class="mp-label-value mp-label-value--inline">
            <div><dt>Company</dt><dd><RouterLink class="mp-link" :to="{ name: 'CompanyDetail', params: { accountId, id: company.id } }">{{ company.name }}</RouterLink></dd></div>
            <div v-if="salesperson"><dt>Salesperson</dt><dd>{{ salesperson.name }}</dd></div>
            <div><dt>Prices</dt><dd>{{ company.customerGroup }}</dd></div>
            <div><dt>Pays</dt><dd>{{ credit.paymentTerms === 'none' ? 'At checkout' : termsLabels[credit.paymentTerms] }}</dd></div>
            <div v-if="credit.paymentTerms !== 'none'"><dt>Credit left</dt><dd>{{ format(credit.available) }}</dd></div>
          </dl>
        </v-card>
      </aside>
    </div>

    <MpDialog v-model="declining" size="sm" title="Tell them you cannot quote this" :subtitle="`${quote.buyer.name} sees your words.`">
      <v-textarea v-model="reason" label="Why" rows="3" placeholder="We are out of rotors until February." />
      <template #footer><v-btn variant="text" @click="declining = false">Cancel</v-btn><v-btn color="primary" variant="flat" @click="decline">Send</v-btn></template>
    </MpDialog>
    <MpConfirmDialog v-model="confirmLeave" danger :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" @confirm="discardAndLeave" />
  </div>
</template>

<style scoped lang="scss">
.qd {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  align-items: start;
  gap: var(--mp-space-16);
}

.qd__form,
.qd__side {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.qd__card {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  padding: var(--mp-component-card-padding);
}

.qd__side {
  position: sticky;
  top: calc(var(--mp-layout-appbarHeight) + var(--mp-space-16));
}

.qd__products {
  container-type: inline-size;
}

.qd__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
}

.qd__off {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);

  .v-text-field {
    width: 96px;
  }
}

.qd__lines {
  margin: 0;
  padding: 0;
  list-style: none;
}

.qd__line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8) var(--mp-space-12);
  padding: var(--mp-space-12) 0;

  & + & {
    border-top: 1px solid var(--border-subtle);
  }
}

.qd__what {
  display: flex;
  flex: 1 1 220px;
  flex-direction: column;
  min-width: 0;
}

.qd__name {
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  font-weight: 500;
}

.qd__fact,
.qd__note {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.is-short {
  color: var(--warn-ink);
  font-weight: 600;
}

.qd__qty {
  flex: 0 0 96px;
}

.qd__price {
  flex: 0 0 128px;
}

.qd__sum,
.qd__total {
  font-variant-numeric: tabular-nums;
}

.qd__total {
  flex: 0 0 96px;
  margin-inline-start: auto;
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  text-align: end;
}

.qd__problem {
  flex-basis: 100%;
  margin: 0;
  color: rgb(var(--v-theme-error));
  font-size: var(--mp-fontSize-13);
}

.qd__words {
  margin: 0;
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  white-space: pre-line;
}

.qd__sentence {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-20);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.01em;
  text-wrap: pretty;
  font-variant-numeric: tabular-nums;

  .is-ink {
    color: var(--text-primary);
  }
}

@media (max-width: ($mp-layout-breakpointSplit - 0.02px)) {
  .qd {
    grid-template-columns: minmax(0, 1fr);
  }

  .qd__side {
    position: static;
  }
}
</style>
