<script setup lang="ts">
// Referrals: the customers the partner sent to Maropost, how far each one has got and what it earns.
// The stage and its day are shown, never the deal's notes or price.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useMaySend } from './useMaySend'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFunnel from '@/components/partners/PartnerFunnel.vue'
import PartnerReferralLinks from '@/components/partners/PartnerReferralLinks.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import { useNewForm, useOpenRecord } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { commissionOf } from '@/partners/earnings'
import { commissionText, ratesNote } from '@/partners/rates'
import { referralFunnel } from '@/partners/maropost'
import { MAROPOST_PRODUCTS } from '@/partners/profile'
import type { Referral, ReferralForm } from '@/partners/referrals'
import { LINK, blankReferral, isCustomer, isOpen, referralProblems, stageDate } from '@/partners/referrals'
import { referralSteps } from '@/partners/steps'
import { LINK_WHILE_SUSPENDED } from '@/partners/suspension'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

const toast = useToast()
const router = useRouter()
const portal = usePartnerPortal()
const maySend = useMaySend()
const { today } = usePartnerNetwork()

const GROUPS: { key: string; label: string; holds: (referral: Referral) => boolean }[] = [
  { key: 'all', label: 'All', holds: () => true },
  { key: 'open', label: 'In progress', holds: isOpen },
  { key: 'customers', label: 'Customers', holds: isCustomer },
  { key: 'lost', label: 'Not won', holds: (referral) => referral.stage === 'Not won' },
]
const earns = computed(() => `When they sign, you earn ${commissionText(portal.terms).replace(' ', ' of what they pay, ')}.`)
const lost = computed(() => portal.referrals.filter((referral) => referral.stage === 'Not won').length)
const tab = ref('all')
const tabs = computed(() => GROUPS.map(({ key, label, holds }) => ({ key, label, count: portal.referrals.filter(holds).length })))
const rows = computed(() => portal.referrals.filter(GROUPS.find((group) => group.key === tab.value)!.holds).map((referral) => ({
  id: referral.id,
  referral,
  company: referral.company,
  website: referral.website,
  products: referral.products.join(', ') || 'Not said yet',
  via: referral.via || 'You',
  stage: referral.stage,
  since: stageDate(referral),
  commission: commissionOf(referral, portal.terms, today()),
})))
type Row = (typeof rows.value)[number]

const HEADERS = [
  { title: 'Customer', key: 'company', minWidth: '200px' },
  { title: 'Interested in', key: 'products', hideBelow: 'lg' as const },
  { title: 'Came from', key: 'via', hideBelow: 'lg' as const },
  { title: 'Stage', key: 'stage' },
  { title: 'Since', key: 'since', hideBelow: 'sm' as const },
  { title: 'Commission a month', key: 'commission', align: 'end' as const, hideBelow: 'md' as const },
]
const { visibleHeaders: fitting } = useResponsiveTableHeaders(HEADERS)
// Today's portal does not say what a referral earns.
const visibleHeaders = computed(() => fitting.value.filter((header) => !portal.todayOnly || header.key !== 'commission'))
const search = ref('')
const shown = computed(() => matchingRows(rows.value, [...HEADERS, { key: 'website' }], search.value))

const summary = computed(() => {
  if (!portal.referrals.length) return 'The customers you sent to Maropost, and how far each one has got'
  const customers = portal.referrals.filter(isCustomer).length
  const monthly = portal.statements[portal.statements.length - 1]!.commission
  return [
    `${portal.referrals.length} sent`,
    `${customers} ${customers === 1 ? 'became a customer' : 'became customers'}`,
    !portal.todayOnly && portal.customers > customers && `${portal.customers} active in all`,
    !portal.todayOnly && monthly && `${formatCurrency(monthly)} a month in commission`,
  ].filter(Boolean).join(' · ')
})
const exportRows = () => downloadCsv('maropost-referrals', shown.value, [
  { title: 'Customer', value: 'company' }, { title: 'Website', value: 'website' }, { title: 'Interested in', value: 'products' }, { title: 'Came from', value: 'via' }, { title: 'Stage', value: 'stage' }, { title: 'Since', value: 'since' },
  ...(portal.todayOnly ? [] : [{ title: 'Commission a month', value: (row: Row) => row.commission.toFixed(2) }]),
])

/* ── One referral: `?open=` ── */
const { shown: shownOne, drawer, open } = useOpenRecord((id) => portal.referrals.find((referral) => referral.id === id))
const steps = computed(() => (shownOne.value ? referralSteps(shownOne.value, calendarDay) : []))

/* ── Refer a customer ── */
const adding = ref(false)
const tried = ref(false)
const form = ref<ReferralForm>(blankReferral())
const problems = computed(() => (tried.value ? referralProblems(form.value, portal.referrals) : {}))
function openForm() {
  form.value = blankReferral()
  tried.value = false
  adding.value = true
}
useNewForm(() => { if (!portal.locked) openForm() })
function send() {
  tried.value = true
  if (Object.keys(problems.value).length || !maySend()) return
  tried.value = false
  const referral = portal.refer(form.value)
  adding.value = false
  tab.value = 'all'
  toast.success(`${referral.company} sent to Maropost.`, { action: { label: 'See it', onClick: () => void router.push({ name: 'PartnerReferrals', query: { open: referral.id } }) } })
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Referrals" :subtitle="summary">
      <template #actions>
        <v-btn v-if="portal.referrals.length" variant="outlined" prepend-icon="download" class="text-none" @click="exportRows">Export</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="user-plus" class="text-none" :disabled="portal.locked" @click="openForm">Refer a customer</v-btn>
      </template>
    </MpPageHeader>

    <div v-if="!portal.locked || portal.suspended || portal.referrals.length" class="pp-two">
      <v-card v-if="portal.suspended" flat border rounded="lg" class="mp-card-inset">
        <h2 class="mp-section-title mb-1">Your referral link</h2>
        <p class="text-body-2 mb-0">{{ LINK_WHILE_SUSPENDED }}</p>
      </v-card>
      <PartnerReferralLinks v-else-if="!portal.locked" :code="portal.code" :campaigns="portal.campaigns" :earns="portal.todayOnly ? undefined : earns" @add="portal.addCampaign" @remove="portal.removeCampaign" />
      <MpWidgetCard v-if="portal.referrals.length" title="How far they get" :subtitle="lost ? `${lost} did not go ahead` : undefined">
        <PartnerFunnel :steps="referralFunnel(portal.referrals)" first="All you sent" />
      </MpWidgetCard>
    </div>

    <MpFilterTabs v-if="portal.referrals.length" v-model="tab" :tabs="tabs" aria-label="Filter referrals by how far they are" />
    <v-card flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-if="portal.referrals.length" v-model:search="search" search-placeholder="Search referrals" />
      <v-data-table
        :key="tab"
        :headers="visibleHeaders"
        :items="shown"
        item-value="id"
        no-filter
        hover
        density="comfortable"
        :items-per-page="25"
        :hide-default-footer="shown.length <= 25"
        @click:row="(_: Event, { item }: { item: Row }) => open(item.id)"
      >
        <template #item.company="{ item }">
          <div>
            <button type="button" class="mp-link pp-open" @click.stop="open(item.id)">{{ item.company }}</button>
            <div class="text-caption text-medium-emphasis">{{ item.website }}</div>
          </div>
        </template>
        <template #item.products="{ item }"><span class="text-medium-emphasis">{{ item.products }}</span></template>
        <template #item.stage="{ item }"><MpStatusChip :status="item.stage" type="partner" size="sm" /></template>
        <template #item.since="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ calendarDay(item.since) }}</span></template>
        <template #item.commission="{ item }"><span class="pp-number">{{ item.commission ? formatCurrency(item.commission) : '—' }}</span></template>
        <template #no-data>
          <MpEmptyState
            v-if="!portal.referrals.length"
            icon="handshake"
            title="No referrals yet"
            description="Tell us who to talk to. You can follow each one here, and earn a commission when they become a customer."
            :action-label="portal.locked ? undefined : 'Refer a customer'"
            action-icon="user-plus"
            @action="openForm"
          />
          <MpEmptyState v-else icon="search" title="No referrals here" description="Try another tab or search." />
        </template>
      </v-data-table>
    </v-card>
    <p v-if="portal.referrals.length && !portal.todayOnly" class="text-caption text-medium-emphasis mb-0">{{ ratesNote(portal.company, portal.ownTerms, 'customers') }}</p>

    <MpDrawerWrapper v-model="drawer" :title="shownOne?.company ?? ''" :subtitle="shownOne ? `${shownOne.id} · ${shownOne.website}` : ''">
      <template v-if="shownOne">
        <PartnerSteps :steps="steps" />
        <v-divider />
        <dl class="mp-label-value mp-label-value--inline">
          <div><dt>Interested in</dt><dd>{{ shownOne.products.join(', ') || 'Not said yet' }}</dd></div>
          <div v-if="shownOne.via"><dt>Came from</dt><dd>{{ shownOne.via === LINK ? 'Your referral link' : `Your ${shownOne.via} link` }}</dd></div>
          <div><dt>Contact</dt><dd>{{ shownOne.contact }}<br>{{ shownOne.email }}</dd></div>
          <div v-if="commissionOf(shownOne, portal.terms, today()) && !portal.todayOnly"><dt>Your commission</dt><dd>{{ formatCurrency(commissionOf(shownOne, portal.terms, today())) }} a month</dd></div>
          <div v-if="shownOne.note"><dt>{{ shownOne.via ? 'What they said' : 'Your note' }}</dt><dd>{{ shownOne.note }}</dd></div>
        </dl>
      </template>
    </MpDrawerWrapper>

    <PartnerFormDrawer v-model="adding" :typed="JSON.stringify(form) !== JSON.stringify(blankReferral())" title="Refer a customer" subtitle="Maropost’s sales team contacts them, and you follow it here">
      <MpFormGrid>
        <MpFormSection title="The company" />
        <v-text-field v-model="form.company" label="Company *" placeholder="Harbour Lane Books" :error-messages="problems.company" />
        <v-text-field v-model="form.website" label="Website *" placeholder="harbourlanebooks.com" :error-messages="problems.website" />
        <v-select v-model="form.products" label="Interested in *" :items="MAROPOST_PRODUCTS" multiple chips closable-chips placeholder="Choose" :error-messages="problems.products" />
        <MpFormSection title="Who to talk to" />
        <v-text-field v-model="form.contact" label="Name *" placeholder="Maya Osei" :error-messages="problems.contact" />
        <v-text-field v-model="form.email" label="Email *" type="email" placeholder="maya@harbourlanebooks.com" :error-messages="problems.email" />
        <v-textarea v-model="form.note" label="What should we know?" rows="3" placeholder="They want to move before spring" />
      </MpFormGrid>
      <template #footer="{ cancel }">
        <v-btn variant="text" class="text-none" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="send">Send referral</v-btn>
      </template>
    </PartnerFormDrawer>
  </div>
</template>

<style scoped lang="scss">
@use './portal';
</style>
