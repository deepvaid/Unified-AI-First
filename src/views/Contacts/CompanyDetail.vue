<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useContactsStore } from '@/stores/useContacts'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { BUSINESS_TYPES, applicantName, applicationNumber, statusLabel } from '@/b2b/applications'
import type { TradeApplication } from '@/b2b/applications'
import { companyBuyers, companyDocuments, companyHistory, companyStatus, companyWaiting } from '@/b2b/companies'
import { localMinuteKey, tradeDiscountFor } from '@/b2b/pricing'
import { placedOn } from '@/storefront/shopperOrders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import TradeDocumentList from '@/components/b2b/TradeDocumentList.vue'

/**
 * One company: the business a store approved for a trade account, its buyers,
 * anyone waiting to join it, the documents its buyers sent and everything that
 * happened on their applications. Read-only: a buyer is added by approving their
 * application, and loses access on that application's page. The rules are in
 * src/b2b/companies.ts.
 */
const route = useRoute()
const router = useRouter()
const trade = useTradeAccountsStore()
const salesChannels = useSalesChannelsStore()
const contacts = useContactsStore()
const extras = useProductExtrasStore()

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
const status = computed(() => (company.value ? companyStatus(company.value, trade.applications) : 'Inactive'))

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

const contactOf = (email: string) => contacts.contacts.find((contact) => contact.email.trim().toLowerCase() === email.trim().toLowerCase())
const buyers = computed(() => (company.value ? companyBuyers(company.value, trade.applications) : []).map((application) => ({
  application,
  name: applicantName(application),
  contact: contactOf(application.applicant.email),
})))
const activeBuyers = computed(() => buyers.value.filter((buyer) => !buyer.application.revoked).length)
const waiting = computed(() => (company.value ? companyWaiting(company.value, trade.applications) : []))
const documents = computed(() => (company.value ? companyDocuments(company.value, trade.applications) : []).map((entry) => ({
  document: entry.document,
  sentBy: applicantName(entry.application),
  url: trade.documentUrl(entry.document),
})))
const history = computed(() => (company.value ? companyHistory(company.value, trade.applications) : []))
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
    </MpPageHeader>

    <div class="d-flex ga-5 co-detail">
      <div class="co-detail__side d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Business" />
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
            <div>
              <dt>Prices</dt>
              <dd>{{ discount ? `${discount}% off, from the group’s price list` : 'The usual prices: no active price list targets this group' }}</dd>
            </div>
          </dl>
        </v-card>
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
          <MpSectionHeader title="Buyers" description="The people who order for this company. Each signs in with their own email and pays the company’s trade prices." />
          <MpListRow v-for="buyer in buyers" :key="buyer.application.id" variant="divided" :title="buyer.name">
            <template #subtitle>
              {{ buyer.application.applicant.email }} · Approved {{ placedOn(buyer.application.decision?.at ?? buyer.application.submittedAt) }}
              <span class="d-block">
                <RouterLink :to="applicationRoute(buyer.application)" class="mp-link">Application {{ applicationNumber(buyer.application) }}</RouterLink>
                <template v-if="buyer.contact">
                  ·
                  <RouterLink :to="{ name: 'ContactDetail', params: { accountId, id: buyer.contact.id } }" class="mp-link">View contact</RouterLink>
                </template>
              </span>
            </template>
            <template #trailing>
              <MpStatusChip :status="buyer.application.revoked ? 'Revoked' : 'Active'" :type="buyer.application.revoked ? 'application' : 'general'" size="sm" />
            </template>
          </MpListRow>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Documents" description="What the company’s buyers sent with their applications. Only your team sees these." />
          <TradeDocumentList :items="documents" empty-text="No buyer of this company sent a document." />
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="History" description="Everything that happened on the applications of this company’s buyers." />
          <MpListRow
            v-for="(event, index) in history"
            :key="index"
            variant="divided"
            :title="event.text"
            :subtitle="event.actor === 'applicant' ? `${event.by}, the applicant` : `${event.by}, on ${event.buyer}’s application`"
            :meta="when(event.at)"
          />
        </v-card>
      </div>
    </div>
  </div>

  <!-- A link to a company that is not there: a bad id, or its only buyer's approval was reopened. -->
  <div v-else class="pa-10">
    <MpEmptyState
      icon="building-2"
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
