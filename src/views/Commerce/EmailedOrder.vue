<script setup lang="ts">
// One emailed order: the email on one side, what Da Vinci read on the other, with the words each line came from marked.
// What is not sure is a question with its answers ready; nothing is an order until somebody here makes it one. It then
// opens as a draft in the form staff know (CompanyOrder.vue), at the company's prices. The reading is src/b2b/emailOrder.ts.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { markedEmail, readEmailedOrder } from '@/b2b/emailOrder'
import { quickOrderRows } from '@/b2b/ordering'
import { orderersOf } from '@/b2b/staffOrder'
import { useCompanyCatalog } from '@/composables/useCompanyCatalog'
import { useToast } from '@/composables/useToast'
import { fromDecimal } from '@/maropay/money'
import { catalogFor } from '@/storefront/catalog'
import { useCommerceStore } from '@/stores/useCommerce'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import { inboxStatus } from './deskStatus'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const commerce = useCommerceStore()
const accountId = computed(() => String(route.params.accountId))
const channelId = computed(() => String(route.params.channelId))
const listRoute = computed(() => ({ name: 'EmailedOrders', params: { accountId: accountId.value } }))
const one = computed(() => desk.inboxOf(channelId.value).find(({ email }) => email.id === route.params.id))
const email = computed(() => one.value?.email)
const status = computed(() => (one.value ? inboxStatus(one.value, commerce.draftOrders) : 'To check'))
const open = computed(() => status.value === 'To check')
const sentAt = computed(() => (email.value ? new Date(email.value.at).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''))

const companies = computed(() => trade.companies.filter((company) => company.channelId === channelId.value))
const read = computed(() => (email.value
  ? readEmailedOrder(email.value, quickOrderRows(catalogFor(commerce.products, channelId.value, true)), trade.buyers.filter(({ company }) => company.channelId === channelId.value), companies.value) : undefined))
const pieces = computed(() => markedEmail(email.value?.body ?? '', read.value?.lines ?? []))

/* ── What staff make of it ── */

interface Line { from: string; qty: number | string; key: string | null; options: string[] }
const companyId = ref<string | null>(null)
const poNumber = ref('')
const lines = ref<Line[]>([])
watch(() => email.value?.id, () => {
  companyId.value = read.value?.company?.id ?? null
  poNumber.value = read.value?.poNumber ?? ''
  lines.value = (read.value?.lines ?? []).map(({ from, qty, row, options }) => ({ from, qty: qty ?? '', key: row?.key ?? null, options: options.map(({ key }) => key) }))
}, { immediate: true })
const company = computed(() => companies.value.find(({ id }) => id === companyId.value))
const buyer = computed(() => {
  if (!company.value) return undefined
  const who = orderersOf(company.value, trade.members(company.value), trade.adminFor(company.value))
  return who.find((person) => person.email.toLowerCase() === email.value?.from.email.toLowerCase()) ?? who[0]
})
const { channel, currency, format, sellable, unitPrice } = useCompanyCatalog(accountId, company, () => buyer.value?.email)
/** Before the company is known the store's own products stand in, so a line can be settled first. */
const products = computed(() => (company.value ? sellable.value : quickOrderRows(catalogFor(commerce.products, channelId.value, true)).map((row) => ({ ...row, title: [row.name, row.variantTitle].filter(Boolean).join(', ') }))))
const rowOf = (key: string | null) => products.value.find((row) => row.key === key)
const whole = (qty: number | string) => Number.isInteger(Number(qty)) && Number(qty) > 0
const asks = (line: Line): string => (!line.key ? 'Which product is it?' : !rowOf(line.key) ? `${company.value?.name ?? 'This company'} does not see this product.` : !whole(line.qty) ? 'How many?' : '')
const left = computed(() => (company.value ? 0 : 1) + lines.value.filter((line) => asks(line)).length)
const ready = computed(() => lines.value.filter((line) => !asks(line)))
const total = computed(() => (company.value ? format(fromDecimal(ready.value.reduce((sum, { key, qty }) => sum + Number(unitPrice(rowOf(key) as (typeof sellable.value)[number], Number(qty))) * Number(qty), 0), currency.value)) : ''))
const units = computed(() => ready.value.reduce((sum, { qty }) => sum + Number(qty), 0))
const findsProduct = (_value: string, typed: string, item?: { raw: { title: string; sku: string } }) => typed.toLowerCase().split(/\s+/).every((word) => `${item?.raw.title} ${item?.raw.sku}`.toLowerCase().includes(word))
const says = computed(() => [
  ...(company.value ? [{ text: company.value.name, ink: true }] : [{ text: 'Somebody', ink: true }]), { text: 'orders' },
  { text: `${units.value} ${units.value === 1 ? 'item' : 'items'}`, ink: true }, ...(total.value ? [{ text: 'for' }, { text: total.value, ink: true }] : []),
])
const addLine = () => { lines.value = [...lines.value, { from: '', qty: 1, key: null, options: [] }] }

function makeDraft() {
  const who = company.value
  if (!who || left.value || !ready.value.length || !email.value) return
  const draft = commerce.createDraftOrder({
    customer: buyer.value?.name ?? email.value.from.name, email: buyer.value?.email ?? email.value.from.email, phone: '', salesChannel: channel.value?.name ?? '', companyId: who.id, poNumber: poNumber.value.trim(), from: { kind: 'email', id: email.value.id },
    lineItems: ready.value.map(({ key, qty }, index) => {
      const row = rowOf(key) as (typeof sellable.value)[number]
      return { id: index + 1, name: row.title, sku: row.sku, price: Number(unitPrice(row, Number(qty))), qty: Number(qty), custom: false, productId: row.product.id, ...(row.variant && { variantId: row.variant.id }) }
    }),
    shippingAddress: { name: who.name, ...who.address }, billingAddress: null, shippingMethod: 'Free', discount: { type: 'None', value: 0 }, notes: '',
  })
  desk.settleEmail(channelId.value, email.value.id, { draftId: draft.id })
  void router.push({ name: 'EditCompanyOrder', params: { accountId: accountId.value, draftId: String(draft.id) } })
}
function setAside() {
  if (!email.value) return
  desk.settleEmail(channelId.value, email.value.id, { setAside: true })
  toast.success('Set aside. You find it under “Set aside”.')
  void router.push(listRoute.value)
}
</script>

<template>
  <div v-if="!one || !email" class="pa-10"><MpErrorState emphasis="prominent" illustration="not-found" title="Email not found" description="The link may be incorrect, or the store was restored." action-label="Back to Emailed orders" action-icon="arrow-left" :heading-level="1" @action="router.push(listRoute)" /></div>
  <div v-else class="h-100 d-flex flex-column ga-5">
    <MpPageHeader :title="email.subject || 'No subject'" :subtitle="`${email.from.name}, ${sentAt}`" :back-to="listRoute">
      <template #title-append><MpStatusChip type="quote" :status="status" /></template>
      <template v-if="open" #actions><v-btn variant="text" @click="setAside">Not an order</v-btn></template>
    </MpPageHeader>

    <div class="eo">
      <v-card flat border rounded="lg" class="eo__card eo__mail">
        <MpFormSection :heading-level="2" title="The email" />
        <p class="eo__from">From {{ email.from.email }}</p>
        <p class="eo__body"><template v-for="(piece, index) in pieces" :key="index"><mark v-if="piece.line !== undefined" :class="{ 'is-open': open && lines[piece.line] && asks(lines[piece.line]!) }">{{ piece.text }}</mark><template v-else>{{ piece.text }}</template></template></p>
      </v-card>

      <v-card flat border rounded="lg" class="eo__card eo__read">
        <template v-if="open">
          <h2 class="eo__sentence"><template v-for="(part, index) in says" :key="index">{{ index ? ' ' : '' }}<span :class="{ 'is-ink': 'ink' in part && part.ink }">{{ part.text }}</span></template></h2>
          <p class="eo__note" role="status">{{ left ? `Da Vinci has ${left} ${left === 1 ? 'question' : 'questions'} for you.` : 'Da Vinci read all of it. Compare it with the email.' }}</p>
          <MpFormGrid :cols="2">
            <v-autocomplete v-model="companyId" :items="companies" item-title="name" item-value="id" label="Company *" :error-messages="companyId ? '' : `${email.from.name} does not buy here yet. Who is it for?`" />
            <v-text-field v-model="poNumber" label="PO number" />
          </MpFormGrid>
          <ul class="eo__lines" aria-label="What was read">
            <li v-for="(line, index) in lines" :key="index" class="eo__line">
              <p v-if="line.from" class="eo__words">“{{ line.from }}”</p>
              <div class="eo__row">
                <v-text-field v-model="line.qty" type="number" min="1" :aria-label="`How many, line ${index + 1}`" hide-details class="eo__qty" :error="!whole(line.qty)" />
                <v-autocomplete v-model="line.key" :items="products" item-title="title" item-value="key" :custom-filter="findsProduct" :aria-label="`Product, line ${index + 1}`" placeholder="Search by name or SKU" hide-details class="eo__product" :error="!!asks(line) && !line.options.length">
                  <template #item="{ props: itemProps, item }"><v-list-item v-bind="itemProps" :subtitle="item.raw.sku" /></template>
                </v-autocomplete>
                <v-btn icon="x" variant="text" size="small" :aria-label="`Leave out line ${index + 1}`" @click="lines = lines.filter((_, at) => at !== index)" />
              </div>
              <template v-if="asks(line)">
                <p class="eo__ask">{{ asks(line) }}</p>
                <div v-if="!line.key && line.options.length" class="eo__options"><v-btn v-for="key in line.options" :key="key" variant="outlined" size="small" @click="line.key = key">{{ rowOf(key)?.title ?? 'A product' }}</v-btn></div>
              </template>
            </li>
          </ul>
          <MpAlert v-if="!lines.length" tone="warning">No products were found in this email. Add them, or mark it as not an order.</MpAlert>
          <v-btn variant="text" size="small" prepend-icon="plus" class="align-self-start" @click="addLine">Add a product</v-btn>
          <v-btn color="primary" variant="flat" block :disabled="!!left || !ready.length" @click="makeDraft">Make the order</v-btn>
          <p class="eo__note">It opens as a draft at their prices. You place it from there.</p>
        </template>
        <template v-else>
          <h2 class="eo__sentence"><span class="is-ink">{{ status === 'Ordered' ? 'This email is an order now' : status === 'Draft order' ? 'This email is a draft order' : 'You set this email aside' }}</span></h2>
          <v-btn v-if="one.orderId" variant="outlined" block :to="{ name: 'OrderDetail', params: { accountId, orderId: String(one.orderId) } }">Open the order</v-btn>
          <v-btn v-else-if="status === 'Draft order'" color="primary" variant="flat" block :to="{ name: 'EditCompanyOrder', params: { accountId, draftId: String(one.draftId) } }">Open the draft</v-btn>
          <v-btn v-else variant="outlined" block @click="desk.settleEmail(channelId, email.id, {})">Check it after all</v-btn>
        </template>
      </v-card>
    </div>
  </div>
</template>

<style scoped lang="scss">
.eo {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  align-items: start;
  gap: var(--mp-space-16);
}

.eo__card {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  padding: var(--mp-component-card-padding);
}

/* The email stays beside the lines read from it. */
.eo__mail {
  position: sticky;
  top: calc(var(--mp-layout-appbarHeight) + var(--mp-space-16));
}

.eo__from,
.eo__note {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.eo__body {
  margin: 0;
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  line-height: 1.7;
  white-space: pre-line;
  overflow-wrap: anywhere;

  mark {
    padding: 0 var(--mp-space-2);
    border-radius: var(--mp-radius-4);
    background: var(--accent-container);
    color: var(--accent-on-container);
  }

  mark.is-open {
    background: var(--warn-soft);
    color: var(--warn-ink);
  }
}

.eo__sentence {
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

.eo__lines {
  margin: 0;
  padding: 0;
  list-style: none;
}

.eo__line {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  padding: var(--mp-space-12) 0;
  border-top: 1px solid var(--border-subtle);
}

.eo__words,
.eo__ask {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.eo__ask {
  color: var(--warn-ink);
  font-weight: 600;
}

.eo__row,
.eo__options {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
}

.eo__options {
  flex-wrap: wrap;
}

.eo__qty {
  flex: 0 0 88px;
}

.eo__product {
  flex: 1 1 auto;
  min-width: 0;
}

@media (max-width: ($mp-layout-breakpointSplit - 0.02px)) {
  .eo {
    grid-template-columns: minmax(0, 1fr);
  }

  .eo__mail {
    position: static;
  }
}
</style>
