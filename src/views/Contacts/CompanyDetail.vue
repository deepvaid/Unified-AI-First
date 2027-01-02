<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCommerceStore } from '@/stores/useCommerce'
import { useContactsStore } from '@/stores/useContacts'
import { useToast } from '@/composables/useToast'
import { useDemoStores } from '@/stores/useDemoStores'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useRbacStore } from '@/stores/useRbac'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
import { BUSINESS_TYPES, applicantName, applicationNumber, statusLabel } from '@/b2b/applications'
import type { TradeApplication } from '@/b2b/applications'
import { INVITE_DAYS } from '@/b2b/companyImport'
import { companyDocuments, companyHistory, companyStatus, companyWaiting } from '@/b2b/companies'
import { localMinuteKey, tradeDiscountFor } from '@/b2b/pricing'
import { visibleTo } from '@/b2b/productAccess'
import { companyKeys } from '@/b2b/whoFor'
import { customersByNameIn } from '@/composables/useCommercePlan'
import { catalogFor } from '@/storefront/catalog'
import { placedOn } from '@/storefront/shopperOrders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import TradeDocumentList from '@/components/b2b/TradeDocumentList.vue'

import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import TradePaymentDrawer from '@/components/b2b/TradePaymentDrawer.vue'
import TradeUserRemoval from '@/components/b2b/TradeUserRemoval.vue'
import CompanyTaxCard from '@/components/b2b/CompanyTaxCard.vue'
import BuyerRuleDrawer from '@/components/b2b/BuyerRuleDrawer.vue'
import OwnFieldInputs from '@/components/b2b/OwnFieldInputs.vue'
import TaxExemptionDrawer from '@/components/b2b/TaxExemptionDrawer.vue'
import { subCompanyProblems, type TradeBuyer } from '@/b2b/accounts'
import { regionRequired } from '@/storefront/addressRules'
import { invoiceDate, isUnpaid, owedOn, termsLabels, invoiceStatus, type Invoice, type PaymentTerms } from '@/b2b/invoices'
import { fieldProblems, ownText } from '@/b2b/ownFields'
import { quoteStanding, quoteSums, quotesInOrder } from '@/b2b/quotes'
import { resume, rhythmTitle } from '@/b2b/repeatOrders'
import type { RepeatOrder } from '@/b2b/repeatOrders'
import { QUOTE_STATUS } from '@/views/Commerce/deskStatus'
import type { ApprovalRequest } from '@/b2b/approvals'
import { ruleText } from '@/b2b/buyerRules'
import { formatMoney, fromDecimal } from '@/maropay/money'
import { localDateKey } from '@/maropay/model'

const route = useRoute()
const router = useRouter()
const trade = useTradeAccountsStore()
const salesChannels = useSalesChannelsStore()
const contacts = useContactsStore()
const commerce = useCommerceStore()
const extras = useProductExtrasStore()
const demoStores = useDemoStores()
const toast = useToast()

const param = (name: string): string => {
  const value = route.params[name]
  return (Array.isArray(value) ? value[0] : value) ?? ''
}
const accountId = computed(() => param('accountId') || '2000290')
const listRoute = computed(() => ({ name: 'Companies', params: { accountId: accountId.value } }))
const applicationRoute = (app: TradeApplication) => ({ name: 'WholesaleApplicationDetail', params: { accountId: accountId.value, id: app.id } })

const company = computed(() => trade.companyById(param('id')))
const store = computed(() => salesChannels.channels.find((channel) => channel.id === company.value?.channelId))
const storeName = computed(() => store.value?.name ?? 'a store that was deleted')
const status = computed(() => (company.value ? companyStatus(company.value, trade.applications, trade.buyers) : 'Inactive'))

/** "Dec 5, 2026, 3:42 PM", in the reader's own time. */
const when = (at: string): string => new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })

const businessType = computed(() => BUSINESS_TYPES.find((type) => type.value === company.value?.type)?.label ?? '—')
const addressLines = computed(() => {
  const address = company.value?.address
  return address
    ? [address.line1, [address.city, [address.region, address.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', '), address.country].filter(Boolean)
    : []
})
/** What the company's group gets on its store today. */
const discount = computed(() =>
  (company.value && store.value ? tradeDiscountFor(extras.pricingConfigurations, store.value, company.value.customerGroup, localMinuteKey(Date.now())) : 0))

/** How many of its store's products it sees, and how many of those a shopper does not (src/b2b/productAccess.ts). */
const sees = computed(() => {
  const c = company.value
  if (!c) return null
  const all = catalogFor(commerce.products, c.channelId, true)
  const rules = trade.accessFor(c.channelId)
  const theirs = visibleTo(all, rules, { group: c.customerGroup, companies: companyKeys(c), email: trade.members(c)[0]?.email }, customersByNameIn(accountId.value))
  const everybody = new Set(visibleTo(all, rules, {}).map(({ id }) => id))
  return { all: all.length, theirs: theirs.length, own: theirs.filter(({ id }) => !everybody.has(id)).length }
})

const contactOf = (email: string) => contacts.contacts.find((contact) => contact.email.trim().toLowerCase() === email.trim().toLowerCase())
const buyers = computed(() => (company.value ? trade.members(company.value) : []).map(b => ({
  ...b, contact: contactOf(b.email),
})))
const activeBuyers = computed(() => buyers.value.length)
const root = computed(() => company.value && trade.companyById(company.value.parentId ?? company.value.id))
const admin = computed(() => root.value && trade.adminFor(root.value))
const candidates = computed(() => root.value ? trade.members(root.value, true).map(b => ({
  title: b.name + ' · ' + b.company.name, value: b.id,
})) : [])
const invited = (at: string) => `Emailed a link to sign in on ${placedOn(at)}, works until ${placedOn(new Date(Date.parse(at) + INVITE_DAYS * 86_400_000).toISOString())}`
function inviteAgain(buyer: TradeBuyer) {
  trade.invite(buyer)
  toast.success(`${buyer.name} gets a new link. The one before stops working.`)
}
const shops = computed(() => trade.companies.filter(c => c.parentId && c.parentId === company.value?.id))
const credit = computed(() => company.value && trade.creditFor(company.value))
const bills = computed(() => company.value ? trade.invoicesFor(company.value).slice().reverse() : [])
const statusOf = (bill: Invoice) => invoiceStatus(bill, localDateKey(Date.now()), commerce.getOrderById(bill.orderId)?.paymentStatus === 'Refunded')

// Whether they pay the store's tax (src/b2b/tax.ts): decided for the whole business, on its own page.
const tax = computed(() => store.value?.webStore?.tax)
const taxDecision = computed(() => company.value && trade.taxDecisionFor(company.value))
const certificates = computed(() => (company.value ? trade.certificatesOf(company.value) : []))
const taxOpen = ref(false)

// What the store keeps about it beside that: its own fields, and what the company asked for or put on a schedule.
const desk = useTradeDeskStore()
const today = localDateKey(Date.now())
const ownFields = computed(() => (company.value ? desk.fieldsFor(company.value.channelId, 'company') : []))
const ownValues = computed(() => (company.value ? desk.companyValues(company.value.channelId, company.value.id) : {}))
const ownOpen = ref(false)
const ownTried = ref(false)
const ownForm = ref<Record<string, string>>({})
function openOwn() {
  ownForm.value = { ...ownValues.value }
  ownTried.value = false
  ownOpen.value = true
}
function saveOwn() {
  ownTried.value = true
  if (!company.value || Object.keys(fieldProblems(ownFields.value, ownForm.value)).length) return
  desk.saveCompanyValues(company.value.channelId, company.value.id, ownForm.value)
  ownOpen.value = false
}
const quotes = computed(() => (company.value ? quotesInOrder(desk.quotesOn(company.value.channelId).filter(({ companyId }) => companyId === company.value!.id)).slice(0, 5) : []))
const repeats = computed(() => (company.value ? desk.repeatsOn(company.value.channelId, company.value.id).filter(({ status: now }) => now !== 'Ended') : []))
function turnRepeat(one: RepeatOrder) {
  if (!company.value) return
  desk.saveRepeat(company.value.channelId, one.status === 'Active' ? { ...one, status: 'Paused' } : resume(one, today))
  toast.success(one.status === 'Active' ? `${one.name} is paused` : `${one.name} goes on`)
}

const selected = ref<Invoice>()
const removing = ref<TradeBuyer>()
/** Whose limits are open (src/b2b/buyerRules.ts). */
const team = useTradeTeamStore()
const ruling = ref<TradeBuyer>()
const currency = computed(() => store.value?.webStore?.currency ?? 'USD')
const units = (amount: number) => formatMoney(fromDecimal(amount, currency.value)).replace(/\.00$/, '')
const approvals = computed(() => (company.value ? team.requestsOn(company.value.channelId).filter(({ companyId, status: now }) => companyId === company.value!.id && now === 'Waiting') : []))
const totalOf = (request: ApprovalRequest) => formatMoney(quoteSums(request.lines, currency.value).total)
/** Who of the team looks after it: people who can sign in to this account. */
const people = computed(() => useRbacStore().users.filter(({ status: now }) => now === 'active').map(({ id, name }) => ({ id, name })))
const salesperson = computed(() => company.value && team.salespersonOf(company.value))
function assign(id: string | null) {
  if (!company.value) return
  team.assign([company.value], people.value.find((one) => one.id === id) ?? null)
  toast.success(id ? `${people.value.find((one) => one.id === id)!.name} looks after ${company.value.name}` : `Nobody looks after ${company.value.name}`)
}
const editor = ref<'Add user' | 'Add sub-company' | 'Edit credit and payment terms' | 'Appoint admin' | ''>('')
const form = ref({ name: '', email: '', taxId: '', adminId: '', limit: '', terms: 'none' as PaymentTerms })
const blank = { line1: '', city: '', postalCode: '', region: '', country: '' }
const address = ref({ ...blank })
/** Where the store's checkout delivers, and the company's own country when that is another. */
const countries = computed(() => (company.value ? [...new Set([...demoStores.countriesOf(company.value.channelId), company.value.address.country])].filter(Boolean) : []))
const problem = ref('')
/** Set once Add sub-company was tried: each field then says what it still needs. */
const attempted = ref(false)
const missing = computed(() => attempted.value ? subCompanyProblems(form.value.name, address.value) : {})
const fields = ref<{ $el: HTMLElement }>()
const detail = (id: string) => ({ name: 'CompanyDetail', params: { accountId: accountId.value, id } })
watch(() => company.value?.id, () => {
  editor.value = ''
  selected.value = undefined
  removing.value = undefined
  taxOpen.value = false
})
function open(title: typeof editor.value) {
  if (!company.value || !credit.value) return
  editor.value = title
  problem.value = ''
  attempted.value = false
  address.value = { ...blank, country: company.value.address.country }
  form.value = { name: '', email: '', taxId: company.value.taxId, adminId: admin.value?.id ?? '',
    limit: String(credit.value.creditLimit ?? ''), terms: credit.value.paymentTerms }
}
function save() {
  const c = company.value
  if (!c) return
  const { name, email, adminId, limit, terms, taxId } = form.value
  problem.value = ''
  if (editor.value === 'Add user') problem.value = trade.addUser(c, name, email) ?? ''
  if (editor.value === 'Appoint admin' && !trade.appoint(c, adminId)) problem.value = 'Select an active buyer.'
  if (editor.value === 'Add sub-company') {
    attempted.value = true
    if (Object.keys(missing.value).length) {
      void nextTick(() => fields.value?.$el.querySelector<HTMLElement>('.v-input--error input')?.focus())
      return
    }
    if (!trade.addShop(c, name, address.value, taxId)) problem.value = 'The sub-company could not be saved. Try again.'
  }
  if (editor.value === 'Edit credit and payment terms') {
    if (!/^\d*$/.test(limit) || !Number.isSafeInteger(Number(limit) * 100)) problem.value = 'Use a whole number of zero or more.'
    else trade.setTerms(c, { creditLimit: limit === '' ? null : Number(limit), paymentTerms: terms })
  }
  if (!problem.value) editor.value = ''
}
const waiting = computed(() => (company.value ? companyWaiting(company.value, trade.applications) : []))
const documents = computed(() => (company.value ? companyDocuments(company.value, trade.applications) : []).map((entry) => ({
  document: entry.document,
  sentBy: applicantName(entry.application),
  url: trade.documentUrl(entry.document),
})))
const history = computed(() => {
  const c = company.value
  if (!c) return []
  const events = companyHistory(c, trade.applications).map(e => ({
    ...e, by: e.actor === 'applicant' ? e.by + ', the applicant' : e.by + ', on ' + e.buyer + '’s application',
  }))
  const changes = trade.records[c.channelId]?.history.filter(h => h.companyId === c.id) ?? []
  return [...events, ...changes].sort((a,b) => b.at.localeCompare(a.at))
})
</script>

<template>
  <div v-if="company" class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      :title="company.name"
      :subtitle="`Trade customer of ${storeName} since ${placedOn(company.createdAt)}. ${activeBuyers} ${activeBuyers === 1 ? 'buyer' : 'buyers'}.`"
      :back-to="listRoute"
    >
      <template #title-append>
        <MpStatusChip :status="status" />
      </template>
      <template v-if="activeBuyers || admin" #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" :to="{ name: 'CompanyOrder', params: { accountId }, query: { company: company.id } }">Create order</v-btn>
      </template>
    </MpPageHeader>

    <div class="d-flex ga-5 co-detail">
      <div class="co-detail__side d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Business" />
          <RouterLink v-if="company.parentId && root" class="mp-link" :to="detail(root.id)">Part of {{ root.name }}</RouterLink>
          <dl class="mp-label-value mp-label-value--inline">
            <div><dt>Legal name</dt><dd>{{ company.legalName }}</dd></div>
            <div><dt>Trading name</dt><dd>{{ company.tradingName || '—' }}</dd></div>
            <div><dt>Type</dt><dd>{{ businessType }}</dd></div>
            <div><dt>Industry</dt><dd>{{ company.industry || '—' }}</dd></div>
            <div>
              <dt>Website</dt>
              <dd>
                <a v-if="company.website" :href="company.website" target="_blank" rel="noopener" class="mp-link">{{ company.website }}</a>
                <template v-else>—</template>
              </dd>
            </div>
            <div><dt>Tax ID</dt><dd>{{ company.taxId || '—' }}</dd></div>
            <div>
              <dt>Address</dt>
              <dd><div v-for="line in addressLines" :key="line">{{ line }}</div></dd>
            </div>
          </dl>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Trade terms" />
          <dl class="mp-label-value mp-label-value--inline">
            <div>
              <dt>Store</dt>
              <dd>
                <RouterLink v-if="store" :to="{ name: 'StoreTradeAccounts', params: { accountId, channelId: store.id } }" class="mp-link">{{ store.name }}</RouterLink>
                <template v-else>{{ storeName }}</template>
              </dd>
            </div>
            <div><dt>Customer group</dt><dd>{{ company.customerGroup }}</dd></div>
            <div><dt>Salesperson</dt><dd><v-select :model-value="salesperson?.id ?? null" :items="people" item-title="name" item-value="id" aria-label="Salesperson" placeholder="Nobody" density="compact" hide-details clearable @update:model-value="assign" /></dd></div>
            <div>
              <dt>Prices</dt>
              <dd>{{ discount ? `${discount}% off, from the group’s price list` : 'The usual prices: no active price list targets this group' }}</dd>
            </div>
            <div v-if="sees">
              <dt>Products</dt>
              <dd><RouterLink class="mp-link" :to="{ name: 'ProductAccess', params: { accountId } }">{{ sees.theirs === sees.all ? `Sees all ${sees.all}` : `Sees ${sees.theirs} of ${sees.all}` }}</RouterLink>{{ sees.own ? `, ${sees.own} of them kept from other shoppers` : '' }}</dd>
            </div>
          </dl>
        </v-card>
        <v-card v-if="credit" flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Credit and payment terms">
            <template #actions><v-btn variant="text" @click="open('Edit credit and payment terms')">Edit</v-btn></template>
          </MpSectionHeader>
          <dl class="mp-label-value mp-label-value--inline">
            <div><dt>Credit limit</dt><dd>{{ credit.creditLimit === null ? 'No credit' : formatMoney(credit.limit) }}</dd></div>
            <div><dt>Outstanding</dt><dd>{{ formatMoney(credit.balance) }}</dd></div>
            <div><dt>Available credit</dt><dd>{{ formatMoney(credit.available) }}</dd></div>
            <div><dt>Payment terms</dt><dd>{{ termsLabels[credit.paymentTerms] }}</dd></div>
          </dl>
        </v-card>
        <v-card v-if="ownFields.length" flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Your own fields"><template #actions><v-btn variant="text" aria-label="Edit your own fields" @click="openOwn">Edit</v-btn></template></MpSectionHeader>
          <dl class="mp-label-value mp-label-value--inline"><div v-for="field in ownFields" :key="field.id"><dt>{{ field.label }}</dt><dd>{{ ownValues[field.id] ? ownText(field, ownValues[field.id]!) : '—' }}</dd></div></dl>
        </v-card>
        <CompanyTaxCard v-if="tax" :tax="tax" :decision="taxDecision" :sent="certificates" :url-of="trade.documentUrl" :part-of="company.parentId ? root?.name : undefined"
          @review="taxOpen = true" />
      </div>

      <div class="co-detail__body d-flex flex-column ga-4">
        <v-card v-if="waiting.length" flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Waiting to join" description="Applications that look to be from this business. Open one to approve the applicant as a buyer of this company, or to turn them down." />
          <MpListRow
            v-for="application in waiting"
            :key="application.id"
            variant="divided"
            :to="applicationRoute(application)"
            :title="applicantName(application)"
            :subtitle="`${application.applicant.email} · Application ${applicationNumber(application)}, sent ${placedOn(application.submittedAt)}`"
          >
            <template #trailing><MpStatusChip :status="statusLabel(application)" type="application" size="sm" /></template>
          </MpListRow>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Users">
            <template #actions><v-btn variant="tonal" prepend-icon="plus" @click="open('Add user')">Add user</v-btn></template>
          </MpSectionHeader>
          <MpAlert :tone="admin ? 'info' : 'warning'" :title="admin ? 'Company admin · ' + admin.name : 'Admin required'">
            {{ admin ? 'Manages users and orders at all locations.' : 'Appoint an active buyer to manage the company.' }}
            <template #actions><v-btn variant="text" :disabled="!candidates.length" @click="open('Appoint admin')">Appoint admin</v-btn></template>
          </MpAlert>
          <MpListRow v-for="buyer in buyers" :key="buyer.id" variant="divided" :title="buyer.name">
            <template #subtitle>
              {{ buyer.email }} · {{ buyer.company.name }} · {{ buyer.isCompanyAdmin ? 'Company admin' : 'Buyer' }}
              <span v-if="!buyer.isCompanyAdmin" class="d-block">{{ ruleText(team.ruleFor(buyer), units) }}</span>
              <span class="d-block">
                <template v-if="buyer.added">Added by {{ buyer.added.addedBy }} · {{ buyer.added.source }}</template>
                <template v-if="buyer.added?.invitedAt"> · {{ invited(buyer.added.invitedAt) }} <v-btn variant="text" size="small" density="compact" @click="inviteAgain(buyer)">Send again</v-btn></template>
                <RouterLink v-if="buyer.application" :to="applicationRoute(buyer.application)" class="mp-link">Application {{ applicationNumber(buyer.application) }}</RouterLink>
                <template v-if="buyer.contact">
                  · <RouterLink :to="{ name: 'ContactDetail', params: { accountId, id: buyer.contact.id } }" class="mp-link">View contact</RouterLink>
                </template>
              </span>
            </template>
            <template #actions><v-btn v-if="!buyer.isCompanyAdmin" variant="text" :aria-label="`What ${buyer.name} can do`" @click="ruling = buyer">Limits</v-btn><v-btn variant="text" color="error" @click="removing = buyer">Remove</v-btn></template>
          </MpListRow>
          <MpEmptyState v-if="!buyers.length" title="No users at this location" icon="users" />
        </v-card>

        <v-card v-if="!company.parentId" flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Sub-companies">
            <template #actions><v-btn variant="text" prepend-icon="plus" @click="open('Add sub-company')">Add sub-company</v-btn></template>
          </MpSectionHeader>
          <MpListRow v-for="shop in shops" :key="shop.id" variant="divided" :title="shop.name" :to="detail(shop.id)"
            :subtitle="shop.address.line1 + ' · ' + trade.members(shop).length + (trade.members(shop).length === 1 ? ' user' : ' users')"
            :meta="formatMoney(trade.creditFor(shop).balance) + ' of ' + formatMoney(trade.creditFor(shop).limit) + ' used'" />
          <MpEmptyState v-if="!shops.length" title="No sub-companies" icon="building-2" />
        </v-card>

        <v-card v-if="approvals.length" flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Waiting at the company" description="Over what the buyer may order alone. Somebody there approves it, and it becomes an order." />
          <MpListRow v-for="request in approvals" :key="request.id" variant="divided" :title="`${totalOf(request)}, asked by ${request.buyer.name}`" :subtitle="`${request.number} · ${placedOn(request.askedAt)} · ${team.approvers(request).map(({ name }) => name).join(' or ') || 'Nobody'} decides`" />
        </v-card>

        <v-card v-if="quotes.length" flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Quotes"><template #actions><v-btn variant="text" :to="{ name: 'Quotes', params: { accountId } }">All quotes</v-btn></template></MpSectionHeader>
          <MpListRow v-for="quote in quotes" :key="quote.id" variant="divided" :to="{ name: 'QuoteDetail', params: { accountId, channelId: quote.channelId, number: quote.number } }" :title="quote.number"
            :subtitle="`${quote.lines.length} ${quote.lines.length === 1 ? 'product' : 'products'} · asked ${placedOn(quote.askedAt)} by ${quote.buyer.name}`">
            <template #trailing><MpStatusChip type="quote" :status="QUOTE_STATUS[quoteStanding(quote, today)]" size="sm" /></template>
          </MpListRow>
        </v-card>

        <v-card v-if="repeats.length" flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Repeat orders" description="Orders this company put on a schedule. Each goes on its account at that day’s prices." />
          <MpListRow v-for="one in repeats" :key="one.id" variant="divided" :title="one.name" :subtitle="`${rhythmTitle(one.rhythm)} · ${one.lines.length} ${one.lines.length === 1 ? 'product' : 'products'} · set up by ${one.byName}`" :meta="one.status === 'Active' ? `Next ${invoiceDate(one.next)}` : ''">
            <template #trailing><MpStatusChip type="subscription" :status="one.status" size="sm" /></template>
            <template #actions><v-btn variant="text" :aria-label="`${one.status === 'Active' ? 'Pause' : 'Resume'} ${one.name}`" @click="turnRepeat(one)">{{ one.status === 'Active' ? 'Pause' : 'Resume' }}</v-btn></template>
          </MpListRow>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Invoices">
            <template #actions><v-btn v-if="bills.length" variant="text" :to="{ name: 'Statement', params: { accountId, companyId: company.id } }">Statement</v-btn><v-btn variant="text" :to="{ name: 'TradeInvoices', params: { accountId } }">All invoices</v-btn></template>
          </MpSectionHeader>
          <MpListRow v-for="bill in bills" :key="bill.orderId" variant="divided" :title="bill.number + ' · ' + formatMoney(bill.amount) + (isUnpaid(bill) && bill.payments?.length ? `, ${formatMoney(owedOn(bill))} left` : '')"
            :to="{ name: 'OrderDetail', params: { accountId, orderId: bill.orderId } }" :subtitle="(bill.orderNumber ?? '#' + bill.orderId) + (['Refunded', 'Voided'].includes(statusOf(bill)) ? '' : ' · Due ' + invoiceDate(bill.due))">
            <template #trailing><MpStatusChip type="invoice" :status="statusOf(bill)" /></template>
            <template #actions><v-btn variant="text" @click="selected = bill">{{ bill.receipt ? 'View payment' : isUnpaid(bill) ? 'Record payment' : 'View invoice' }}</v-btn></template>
          </MpListRow>
          <MpEmptyState v-if="!bills.length" title="No invoices for this location" icon="receipt" />
        </v-card>
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Documents" description="What the company’s buyers sent with their applications. Only your team sees these." />
          <TradeDocumentList :items="documents" empty-text="No buyer of this company sent a document." />
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="History" description="Applications, access, credit and tax changes." />
          <MpListRow
            v-for="(event, index) in history"
            :key="index"
            variant="divided"
            :title="event.text"
            :subtitle="event.by"
            :meta="when(event.at)"
          />
          <MpEmptyState v-if="!history.length" title="No changes yet" icon="history" />
        </v-card>
      </div>
    </div>
    <TradePaymentDrawer v-model="selected" />
    <MpDrawerWrapper v-model="ownOpen" size="sm" title="Your own fields" :subtitle="company.name">
      <MpFormGrid><OwnFieldInputs v-model="ownForm" :fields="ownFields" :problems="ownTried ? fieldProblems(ownFields, ownForm) : {}" /></MpFormGrid>
      <template #footer><v-btn variant="text" @click="ownOpen = false">Cancel</v-btn><v-btn color="primary" variant="flat" @click="saveOwn">Save</v-btn></template>
    </MpDrawerWrapper>
    <TradeUserRemoval v-model="removing" />
    <BuyerRuleDrawer v-model="ruling" :currency="currency" />
    <TaxExemptionDrawer v-if="tax" v-model="taxOpen" :company="company" :tax="tax" :shops="shops.length" />
    <MpDrawerWrapper :model-value="!!editor" :title="editor" :subtitle="company.name" @update:model-value="!$event && (editor = '')">
      <MpFormGrid ref="fields">
        <template v-if="editor === 'Add user'">
          <v-text-field v-model="form.name" label="Name *" />
          <v-text-field v-model="form.email" type="email" label="Email *" />
          <p>They can sign in with this email straight away. No email will be sent.</p>
        </template>
        <template v-if="editor === 'Add sub-company'">
          <v-text-field v-model="form.name" label="Sub-company name *" :error-messages="missing.name" />
          <v-text-field v-model="address.line1" label="Street address *" :error-messages="missing.line1" />
          <v-text-field v-model="address.city" label="City *" :error-messages="missing.city" />
          <v-text-field v-model="address.region" :label="regionRequired(address.country) ? 'State or province *' : 'State or province'" :error-messages="missing.region" />
          <v-text-field v-model="address.postalCode" label="Postal code *" :error-messages="missing.postalCode" />
          <v-select v-model="address.country" :items="countries" label="Country *" :error-messages="missing.country" />
          <v-text-field v-model="form.taxId" label="Tax ID" />
          <p>The sub-company starts with the parent’s group and terms. Set a separate credit limit on its page.</p>
        </template>
        <template v-if="editor === 'Edit credit and payment terms'">
          <v-text-field v-model="form.limit" :label="'Credit limit (' + credit?.limit.currency + ')'" inputmode="numeric"
            hint="Leave blank for no credit. Existing invoices stay due." persistent-hint />
          <v-select v-model="form.terms" label="Payment terms *" :items="Object.entries(termsLabels).map(([value, title]) => ({ value, title }))" />
        </template>
        <template v-if="editor === 'Appoint admin'">
          <v-select v-model="form.adminId" :items="candidates" label="Company admin *" />
          <p>The new admin manages all locations. The previous admin stays a buyer.</p>
        </template>
        <MpAlert v-if="problem" tone="error">{{ problem }}</MpAlert>
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" @click="editor = ''">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
      </template>
    </MpDrawerWrapper>
  </div>

  <!-- A link to a company that is not there: a bad id, or its only buyer's approval was reopened. -->
  <div v-else class="pa-10">
    <MpEmptyState
      emphasis="prominent"
      illustration="not-found"
      title="Company not found"
      description="This company may no longer have a buyer, or the link is incorrect."
      action-label="Back to companies"
      action-icon="arrow-left"
      @action="router.push(listRoute)"
    />
  </div>
</template>

<style scoped>
/* The same split as an application's page: side by side while both fit. */
.co-detail {
  flex-wrap: wrap;
  align-items: flex-start;
}

.co-detail__side {
  flex: 1 1 var(--mp-layout-detailSidebarWidth);
  min-width: 0;
}

.co-detail__body {
  flex: 999 1 var(--mp-layout-formMaxWidth);
  min-width: 0;
}
</style>
