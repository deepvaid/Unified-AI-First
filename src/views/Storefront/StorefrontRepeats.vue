<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { invoiceDate, shiftDay, termsLabels } from '@/b2b/invoices'
import { RHYTHMS, comingDays, placed, repeatProblems, resume, rhythmTitle, skipNext } from '@/b2b/repeatOrders'
import type { RepeatOrder, Rhythm } from '@/b2b/repeatOrders'
import type { KeptLine } from '@/b2b/savedLists'
import { localDateKey } from '@/maropay/model'
import { add } from '@/maropay/money'
import { storefrontOffer } from '@/maropay/storefront'
import { taxAdded } from '@/b2b/tax'
import { useCommerceStore } from '@/stores/useCommerce'
import { useMaropayStore } from '@/stores/useMaropay'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDialog from '@/components/MpDialog.vue'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontBusinessNav from './StorefrontBusinessNav.vue'
import { useBuyerLines } from './buyerLines'

// /account/repeat-orders: the same order on a schedule, for a business with terms: each one goes on its account, at the
// prices of that day. It starts from a list or an order (`?list=`, `?order=`). The rules are src/b2b/repeatOrders.ts.

const route = useRoute()
const router = useRouter()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const commerce = useCommerceStore()
const maropay = useMaropayStore()
const { storefront, channelId, resolve, totalOf, nameOf } = useBuyerLines()
const format = storefront.formatExact
const buyer = storefront.trade.buyer
const today = localDateKey(Date.now())
const credit = computed(() => (buyer.value ? trade.creditFor(buyer.value.company) : null))
const onTerms = computed(() => !!credit.value && credit.value.paymentTerms !== 'none')

const repeats = computed(() => (buyer.value ? desk.repeatsOn(channelId.value, buyer.value.companyId).filter(({ status }) => status !== 'Ended') : []))
const linesOf = (one: Pick<RepeatOrder, 'lines'>) => one.lines.map(resolve)
const sumOf = (one: Pick<RepeatOrder, 'lines'>) => totalOf(linesOf(one))
const problemsOf = (one: RepeatOrder) => linesOf(one).filter(({ problem }) => problem)
const short = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
const change = (one: RepeatOrder, next: RepeatOrder, says: string) => { desk.saveRepeat(channelId.value, next); storefront.announce(says); void one }
const ending = ref<RepeatOrder>()

/* ── A new one, or changing one ── */

const open = ref(false)
const editing = ref<RepeatOrder>()
const form = ref({ name: '', rhythm: '4-weeks' as Rhythm, next: '', poNumber: '', ask: false, lines: [] as KeptLine[] })
const tried = ref(false)
function start(lines: KeptLine[], name: string, one?: RepeatOrder) {
  editing.value = one
  tried.value = false
  form.value = one ? { name: one.name, rhythm: one.rhythm, next: one.next, poNumber: one.poNumber, ask: one.ask, lines: one.lines.map((line) => ({ ...line })) } : { name, rhythm: '4-weeks', next: shiftDay(today, 7), poNumber: '', ask: false, lines }
  open.value = true
}
watch(() => [route.query.list, route.query.order, buyer.value?.id] as const, async ([list, order]) => {
  if (!buyer.value || (!list && !order)) return
  const from = desk.listsOf(buyer.value).find(({ id }) => id === list)
  const past = commerce.orders.find((one) => one.channelId === channelId.value && one.orderNumber === `#${String(order)}` && one.companyId === buyer.value!.companyId)
  await router.replace({ query: {} })
  await nextTick()
  if (!onTerms.value) return
  if (from) start(from.lines.map((line) => ({ ...line })), from.name)
  else if (past) start(past.lineItems.flatMap((line) => (line.productId === undefined ? [] : [{ productId: line.productId, qty: line.qty, ...(line.variantId !== undefined && { variantId: line.variantId }) }])), `Order ${past.orderNumber}`)
}, { immediate: true })
const problems = computed(() => (tried.value ? repeatProblems(form.value, today) : {}))
const preview = computed(() => (form.value.next ? comingDays({ status: 'Active', next: form.value.next, rhythm: form.value.rhythm, day: Number(form.value.next.slice(8)) }, 3).map(short).join(', ') : ''))
function save() {
  tried.value = true
  if (!buyer.value || Object.keys(repeatProblems(form.value, today)).length) return
  const { name, rhythm, next, poNumber, ask, lines } = form.value
  const day = editing.value?.next === next ? editing.value.day : Number(next.slice(8))
  const fields = { name: name.trim(), rhythm, next, day, poNumber: poNumber.trim(), ask, lines: lines.filter(({ qty }) => qty > 0) }
  desk.saveRepeat(channelId.value, editing.value ? { ...editing.value, ...fields } : { companyId: buyer.value.companyId, by: buyer.value.email, byName: buyer.value.name, status: 'Active', orders: [], ...fields })
  storefront.announce(editing.value ? 'Saved.' : `${fields.name} starts ${short(next)}.`)
  open.value = false
}

/* ── Placing one now ── */

const busy = ref('')
const failed = ref<Record<string, string>>({})
async function placeNow(one: RepeatOrder) {
  if (!buyer.value || !credit.value) return
  busy.value = one.id
  const lines = linesOf(one).filter(({ problem }) => !problem)
  const goods = totalOf(lines)
  const tax = storefront.trade.taxOn(goods)
  const amount = add(goods, taxAdded(tax, goods.currency))
  const method = storefrontOffer(maropay.state, channelId.value, amount, { tradeBankTransfer: storefront.trade.bankTransfer.value, tradeCredit: credit.value }).methods.find(({ id }) => id === 'on_account')
  const { name: company, address } = buyer.value.company
  const to = { name: company, line1: address.line1, city: address.city, region: address.region, postalCode: address.postalCode, country: address.country }
  const result = !lines.length || !method || method.disabled ? null : await maropay.placeOnAccount({
    channelId: channelId.value, methodId: method.id, flow: 'manual', amount, trade: true, companyId: buyer.value.companyId, ...(tax && { tax }), tradeBankTransfer: storefront.trade.bankTransfer.value,
    customer: { name: buyer.value.name, email: buyer.value.email, address: to, billingAddress: to }, shippingMethod: 'Standard delivery', ...(one.poNumber && { poNumber: one.poNumber }),
    lineItems: lines.map(({ line, row, unit }) => ({ product: row!.name, sku: row!.sku, qty: line.qty, price: (unit.amount / 100).toFixed(2), productId: line.productId, ...(line.variantId !== undefined && { variantId: line.variantId, variantTitle: row!.variantTitle }) })),
  })
  busy.value = ''
  const order = result?.ok ? result.value.createdOrder : null
  if (!order) {
    failed.value = { ...failed.value, [one.id]: !lines.length ? 'Nothing on it can be bought now.' : 'It comes to more than the credit your company has left. Pay an invoice, or ask us for more.' }
    return
  }
  failed.value = { ...failed.value, [one.id]: '' }
  desk.saveRepeat(channelId.value, placed(one, order.id, today))
  storefront.announce(`Order ${order.orderNumber} is placed. The next one is ${short(skipNext(one).next)}.`)
}
const lastOf = (one: RepeatOrder) => (one.orders[0] ? commerce.getOrderById(one.orders[0].id) : undefined)
</script>

<template>
  <div class="sfb">
    <StorefrontBusinessNav />
    <div class="sfb__head"><div><h1 class="sf-page-title">Repeat orders</h1><p v-if="buyer" class="sfb__sub sf-muted">The same order on a schedule, at the prices of that day.</p></div></div>
    <div v-if="!buyer" class="sfb__empty"><p>Repeat orders are for business accounts. Sign in with the email your company buys with.</p><StorefrontAnchor href="/account" class="sf-button">Sign in</StorefrontAnchor></div>
    <div v-else-if="!onTerms" class="sfb__empty"><p><strong>{{ buyer.company.name }} pays at checkout</strong></p><p>A repeat order goes on your account, so your company needs payment terms. Ask us for them, and order from a list until then.</p><StorefrontAnchor href="/account/lists" class="sf-button">See your lists</StorefrontAnchor></div>
    <template v-else>
      <ul v-if="repeats.length" class="sfb__list">
        <li v-for="one in repeats" :key="one.id" class="sfb__card sfr">
          <div class="sfb__what">
            <h2 class="sfb__name">{{ one.name }}</h2>
            <span class="sfb__fact">{{ rhythmTitle(one.rhythm) }} · {{ one.lines.length }} {{ one.lines.length === 1 ? 'product' : 'products' }} · {{ format(sumOf(one)) }} today{{ one.poNumber ? ` · PO ${one.poNumber}` : '' }}</span>
            <span class="sfb__fact">{{ one.ask ? 'We email you first, and order when you say yes' : `Goes on your account, ${termsLabels[credit!.paymentTerms]}` }}</span>
            <span v-if="lastOf(one)" class="sfb__fact">Last one: <StorefrontAnchor :href="`/account/orders/${lastOf(one)!.orderNumber.replace('#', '')}`" class="sfb__link">{{ lastOf(one)!.orderNumber }}</StorefrontAnchor>, {{ invoiceDate(one.orders[0]!.date) }}</span>
          </div>
          <div class="sfr__next">
            <template v-if="one.status === 'Active'"><span class="sfb__fact">Next</span><strong>{{ short(one.next) }}</strong><span class="sfb__fact">then {{ comingDays(one, 3).slice(1).map(short).join(', ') }}</span></template>
            <strong v-else>Paused</strong>
          </div>
          <div v-if="problemsOf(one).length" class="sfb__note sfr__wide"><p v-for="item in problemsOf(one)" :key="String(item.line.productId)">{{ item.row ? nameOf(item.row) : 'A product' }}: {{ item.problem }} It is left out until that changes.</p></div>
          <p v-if="failed[one.id]" class="sf-field__error sfr__wide" role="alert">{{ failed[one.id] }}</p>
          <div class="sfb__actions sfr__wide">
            <template v-if="one.status === 'Active'">
              <button type="button" class="sf-button sf-button--secondary" :disabled="busy === one.id" @click="placeNow(one)">Order it now</button>
              <button type="button" class="sfb__link" @click="change(one, skipNext(one), `Skipped. The next one is ${short(skipNext(one).next)}.`)">Skip the next one</button>
              <button type="button" class="sfb__link" @click="change(one, { ...one, status: 'Paused' }, `${one.name} is paused.`)">Pause</button>
            </template>
            <button v-else type="button" class="sf-button sf-button--secondary" @click="change(one, resume(one, today), `${one.name} goes on, ${short(resume(one, today).next)}.`)">Go on</button>
            <button type="button" class="sfb__link" @click="start(one.lines, one.name, one)">Change</button>
            <button type="button" class="sfb__link" @click="ending = one">End it</button>
          </div>
        </li>
      </ul>
      <div v-else class="sfb__empty"><p><strong>Nothing on a schedule yet</strong></p><p>Open one of your lists or a past order, and choose “Repeat it”.</p><StorefrontAnchor href="/account/lists" class="sf-button">See your lists</StorefrontAnchor></div>
    </template>

    <MpDialog v-model="open" :title="editing ? `Change ${editing.name}` : 'Repeat this order'" :subtitle="`${form.lines.length} ${form.lines.length === 1 ? 'product' : 'products'}, ${format(sumOf(form))} at today’s prices.`">
      <form id="sf-repeat" class="sfb__form" novalidate @submit.prevent="save">
        <div class="sf-field"><label for="sfr-name">Name</label><input id="sfr-name" v-model="form.name" class="sf-input" type="text" maxlength="60" :aria-invalid="!!problems.name"><span v-if="problems.name" class="sf-field__error">{{ problems.name }}</span></div>
        <div class="sf-field"><label for="sfr-often">How often</label><select id="sfr-often" v-model="form.rhythm" class="sf-input"><option v-for="one in RHYTHMS" :key="one.value" :value="one.value">{{ one.title }}</option></select></div>
        <div class="sf-field"><label for="sfr-next">{{ editing ? 'Next one' : 'First one' }}</label><input id="sfr-next" v-model="form.next" class="sf-input" type="date" :min="today" :aria-invalid="!!problems.next"><span v-if="problems.next" class="sf-field__error">{{ problems.next }}</span></div>
        <div class="sf-field"><label for="sfr-po">PO number (optional)</label><input id="sfr-po" v-model="form.poNumber" class="sf-input" type="text" maxlength="50"></div>
        <p class="sfr__wide sf-muted" role="status">{{ preview ? `The first three: ${preview}.` : '' }}</p>
        <fieldset class="sfr__wide sfr__how">
          <legend>When the day comes</legend>
          <label><input v-model="form.ask" type="radio" :value="false"> Order it, and email me</label>
          <label><input v-model="form.ask" type="radio" :value="true"> Ask me first</label>
        </fieldset>
        <ul class="sfr__wide sfr__lines">
          <li v-for="(line, index) in form.lines" :key="`${line.productId}/${line.variantId}`"><label :for="`sfr-${index}`">{{ resolve(line).row ? nameOf(resolve(line).row!) : 'No longer sold' }}</label><input :id="`sfr-${index}`" v-model.number="line.qty" class="sf-input" type="number" min="0" inputmode="numeric"></li>
        </ul>
      </form>
      <template #footer><button type="button" class="sf-button sf-button--secondary" @click="open = false">Cancel</button><button type="submit" form="sf-repeat" class="sf-button">{{ editing ? 'Save' : 'Start repeating' }}</button></template>
    </MpDialog>
    <MpConfirmDialog :model-value="!!ending" danger :title="`End ${ending?.name ?? ''}?`" message="No more orders are placed. Those you have stay." confirm-label="End it" cancel-label="Keep it" @update:model-value="(now: boolean) => { if (!now) ending = undefined }" @confirm="ending && change(ending, { ...ending, status: 'Ended' }, `${ending.name} has ended.`)" />
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped src="./storefront-business.css"></style>
<style scoped>
.sfr {
  align-items: flex-start;
}

.sfr h2 {
  margin: 0;
}

.sfr__next {
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: end;
}

.sfr__wide {
  flex-basis: 100%;
  grid-column: 1 / -1;
  margin: 0;
}

.sfr__how {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  padding: 0;
  border: 0;
}

.sfr__how legend {
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 600;
}

.sfr__lines {
  padding: 0;
  list-style: none;
}

.sfr__lines li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 8px 0;
  border-top: 1px solid var(--sf-divider, #e3e3e0);
}

.sfr__lines input {
  width: 84px;
}

@media (max-width: 600px) {
  .sfr__next {
    text-align: start;
  }
}
</style>
