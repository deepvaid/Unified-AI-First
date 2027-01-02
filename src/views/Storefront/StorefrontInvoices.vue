<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { invoiceDate, invoiceStatus, isUnpaid, nextPaymentNumber, owedOn, paymentProblem } from '@/b2b/invoices'
import type { Invoice } from '@/b2b/invoices'
import { STATEMENT_COLUMNS, statementMonths, statementOf, statementRows, whoOwes } from '@/b2b/statements'
import { manages } from '@/b2b/accounts'
import { localDateKey } from '@/maropay/model'
import { parseDecimal, sum, toDecimal, zero } from '@/maropay/money'
import { cardErrors, flowForMethod } from '@/maropay/storefront'
import { useMaropayStore } from '@/stores/useMaropay'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { downloadCsv } from '@/utils/exportCsv'
import MpDialog from '@/components/MpDialog.vue'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontAskAdmin from './StorefrontAskAdmin.vue'
import StorefrontBusinessNav from './StorefrontBusinessNav.vue'
import StorefrontCardFields from './StorefrontCardFields.vue'
import { useBuyerLines } from './buyerLines'

// /account/invoices: what a business buyer's company owes, to pay by card: one, several at once, or a part; and its
// statement by month. A reminder's link opens the page with its invoice ticked (`?pay=INV-1002`). Rules: src/b2b/invoices.ts.

const route = useRoute()
const router = useRouter()
const trade = useTradeAccountsStore()
const maropay = useMaropayStore()
const { storefront, currency, channelId } = useBuyerLines()
const format = storefront.formatExact
const buyer = storefront.trade.buyer
const today = localDateKey(Date.now())

/** A company admin pays for every location. */
const invoices = computed(() => (buyer.value ? trade.companiesOn(channelId.value).filter((company) => company.id === buyer.value!.companyId || manages(buyer.value!, company)).flatMap((company) => trade.invoicesFor(company)) : [])
  .sort((a, b) => Number(isUnpaid(b)) - Number(isUnpaid(a)) || (isUnpaid(a) ? a.due.localeCompare(b.due) : b.issued.localeCompare(a.issued))))
const unpaid = computed(() => invoices.value.filter(isUnpaid))
const owes = computed(() => whoOwes(invoices.value, today, currency.value))
const total = computed(() => sum(owes.value.map((one) => one.total), currency.value))
const late = computed(() => sum(owes.value.map((one) => one.late), currency.value))
const severalPlaces = computed(() => new Set(invoices.value.map(({ companyId }) => companyId)).size > 1)
const about = (invoice: Invoice) => [invoice.orderNumber ?? `#${invoice.orderId}`, ...(severalPlaces.value ? [trade.companyById(invoice.companyId)?.name ?? ''] : []), invoice.receipt ? `paid ${invoiceDate(invoice.receipt.date)}` : invoice.voidedOn ? 'nothing to pay' : `due ${invoiceDate(invoice.due)}`].filter(Boolean).join(' · ')
const standing = (invoice: Invoice) => ({ Open: 'To pay', Overdue: 'Late', 'Partly paid': 'Partly paid', Paid: 'Paid', Voided: 'Cancelled', Refunded: 'Refunded' })[invoiceStatus(invoice, today)]

/* ── What is paid now ── */

/** By invoice number: how much of it, as typed. */
const paying = ref<Record<string, string>>({})
const tick = (invoice: Invoice, on: boolean) => {
  const { [invoice.number]: _was, ...others } = paying.value
  paying.value = on ? { ...others, [invoice.number]: toDecimal(owedOn(invoice)) } : others
}
watch(() => [route.query.pay, unpaid.value.length] as const, async ([wanted]) => {
  const one = unpaid.value.find(({ number }) => number === wanted)
  if (!wanted || !one) return
  tick(one, true)
  const { pay: _pay, ...query } = route.query
  await router.replace({ query })
}, { immediate: true })
const chosen = computed(() => unpaid.value.filter(({ number }) => number in paying.value))
const partOf = (invoice: Invoice) => parseDecimal(paying.value[invoice.number] ?? '', currency.value)
const why = (invoice: Invoice) => (invoice.number in paying.value ? paymentProblem(invoice, partOf(invoice)) : '')
const sumNow = computed(() => sum(chosen.value.filter((invoice) => !why(invoice)).map((invoice) => partOf(invoice) ?? zero(currency.value)), currency.value))
const ready = computed(() => chosen.value.length > 0 && !chosen.value.some(why))

const open = ref(false)
const card = ref({ number: '', expiry: '', cvc: '' })
const tried = ref(false)
const busy = ref(false)
const failed = ref('')
const done = ref<{ number: string; amount: string; count: number } | null>(null)
const errors = computed(() => (tried.value ? cardErrors(card.value, Date.now()) : {}))
function start() {
  card.value = { number: '', expiry: '', cvc: '' }
  tried.value = false
  failed.value = ''
  open.value = true
}
async function pay() {
  tried.value = true
  failed.value = ''
  if (Object.keys(cardErrors(card.value, Date.now())).length || !ready.value || !buyer.value) return
  if (flowForMethod({ category: 'cards', redirects: false, delayed: false }, card.value.number) === 'declined') { failed.value = 'The bank declined this card. Nothing was paid. Try another one.'; return }
  busy.value = true
  const number = nextPaymentNumber(trade.invoices.filter((invoice) => invoice.channelId === channelId.value))
  const amount = format(sumNow.value)
  const count = chosen.value.length
  for (const invoice of chosen.value) {
    const part = partOf(invoice)!
    if (!await maropay.recordInvoicePayment(invoice, { date: today, method: 'Card' }, { amount: part, number, by: buyer.value.name, reference: `Card ending ${card.value.number.replace(/\D/g, '').slice(-4)}` })) failed.value = `${invoice.number} could not be paid. Its amount was not taken.`
  }
  busy.value = false
  if (failed.value) return
  paying.value = {}
  open.value = false
  done.value = { number, amount, count }
  storefront.announce(`${amount} is paid. Thank you.`)
}

/* ── The statement ── */

const months = computed(() => statementMonths(invoices.value, today))
const chosenMonth = ref('')
const month = computed(() => months.value.find(({ value }) => value === chosenMonth.value) ?? months.value[0]!)
const statement = computed(() => statementOf(invoices.value, month.value.from, month.value.to, currency.value))
const download = () => downloadCsv(`statement-${month.value.value}`, statementRows(statement.value, toDecimal), STATEMENT_COLUMNS)
</script>

<template>
  <div class="sfb">
    <StorefrontBusinessNav />
    <div class="sfb__head"><h1 class="sf-page-title">Invoices</h1></div>
    <div v-if="!buyer" class="sfb__empty"><p>Invoices are for business accounts. Sign in with the email your company buys with.</p><StorefrontAnchor href="/account" class="sf-button">Sign in</StorefrontAnchor></div>
    <StorefrontAskAdmin v-else-if="!storefront.trade.can('invoices')" what="see invoices" />
    <div v-else-if="!invoices.length" class="sfb__empty"><p><strong>No invoices yet</strong></p><p>When {{ buyer.company.name }} orders on account, its invoice shows here.</p><StorefrontAnchor href="/quick-order" class="sf-button">Open Quick order</StorefrontAnchor></div>
    <template v-else>
      <p class="sfi__says">{{ unpaid.length ? format(total) : 'Nothing' }} <span>to pay{{ unpaid.length ? ` on ${unpaid.length} ${unpaid.length === 1 ? 'invoice' : 'invoices'}` : '' }}</span><template v-if="late.amount"><span>, </span><em>{{ format(late) }} late</em></template></p>
      <div v-if="done" class="sfb__note" role="status"><p><strong>Paid {{ done.amount }}</strong> for {{ done.count }} {{ done.count === 1 ? 'invoice' : 'invoices' }}. Your payment number is {{ done.number }}, and a receipt is on its way to {{ buyer.email }}.</p></div>

      <ul class="sfb__list">
        <li v-for="invoice in invoices" :key="invoice.number" class="sfb__card sfi" :class="{ 'is-on': invoice.number in paying }">
          <input v-if="isUnpaid(invoice)" :id="`sfi-${invoice.number}`" type="checkbox" :checked="invoice.number in paying" @change="tick(invoice, ($event.target as HTMLInputElement).checked)">
          <div class="sfb__what">
            <label v-if="isUnpaid(invoice)" :for="`sfi-${invoice.number}`" class="sfb__name">{{ invoice.number }}</label>
            <StorefrontAnchor v-else :href="`/account/orders/${(invoice.orderNumber ?? String(invoice.orderId)).replace('#', '')}`" class="sfb__name">{{ invoice.number }}</StorefrontAnchor>
            <span class="sfb__fact">{{ about(invoice) }}</span>
            <span v-if="isUnpaid(invoice) && invoice.payments?.length" class="sfb__fact">{{ format(owedOn(invoice)) }} left of {{ format(invoice.amount) }}</span>
            <span v-if="why(invoice)" :id="`sfi-why-${invoice.number}`" class="sf-field__error">{{ why(invoice) }}</span>
          </div>
          <label v-if="invoice.number in paying" class="sfi__part"><span class="sfb__fact">Pay now</span><input v-model="paying[invoice.number]" class="sf-input" type="text" inputmode="decimal" :aria-label="`How much of ${invoice.number} to pay now`" :aria-invalid="!!why(invoice)" :aria-describedby="why(invoice) ? `sfi-why-${invoice.number}` : undefined"></label>
          <strong v-else class="sfi__sum">{{ format(isUnpaid(invoice) ? owedOn(invoice) : invoice.amount) }}</strong>
          <span class="sfb__mark" :class="{ 'is-due': standing(invoice) === 'Late' }">{{ standing(invoice) }}</span>
        </li>
      </ul>
      <div v-if="unpaid.length" class="sfi__pay">
        <p>{{ chosen.length ? `${chosen.length} ${chosen.length === 1 ? 'invoice' : 'invoices'} ticked` : 'Tick what you want to pay. You can pay a part of an invoice.' }}</p>
        <div class="sfb__actions">
          <button v-if="chosen.length < unpaid.length" type="button" class="sfb__link" @click="unpaid.forEach((invoice) => { if (!(invoice.number in paying)) tick(invoice, true) })">Tick all</button>
          <button type="button" class="sf-button" :disabled="!ready" @click="start">{{ chosen.length ? `Pay ${format(sumNow)}` : 'Pay' }}</button>
        </div>
      </div>

      <section class="sfi__statement" aria-labelledby="sfi-statement">
        <div class="sfb__head"><h2 id="sfi-statement">Statement</h2>
          <div class="sfb__actions"><select v-model="chosenMonth" class="sf-input" aria-label="Month"><option value="">{{ months[0]!.title }}</option><option v-for="one in months.slice(1)" :key="one.value" :value="one.value">{{ one.title }}</option></select><button type="button" class="sf-button sf-button--secondary" @click="download">Download</button></div></div>
        <div class="sfb__scroll" role="region" :aria-label="`Statement for ${month.title}`" tabindex="0">
          <table class="sfb__table">
            <thead><tr><th scope="col">Date</th><th scope="col">What</th><th scope="col" class="is-num">Charged</th><th scope="col" class="is-num">Paid</th><th scope="col" class="is-num">Balance</th></tr></thead>
            <tbody>
              <tr><td>{{ invoiceDate(statement.from) }}</td><td>Balance before</td><td /><td /><td class="is-num">{{ format(statement.opening) }}</td></tr>
              <tr v-for="(line, index) in statement.lines" :key="index"><td>{{ invoiceDate(line.date) }}</td><td>{{ line.what }} {{ line.ref }}<span class="sfb__fact d-block">{{ line.detail }}</span></td><td class="is-num">{{ line.charge ? format(line.charge) : '' }}</td><td class="is-num">{{ line.paid ? format(line.paid) : '' }}</td><td class="is-num">{{ format(line.balance) }}</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <MpDialog v-model="open" size="sm" :title="`Pay ${format(sumNow)}`" :subtitle="chosen.map(({ number }) => number).join(', ')" :persistent="busy">
        <form id="sfi-pay" novalidate @submit.prevent="pay"><StorefrontCardFields v-model:card="card" id-prefix="sfi" :errors="errors" test-cards /></form>
        <p v-if="failed" class="sf-field__error" role="alert">{{ failed }}</p>
        <template #footer><button type="button" class="sf-button sf-button--secondary" :disabled="busy" @click="open = false">Cancel</button><button type="submit" form="sfi-pay" class="sf-button" :disabled="busy">Pay {{ format(sumNow) }}</button></template>
      </MpDialog>
    </template>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped src="./storefront-business.css"></style>
<style scoped>
.sfi__says {
  margin: 0 0 20px;
  font-size: 26px;
  font-weight: 700;
  line-height: 1.3;
}

.sfi__says span {
  color: var(--sf-muted, #5f5f5f);
}

.sfi__says em {
  color: #a3262a;
  font-style: normal;
}

.sfi {
  flex-wrap: nowrap;
}

.sfi.is-on {
  border-color: currentcolor;
}

.sfi > input[type='checkbox'] {
  flex: none;
  width: 20px;
  height: 20px;
  accent-color: var(--sf-text, #1a1a1a);
}

.sfi__sum {
  font-variant-numeric: tabular-nums;
}

.sfi__part {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sfi__part input {
  width: 120px;
}

.sfi__pay {
  position: sticky;
  bottom: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  margin-top: 16px;
  padding: 16px 0;
  border-top: 1px solid var(--sf-divider, #e3e3e0);
  background: var(--sf-bg, #fff);
  color: var(--sf-text, #1a1a1a);
}

.sfi__pay p {
  margin: 0;
}

.sfi__statement {
  margin-top: 40px;
}

.sfi__statement select {
  width: auto;
}

@media (max-width: 600px) {
  .sfi {
    flex-wrap: wrap;
  }

  .sfi .sfb__what {
    flex-basis: 200px;
  }
}
</style>
