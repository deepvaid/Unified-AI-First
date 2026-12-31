<script setup lang="ts">
// Referrals: the customers the partner sent to Maropost, how far each one has got and what it earns.
// The stage and its day are shown, never the deal's notes or price.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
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
import { useOpenRecord } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { RATES_NOTE, SAMPLE_RATES, commissionOf } from '@/partners/earnings'
import { referralFunnel } from '@/partners/maropost'
import { MAROPOST_PRODUCTS } from '@/partners/profile'
import type { Referral, ReferralForm } from '@/partners/referrals'
import { LINK, blankReferral, isCustomer, isOpen, referralProblems, stageDate } from '@/partners/referrals'
import { referralSteps } from '@/partners/steps'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const portal = usePartnerPortal()

const GROUPS: { key: string; label: string; holds: (referral: Referral) => boolean }[] = [
  { key: 'all', label: 'All', holds: () => true },
  { key: 'open', label: 'In progress', holds: isOpen },
  { key: 'customers', label: 'Customers', holds: isCustomer },
  { key: 'lost', label: 'Not won', holds: (referral) => referral.stage === 'Not won' },
]
const EARNS = `When they sign, you earn ${SAMPLE_RATES.commission * 100}% of what they pay, every month.`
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
  commission: commissionOf(referral),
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
// Home's button opens the form here. The address goes back to the list's own, so a reload does not open it again.
watch(() => route.query.new, (asked) => {
  if (!asked) return
  openForm()
  void router.replace({ query: {} })
}, { immediate: true })
function send() {
  tried.value = true
  if (Object.keys(problems.value).length) return
  const referral = portal.refer(form.value)
  adding.value = false
  tab.value = 'all'
  toast.success(`${referral.company} sent to Maropost.`, { action: { label: 'See it', onClick: () => open(referral.id) } })
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Referrals" subtitle="The customers you sent to Maropost, and how far each one has got">
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="user-plus" class="text-none" :disabled="portal.locked" @click="openForm">Refer a customer</v-btn>
      </template>
      <template #tabs><MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Filter referrals by how far they are" /></template>
    </MpPageHeader>

    <div v-if="!portal.locked" class="pp-two">
      <MpWidgetCard v-if="portal.referrals.length" title="How far they get" :subtitle="lost ? `${lost} did not go ahead` : undefined">
        <PartnerFunnel :steps="referralFunnel(portal.referrals)" first="All you sent" />
      </MpWidgetCard>
      <PartnerReferralLinks :code="portal.code" :campaigns="portal.campaigns" :earns="portal.todayOnly ? undefined : EARNS" @add="portal.addCampaign" @remove="portal.removeCampaign" />
    </div>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-if="portal.referrals.length" v-model:search="search" search-placeholder="Search referrals" :total-count="shown.length" />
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
    <p v-if="portal.referrals.length && !portal.todayOnly" class="text-caption text-medium-emphasis mb-0">{{ RATES_NOTE }}</p>

    <MpDrawerWrapper v-model="drawer" :title="shownOne?.company ?? ''" :subtitle="shownOne ? `${shownOne.id} · ${shownOne.website}` : ''">
      <template v-if="shownOne">
        <PartnerSteps :steps="steps" />
        <v-divider />
        <dl class="mp-label-value mp-label-value--inline">
          <div><dt>Interested in</dt><dd>{{ shownOne.products.join(', ') || 'Not said yet' }}</dd></div>
          <div v-if="shownOne.via"><dt>Came from</dt><dd>{{ shownOne.via === LINK ? 'Your referral link' : `Your ${shownOne.via} link` }}</dd></div>
          <div><dt>Contact</dt><dd>{{ shownOne.contact }}<br>{{ shownOne.email }}</dd></div>
          <div v-if="commissionOf(shownOne) && !portal.todayOnly"><dt>Your commission</dt><dd>{{ formatCurrency(commissionOf(shownOne)) }} a month</dd></div>
          <div v-if="shownOne.note"><dt>{{ shownOne.via ? 'What they said' : 'Your note' }}</dt><dd>{{ shownOne.note }}</dd></div>
        </dl>
      </template>
    </MpDrawerWrapper>

    <MpDrawerWrapper v-model="adding" title="Refer a customer" subtitle="Maropost’s sales team contacts them, and you follow it here">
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
      <template #footer>
        <v-btn variant="text" class="text-none" @click="adding = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="send">Send referral</v-btn>
      </template>
    </MpDrawerWrapper>
  </div>
</template>

<style scoped lang="scss">
@use './portal';
</style>
