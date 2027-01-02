<script setup lang="ts">
// An order staff take for a company, by phone or email. It is the order the company's buyer would place in the store: the
// company's own prices and pack sizes, its credit and terms, its PO number, the same invoice. Beside the form one
// sentence says what is ordered, for how much and how it is paid, as in a price list. The order keeps who took it, and
// who set a price by hand. Not sent yet, it is a draft order like any other (Draft Orders), priced again when opened.
// Rules: src/b2b/staffOrder.ts; what places it: useMaropay, as the store's checkout does.
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import OwnFieldInputs from '@/components/b2b/OwnFieldInputs.vue'
import StaffOrderLine from '@/components/b2b/StaffOrderLine.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpIllustration from '@/components/MpIllustration.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import { minOrderAmount, minOrderShortfall, reorderLines } from '@/b2b/ordering'
import { fieldProblems, keptValues } from '@/b2b/ownFields'
import { waysHidden } from '@/b2b/payWays'
import { startOf } from '@/b2b/quantity'
import { addStaffLine, lineKeyOf, orderersOf, payableBy, payChoices, priceRecord, staffOrderGaps, staffPrice, totalOf } from '@/b2b/staffOrder'
import { exTax, taxAdded, taxAmount, taxLine, taxName } from '@/b2b/tax'
import type { PayBy, StaffLine } from '@/b2b/staffOrder'
import { orderAddressProblems } from '@/commerce/orderEdits'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useCompanyCatalog } from '@/composables/useCompanyCatalog'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { localDateKey } from '@/maropay/model'
import { add, fromDecimal } from '@/maropay/money'
import { storefrontOffer } from '@/maropay/storefront'
import { regionRequired } from '@/storefront/addressRules'
import { stockProblems } from '@/storefront/cart'
import { currencyAffix } from '@/storefront/price'
import { useCommerceStore } from '@/stores/useCommerce'
import type { DraftOrderInput, Order, OrderAddress } from '@/stores/useCommerce'
import { useMaropayStore } from '@/stores/useMaropay'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import { useUserProfile } from '@/stores/useUserProfile'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const commerce = useCommerceStore()
const trade = useTradeAccountsStore()
const maropay = useMaropayStore()
const desk = useTradeDeskStore()
const channels = useSalesChannelsStore()
const profile = useUserProfile()

const param = (value: unknown): string => String((Array.isArray(value) ? value[0] : value) ?? '')
const accountId = computed(() => param(route.params.accountId))
const draftId = computed(() => (route.params.draftId ? Number(param(route.params.draftId)) : null))
const { tradeCompanies, drafts } = useAccountRecords(accountId)
const draft = computed(() => drafts.value.find(({ id }) => id === draftId.value))
const notFound = computed(() => draftId.value !== null && !draft.value && !leaving.value)
const draftsRoute = computed(() => ({ name: 'DraftOrders', params: { accountId: accountId.value } }))
/** Back to the company it was opened from; else to the drafts. */
const backTo = computed(() => (route.query.company ? { name: 'CompanyDetail', params: { accountId: accountId.value, id: param(route.query.company) } } : draftsRoute.value))

/* ── For whom ── */

const companyId = ref<string | null>(null)
const buyerId = ref<string | null>(null)
const company = computed(() => tradeCompanies.value.find(({ id }) => id === companyId.value))
const orderers = computed(() => (company.value ? orderersOf(company.value, trade.members(company.value), trade.adminFor(company.value)) : []))
const buyer = computed(() => orderers.value.find(({ id }) => id === buyerId.value))
/** The store's products as this company finds them, at its prices, and what those prices are shown without. */
const { channel, currency, format, left, sold, sellable, termsFor } = useCompanyCatalog(accountId, company, () => buyer.value?.email)
const settings = computed(() => trade.settingsFor(company.value?.channelId ?? ''))
const locale = computed(() => channel.value?.webStore?.locale)
const affix = computed(() => currencyAffix(currency.value, locale.value))
/** Found by its own name, its store, or anybody who buys for it: who calls says their own name first. */
const choices = computed(() => tradeCompanies.value.map(({ id, name, channelId, address }) => {
  const people = trade.buyers.filter((one) => one.companyId === id).map((one) => one.name)
  return { id, name, about: [address.city, channels.channels.find((one) => one.id === channelId)?.name, people.join(', ')].filter(Boolean).join(' · ') }
}))
/** Its store, and what it gets there: whoever takes the call sees it is the right one. */
const about = computed(() => (company.value ? [channel.value?.name, `${company.value.customerGroup || 'No'} prices`, company.value.address.city].filter(Boolean).join(' · ') : ''))
const fits = (_value: string, typed: string, item?: { raw: { name: string; about: string } }) => `${item?.raw.name} ${item?.raw.about}`.toLowerCase().includes(typed.toLowerCase())

const addressOf = ({ name, address }: { name: string; address: { line1: string; city: string; region: string; postalCode: string; country: string } }): OrderAddress => ({ name, ...address })
const shipTo = ref<OrderAddress | null>(null)
/** The company's own address, and the other locations of the same business. */
const places = computed(() => {
  const root = company.value?.parentId ?? company.value?.id
  return [...new Map([company.value, ...tradeCompanies.value.filter((one) => (one.parentId ?? one.id) === root)].flatMap((one) => (one ? [[one.id, addressOf(one)] as const] : []))).values()]
})
const same = (a: OrderAddress | null, b: OrderAddress) => JSON.stringify(a) === JSON.stringify(b)
const ELSEWHERE = -1
const place = computed(() => places.value.findIndex((one) => same(shipTo.value, one)))
const placeChoices = computed(() => [
  ...places.value.map((one, value) => ({ value, title: one.name, subtitle: [one.line1, one.city, one.region].filter(Boolean).join(', ') })),
  { value: ELSEWHERE, title: place.value === ELSEWHERE && shipTo.value ? shipTo.value.name : 'Another address', subtitle: place.value === ELSEWHERE && shipTo.value ? [shipTo.value.line1, shipTo.value.city, shipTo.value.region].filter(Boolean).join(', ') : 'Type it in' },
])
const addressOpen = ref(false)
const addressForm = ref<OrderAddress>({ name: '', line1: '', city: '', region: '', postalCode: '', country: 'United States' })
const addressTried = ref(false)
const addressErrors = computed(() => (addressTried.value ? orderAddressProblems(addressForm.value) : {}))
function choosePlace(index: number) {
  if (index !== ELSEWHERE) { shipTo.value = places.value[index] ?? null; return }
  addressForm.value = place.value === ELSEWHERE && shipTo.value ? { ...shipTo.value } : { name: company.value?.name ?? '', line1: '', city: '', region: '', postalCode: '', country: company.value?.address.country ?? 'United States' }
  addressTried.value = false
  addressOpen.value = true
}
function saveAddress() {
  addressTried.value = true
  if (Object.keys(addressErrors.value).length) return
  shipTo.value = { ...addressForm.value }
  addressOpen.value = false
}

/** Another company has another store, other prices and its own people: the products go when the store does. */
function chooseCompany(id: string | null) {
  const before = company.value?.channelId
  companyId.value = id
  buyerId.value = orderers.value[0]?.id ?? null
  shipTo.value = company.value ? addressOf(company.value) : null
  payBy.value = null
  if (company.value && before && company.value.channelId !== before) lines.value = []
}

/* ── What ── */

const lines = ref<StaffLine[]>([])
const rowOf = (line: Pick<StaffLine, 'productId' | 'variantId'>) => sellable.value.find(({ key }) => key === lineKeyOf(line))

const rows = computed(() => {
  const found = lines.value.flatMap((line) => {
    const item = rowOf(line)
    if (!item) return []
    const terms = termsFor(line, item.price)
    return [{ line, item, terms, key: item.key, price: staffPrice(line, item.price, currency.value, terms) }]
  })
  const stock = stockProblems(found.map(({ line, item }) => ({ ...line, sku: item.sku, qty: Number(line.qty) || 0 })), sold.value)
  return found.map((row, index) => ({ ...row, stock: stock[index] ?? '' }))
})
const total = computed(() => totalOf(rows.value.map(({ price }) => price), currency.value))
/** The store's tax on it, unless they buy without: what is asked for is `due`. */
const tax = computed(() => taxLine(total.value, channel.value?.webStore?.tax, company.value ? trade.taxDecisionFor(company.value) : undefined, !!left.value))
const due = computed(() => add(total.value, taxAdded(tax.value, currency.value)))
/** What they pay less than the store's own prices: what somebody on the phone likes to hear. */
const saved = computed(() => fromDecimal(rows.value.reduce((sum, { line, price }) => sum + (Number(price.usual) - Number(price.unit)) * (Number(line.qty) || 0), 0), currency.value))
const remarks = computed(() => [
  ...(saved.value.amount > 0 ? [`${format(saved.value)} under the store’s own prices.`] : []),
  ...(!tax.value || !rows.value.length ? [] : [tax.value.exempt ? `No ${taxName(tax.value)}: they buy without it.` : `${tax.value.included ? 'Includes' : 'With'} ${format(taxAmount(tax.value, currency.value))} ${taxName(tax.value)} (${tax.value.ratePct}%).`, ...(left.value ? [`The prices here are ${exTax(left.value)}.`] : [])]),
])
const change = (line: StaffLine, part: Partial<StaffLine>) => { lines.value = lines.value.map((one) => (one === line ? { ...one, ...part } : one)) }
const remove = (line: StaffLine) => { lines.value = lines.value.filter((one) => one !== line) }

const finder = ref<string | null>(null)
const finding = ref('')
const findsProduct = (_value: string, typed: string, item?: { raw: { title: string; sku: string } }) => typed.toLowerCase().split(/\s+/).every((word) => `${item?.raw.title} ${item?.raw.sku}`.toLowerCase().includes(word))
/** Adds it, and empties the field for the next one: somebody is reading out a list. */
function addProduct(key: string | null) {
  finder.value = key
  const item = sellable.value.find((row) => row.key === key)
  if (item) {
    const bought = { productId: item.product.id, ...(item.variant && { variantId: item.variant.id }) }
    const terms = termsFor(bought, item.price)
    lines.value = addStaffLine(lines.value, bought, rows.value.some((row) => row.key === item.key) ? 1 : terms ? startOf(terms) : 1)
  }
  void nextTick(() => { finder.value = null; void nextTick(() => { finding.value = '' }) })
}

/** The company's last orders: most phone orders are one of them again. */
const past = computed<Order[]>(() => (company.value
  ? commerce.orders.filter((order) => order.channelId === company.value!.channelId && order.companyId === company.value!.id && order.status !== 'Cancelled').sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 3) : []))
const dayOf = (date: string) => new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const whatWas = (order: Order) => order.lineItems.map(({ qty, product, variantTitle }) => `${qty} × ${product}${variantTitle ? `, ${variantTitle}` : ''}`).join(' · ')
function again(order: Order) {
  const { lines: back, unavailable } = reorderLines(order, sold.value)
  for (const { product, variant, qty } of back) lines.value = addStaffLine(lines.value, { productId: product.id, ...(variant && { variantId: variant.id }) }, qty)
  if (unavailable.length) toast.warning(`Not sold now, so left out: ${unavailable.join(', ')}.`)
  else toast.success('Added at today’s prices.')
}

/* ── How it is paid ── */

const payBy = ref<PayBy | null>(null)
const poNumber = ref('')
const notes = ref('')
/** What the store asks for on an order beside the PO number: what the buyer fills in, and what only the team does. */
const ownFields = computed(() => (company.value ? desk.fieldsFor(company.value.channelId, 'order') : []))
const own = ref<Record<string, string>>({})
const ownProblems = computed(() => fieldProblems(ownFields.value, own.value))
/** The quote or the email this order came from. */
const quote = computed(() => (draft.value?.from?.kind === 'quote' && company.value ? desk.quoteById(company.value.channelId, draft.value.from.id) : undefined))
const email = computed(() => (draft.value?.from?.kind === 'email' && company.value ? desk.inboxOf(company.value.channelId).find((one) => one.email.id === draft.value!.from!.id)?.email : undefined))
const credit = computed(() => (company.value ? trade.creditFor(company.value) : null))
const pays = computed(() => (credit.value ? payChoices({ credit: credit.value, bankTransfer: settings.value.bankTransfer, total: due.value, today: localDateKey(Date.now()), format, hidden: company.value ? waysHidden(trade.records[company.value.channelId]?.hiddenWays, company.value.customerGroup) : [] }) : []))
const paying = computed(() => payableBy(pays.value, payBy.value))
const minimum = computed(() => minOrderAmount(settings.value.minOrder, currency.value))
const shortfall = computed(() => (rows.value.length ? minOrderShortfall(total.value, settings.value.minOrder) : null))

const units = computed(() => rows.value.reduce((sum, { line }) => sum + (Number(line.qty) || 0), 0))
const HOW: Record<PayBy, string> = { on_account: 'on account', bank_transfer: 'by bank transfer', link: 'with a payment link' }
const says = computed(() => (!company.value ? [{ text: 'Nobody is ordering yet' }] : [
  { text: company.value.name, ink: true },
  ...(rows.value.length ? [{ text: 'orders' }, { text: `${units.value} ${units.value === 1 ? 'item' : 'items'}`, ink: true }, { text: 'for' }, { text: format(due.value), ink: true }, { text: HOW[paying.value] }] : [{ text: 'has ordered nothing yet' }]),
]))

/* ── Placing it, or keeping it ── */

const tried = ref(false)
const gaps = computed(() => [...staffOrderGaps({
  company: !!company.value, buyer: !!buyer.value, poNumber: poNumber.value,
  lines: rows.value.map(({ price, stock }) => (stock && !price.problem ? { ...price, problem: stock } : price)),
}), ...ownFields.value.filter(({ id }) => ownProblems.value[id]).map(({ id, label }) => `${label}: ${ownProblems.value[id]}`)])
const failed = ref('')
const busy = ref(false)
const leaving = ref(false)

function asDraft(): DraftOrderInput {
  return {
    customer: buyer.value?.name ?? company.value?.name ?? '', email: buyer.value?.email ?? '', phone: buyer.value?.applicant.phone ?? '',
    salesChannel: channel.value?.name ?? '', companyId: company.value?.id, poNumber: poNumber.value.trim(), payBy: paying.value, own: own.value,
    lineItems: rows.value.map(({ line, item, price }, index) => ({
      id: index + 1, name: item.title, sku: item.sku, price: Number(price.unit), qty: Number(line.qty) || 0, custom: false,
      productId: line.productId, ...(line.variantId !== undefined && { variantId: line.variantId }), ...(price.changed && { priceSet: true as const }),
    })),
    shippingAddress: shipTo.value, billingAddress: billing.value, shippingMethod: 'Free', discount: { type: 'None', value: 0 }, notes: notes.value.trim(),
  }
}
/** A shop's invoice goes to the whole business. */
const billing = computed(() => {
  const root = company.value && trade.companyById(company.value.parentId ?? company.value.id)
  return root ? addressOf(root) : null
})
function keep(): number {
  if (draft.value) { commerce.updateDraftOrder(draft.value.id, asDraft()); return draft.value.id }
  return commerce.createDraftOrder(asDraft()).id
}
function saveDraft() {
  if (!company.value) { tried.value = true; return }
  keep()
  toast.success('Draft saved')
  allowNextLeave()
  void router.push(draftsRoute.value)
}

const link = ref('')
const linkOpen = ref(false)
function makeLink() {
  const id = keep()
  commerce.setDraftOrderStatus(id, 'Invoice Sent')
  link.value = `https://pay.maropost.com/checkout/${accountId.value}/dft_${String(100000 + id * 7919)}`
  linkOpen.value = true
}
function copyLink() {
  void navigator.clipboard?.writeText(link.value)
  toast.success('Payment link copied')
}
function closeLink() {
  linkOpen.value = false
  allowNextLeave()
  void router.push(draftsRoute.value)
}

async function placeOrder() {
  tried.value = true
  failed.value = ''
  if (gaps.value.length || !company.value || !buyer.value || !credit.value || !shipTo.value) return
  if (paying.value === 'link') return makeLink()
  const offer = storefrontOffer(maropay.state, company.value.channelId, due.value, { tradeBankTransfer: settings.value.bankTransfer, tradeCredit: credit.value })
  const method = offer.methods.find(({ id, category }) => (paying.value === 'on_account' ? id === 'on_account' : category === 'manual' && id !== 'on_account'))
  if (!method) { failed.value = 'This store does not take that payment any more. Choose another.'; return }
  busy.value = true
  const { name, ...to } = shipTo.value
  const { name: _business, ...billed } = billing.value ?? shipTo.value
  const result = await maropay.placeOnAccount({
    channelId: company.value.channelId, methodId: method.id, flow: 'manual', amount: due.value, ...(tax.value && { tax: tax.value }), trade: true, companyId: company.value.id, placedBy: profile.displayName, tradeBankTransfer: settings.value.bankTransfer,
    customer: { name: buyer.value.name, email: buyer.value.email, address: { name, ...to }, billingAddress: billed },
    lineItems: rows.value.map(({ line, item, price }) => ({
      product: item.name, sku: item.sku, qty: Number(line.qty), price: price.unit, productId: line.productId,
      ...(line.variantId !== undefined && { variantId: line.variantId, variantTitle: item.variantTitle }), ...priceRecord(price, profile.displayName),
    })),
    own: [...(quote.value ? [{ label: 'Quote', value: quote.value.number, buyer: true }] : []), ...keptValues(ownFields.value, own.value)],
    ...(poNumber.value.trim() && { poNumber: poNumber.value }), shippingMethod: 'Standard delivery', ...(notes.value.trim() && { deliveryNote: notes.value }),
  })
  busy.value = false
  const order = result.ok ? result.value.createdOrder : null
  if (!order) { failed.value = result.ok ? 'The order could not be placed. Try again.' : result.error.message; return }
  leaving.value = true
  if (quote.value) desk.orderedQuote(quote.value, order.id)
  if (email.value) desk.settleEmail(company.value.channelId, email.value.id, { orderId: order.id })
  if (draft.value) commerce.deleteDraftOrders([draft.value.id])
  toast.success(`Order ${order.orderNumber} placed for ${company.value.name}`)
  allowNextLeave()
  void router.push({ name: 'OrderDetail', params: { accountId: accountId.value, orderId: String(order.id) } })
}

/* ── Opening one ── */

const asText = () => JSON.stringify([companyId.value, buyerId.value, lines.value, shipTo.value, payBy.value, poNumber.value, notes.value, own.value])
const snapshot = ref('')
function load() {
  const kept = draft.value
  companyId.value = null
  lines.value = []
  poNumber.value = notes.value = ''
  own.value = {}
  tried.value = false
  if (kept) {
    chooseCompany(kept.companyId ?? null)
    buyerId.value = orderers.value.find(({ email }) => email.toLowerCase() === kept.email.toLowerCase())?.id ?? buyerId.value
    if (kept.shippingAddress) shipTo.value = { ...kept.shippingAddress }
    // One made before lines knew their product names it by its SKU.
    lines.value = kept.lineItems.flatMap(({ productId, variantId, sku, qty, price, priceSet }) => {
      const item = productId === undefined ? sellable.value.find((row) => row.sku === sku) : rowOf({ productId, variantId })
      return item ? [{ productId: item.product.id, ...(item.variant && { variantId: item.variant.id }), qty, ...(priceSet && { priceSet: price.toFixed(2) }) }] : []
    })
    poNumber.value = kept.poNumber ?? ''
    payBy.value = kept.payBy ?? null
    notes.value = kept.notes
    own.value = { ...kept.own }
  } else if (route.query.company) chooseCompany(param(route.query.company))
  snapshot.value = asText()
}
load()
watch(() => route.fullPath, load)
const { confirmLeave, allowNextLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(
  computed(() => asText() !== snapshot.value),
  { title: 'Discard this order?', message: 'It has not been placed or saved as a draft.' },
)
</script>

<template>
  <div v-if="notFound" class="pa-10">
    <MpErrorState emphasis="prominent" illustration="not-found" title="Draft order not found" description="It may have been placed or deleted, or the link is incorrect." action-label="Back to Draft orders" action-icon="arrow-left" :heading-level="1" @action="router.push(draftsRoute)" />
  </div>
  <div v-else class="h-100 d-flex flex-column ga-5">
    <MpPageHeader eyebrow="Commerce · Orders" :title="draft ? `Draft order ${draft.draftNumber}` : 'Order for a company'" subtitle="At the company’s own prices, as if it had ordered in the store." :back-to="backTo">
      <template #actions>
        <v-btn variant="text" :disabled="busy" @click="router.push(backTo)">Cancel</v-btn>
        <v-btn variant="outlined" :disabled="busy" @click="saveDraft">Save as draft</v-btn>
      </template>
    </MpPageHeader>

    <p v-if="quote" class="co__note">From quote <RouterLink class="mp-link" :to="{ name: 'QuoteDetail', params: { accountId, channelId: quote.channelId, number: quote.number } }">{{ quote.number }}</RouterLink>, at the prices you sent.</p>
    <p v-else-if="email" class="co__note">From <RouterLink class="mp-link" :to="{ name: 'EmailedOrder', params: { accountId, channelId: channel?.id, id: email.id } }">{{ email.from.name }}’s email</RouterLink>, “{{ email.subject }}”.</p>
    <div class="co">
      <div class="co__form">
        <v-card flat border rounded="lg" class="co__card">
          <MpFormSection :heading-level="2" title="Who is ordering" required />
          <v-autocomplete
            :model-value="companyId" :items="choices" item-title="name" item-value="id" :custom-filter="fits" label="Company *" placeholder="Search by company, city or buyer" prepend-inner-icon="search"
            :error-messages="tried && !company ? ['Choose a company'] : []" :hint="about" persistent-hint :autofocus="!companyId" @update:model-value="chooseCompany"
          >
            <template #item="{ props: itemProps, item }"><v-list-item v-bind="itemProps" :subtitle="item.raw.about" /></template>
          </v-autocomplete>
          <MpAlert v-if="company && !orderers.length" tone="warning" title="Nobody can order for this company yet">
            An order is in the name of one of its buyers. Add a user to the company first.
            <template #actions><v-btn variant="outlined" size="small" :to="{ name: 'CompanyDetail', params: { accountId, id: company.id } }">Open the company</v-btn></template>
          </MpAlert>
          <template v-else-if="company">
            <MpFormGrid :cols="2">
              <v-select v-model="buyerId" :items="orderers.map(({ id, name, isCompanyAdmin }) => ({ value: id, title: `${name}${isCompanyAdmin ? ', company admin' : ''}` }))" label="Ordered by" />
              <v-select :model-value="place" :items="placeChoices" label="Deliver to" @update:model-value="choosePlace">
                <template #item="{ props: itemProps, item }"><v-list-item v-bind="itemProps" :subtitle="item.raw.subtitle" /></template>
              </v-select>
            </MpFormGrid>
            <v-btn v-if="place === -1 && shipTo" variant="text" size="small" prepend-icon="pencil" class="align-self-start" @click="choosePlace(-1)">Change the address</v-btn>
          </template>
        </v-card>

        <v-card flat border rounded="lg" class="co__card co__products">
          <MpFormSection :heading-level="2" title="Products" required />
          <template v-if="company">
            <div v-if="past.length && !rows.length" class="co__past">
              <h3 class="co__label">Order again</h3>
              <ul>
                <li v-for="order in past" :key="order.id">
                  <MpListRow :title="whatWas(order)" :subtitle="`${dayOf(order.date)} · ${order.orderNumber}`">
                    <template #trailing><v-btn variant="outlined" size="small" :aria-label="`Add what order ${order.orderNumber} had`" @click="again(order)">Add these</v-btn></template>
                  </MpListRow>
                </li>
              </ul>
            </div>
            <v-autocomplete
              v-model:search="finding" :model-value="finder" :items="sellable" item-title="title" item-value="key" :custom-filter="findsProduct" placeholder="Add by name or SKU" aria-label="Add a product" prepend-inner-icon="search" hide-details class="flex-grow-0"
              @update:model-value="addProduct"
            >
              <template #item="{ props: itemProps, item }"><v-list-item v-bind="itemProps" :disabled="!item.raw.inStock" :subtitle="`${item.raw.sku}${item.raw.inStock ? '' : ' · Out of stock'}`" /></template>
            </v-autocomplete>
            <ul v-if="rows.length" class="co__lines" aria-label="Products on this order">
              <li v-for="row in rows" :key="row.key">
                <StaffOrderLine
                  :qty="row.line.qty" :price-set="row.line.priceSet" :name="row.item.name" :option="row.item.variantTitle" :sku="row.item.sku" :image="row.item.product.imageUrls?.[0]"
                  :price="row.price" :terms="row.terms" :currency="currency" :prefix="affix.prefix" :suffix="affix.suffix" :problem="row.stock" :format="format"
                  @update:qty="(qty) => change(row.line, { qty })" @update:price-set="(priceSet) => change(row.line, { priceSet })" @remove="remove(row.line)"
                />
              </li>
            </ul>
          </template>
          <div v-else class="co__empty">
            <MpIllustration name="empty-orders" size="sm" plain />
            <p>Choose a company first. Its store, its prices and its last orders come with it.</p>
          </div>
        </v-card>

        <v-card v-if="company" flat border rounded="lg" class="co__card">
          <MpFormSection :heading-level="2" title="For their records, and yours" />
          <MpFormGrid :cols="2">
            <v-text-field v-model="poNumber" label="PO number" placeholder="DUB-1048" hint="Their own number for this order." persistent-hint :error-messages="poNumber.trim().length > 50 ? ['PO number must be 50 characters or fewer'] : []" />
            <v-textarea v-model="notes" label="Note for your team" rows="2" auto-grow />
            <OwnFieldInputs v-model="own" :fields="ownFields" :problems="tried ? ownProblems : {}" />
          </MpFormGrid>
        </v-card>
      </div>

      <aside class="co__side" aria-label="The order">
        <v-card flat border rounded="lg" class="co__card co__says">
          <h2 class="co__sentence"><template v-for="(part, index) in says" :key="index">{{ index ? ' ' : '' }}<span :class="{ 'is-ink': 'ink' in part && part.ink }">{{ part.text }}</span></template></h2>
          <p v-if="remarks.length" class="co__note">{{ remarks.join(' ') }}</p>

          <template v-if="company && orderers.length">
            <h3 id="co-pays" class="co__label co__label--ruled">How they pay</h3>
            <v-radio-group :model-value="paying" aria-labelledby="co-pays" hide-details class="co__pays" @update:model-value="(id: PayBy | null) => { payBy = id }">
              <v-radio v-for="choice in pays" :key="choice.id" :value="choice.id" :disabled="choice.off">
                <template #label><span class="co__pay"><strong>{{ choice.title }}</strong><span>{{ choice.detail }}</span></span></template>
              </v-radio>
            </v-radio-group>

            <MpAlert v-if="shortfall && minimum" tone="info" live="off">{{ format(shortfall) }} under this store’s smallest trade order, {{ format(minimum) }}. You can still place it.</MpAlert>
            <MpAlert v-if="failed" tone="error">{{ failed }}</MpAlert>
            <MpAlert v-else-if="tried && gaps.length" tone="error" title="Not ready yet"><span v-for="gap in gaps" :key="gap" class="d-block">{{ gap }}</span></MpAlert>
            <v-btn color="primary" variant="flat" block :loading="busy" @click="placeOrder">{{ paying === 'link' ? 'Create payment link' : 'Place order' }}</v-btn>
            <p class="co__note">The order will say that {{ profile.isGuest ? 'you' : profile.displayName }} placed it.</p>
          </template>
          <p v-else class="co__note">What they order, what it comes to and how they pay will be here.</p>
        </v-card>
      </aside>
    </div>

    <MpDrawerWrapper v-model="addressOpen" title="Deliver to another address" subtitle="For this order only." size="sm">
      <MpFormGrid :cols="2">
        <v-text-field v-model="addressForm.name" label="Name *" :error-messages="addressErrors.name" class="mp-form-grid__full" />
        <v-text-field v-model="addressForm.line1" label="Address *" :error-messages="addressErrors.line1" class="mp-form-grid__full" />
        <v-text-field v-model="addressForm.city" label="City *" :error-messages="addressErrors.city" />
        <v-text-field v-model="addressForm.region" :label="regionRequired(addressForm.country) ? 'State *' : 'State or region'" :error-messages="addressErrors.region" />
        <v-text-field v-model="addressForm.postalCode" label="Postal code *" :error-messages="addressErrors.postalCode" />
        <v-text-field v-model="addressForm.country" label="Country *" :error-messages="addressErrors.country" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" @click="addressOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="saveAddress">Deliver here</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpDialog v-model="linkOpen" size="sm" persistent title="Payment link ready" icon="link" @close="closeLink">
      <p class="text-body-2 mb-0">Send it to {{ buyer?.name }}. The order stays in Draft orders as “Invoice Sent” until they pay {{ format(due) }}.</p>
      <v-text-field :model-value="link" readonly class="mp-field-readonly" aria-label="Payment link" hide-details append-inner-icon="copy" @click:append-inner="copyLink" />
      <template #footer>
        <v-btn variant="text" @click="copyLink">Copy link</v-btn>
        <v-btn color="primary" variant="flat" @click="closeLink">Done</v-btn>
      </template>
    </MpDialog>
    <MpConfirmDialog v-model="confirmLeave" danger :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" @confirm="discardAndLeave" />
  </div>
</template>

<style scoped lang="scss">
.co {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  align-items: start;
  gap: var(--mp-space-16);
}

.co__form {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.co__card {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  padding: var(--mp-component-card-padding);
}

/* A line measures itself by this. */
.co__products {
  container-type: inline-size;
}

/* What is ordered stays beside the fields that decide it. */
.co__side {
  position: sticky;
  top: calc(var(--mp-layout-appbarHeight) + var(--mp-space-16));
}

.co__sentence {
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

.co__note {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.co__label {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--mp-fontSize-13);
  font-weight: 500;
}

.co__label--ruled {
  padding-top: var(--mp-component-card-gap);
  border-top: 1px solid var(--border-subtle);
}

.co__past ul,
.co__lines {
  margin: 0;
  padding: 0;
  list-style: none;

  li + li {
    border-top: 1px solid var(--border-subtle);
  }
}

.co__empty {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-20);

  p {
    flex: 1 1 260px;
    max-width: 48ch;
    margin: 0;
    color: var(--text-muted);
    font-size: var(--mp-fontSize-14);
  }
}

.co__pays {
  margin-top: calc(-1 * var(--mp-space-12));
  margin-left: calc(-1 * var(--mp-space-10));
}

.co__pays :deep(.v-selection-control) {
  align-items: flex-start;
}

.co__pays :deep(.v-label) {
  opacity: 1;
}

.co__pay {
  display: flex;
  flex-direction: column;
  padding-top: var(--mp-space-8);
  font-size: var(--mp-fontSize-14);

  strong {
    color: var(--text-primary);
    font-weight: 500;
  }

  span {
    color: var(--text-muted);
    font-size: var(--mp-fontSize-13);
  }
}

@media (max-width: ($mp-layout-breakpointSplit - 0.02px)) {
  .co {
    grid-template-columns: minmax(0, 1fr);
  }

  .co__side {
    position: static;
  }
}
</style>
