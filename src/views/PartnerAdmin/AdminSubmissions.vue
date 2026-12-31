<script setup lang="ts">
// The customers agencies and Trusted Advisors sent us: how many go on at each stage, and each one, moved on from
// its drawer. What a customer pays is set when it is won; the partner's commission is worked out from it.
import { computed, ref, watch } from 'vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFunnel from '@/components/partners/PartnerFunnel.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import { useOpenRecord } from '@/composables/useOpenRecord'
import { useQuickFilter } from '@/composables/useQuickFilter'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { RATES_NOTE, commissionOf } from '@/partners/earnings'
import { NEXT_STAGES, daysToWin, referralFunnel } from '@/partners/maropost'
import type { ReferralStage } from '@/partners/referrals'
import { LINK, isCustomer, stageDate } from '@/partners/referrals'
import { referralSteps } from '@/partners/steps'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

const toast = useToast()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()

const all = computed(() => network.referrals.map((one) => one.referral))
const funnel = computed(() => referralFunnel(all.value))
const usual = computed(() => daysToWin(all.value))
const lost = computed(() => all.value.filter((referral) => referral.stage === 'Not won').length)

const GROUPS: { key: string; label: string; stages?: ReferralStage[] }[] = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New', stages: ['Submitted'] },
  { key: 'talks', label: 'In talks', stages: ['In talks'] },
  { key: 'customers', label: 'Customers', stages: ['Won', 'Live'] },
  { key: 'lost', label: 'Not won', stages: ['Not won'] },
]
const inGroup = (stage: ReferralStage, key: string) => GROUPS.find((group) => group.key === key)?.stages?.includes(stage) ?? true
const tab = ref('all')
const tabs = computed(() => GROUPS.map(({ key, label }) => ({ key, label, count: all.value.filter((referral) => inGroup(referral.stage, key)).length })))
const rows = computed(() => network.referrals.filter(({ referral }) => inGroup(referral.stage, tab.value)).map(({ referral, company }) => ({
  id: referral.id,
  customer: referral.company,
  website: referral.website,
  partner: company.name,
  products: referral.products.join(', '),
  stage: referral.stage,
  since: stageDate(referral),
  monthly: isCustomer(referral) ? referral.monthly : 0,
})).sort((a, b) => b.since.localeCompare(a.since)))
type Row = (typeof rows.value)[number]

const HEADERS = [
  { title: 'Customer', key: 'customer', minWidth: '190px' },
  { title: 'Sent by', key: 'partner', hideBelow: 'sm' as const },
  { title: 'Interested in', key: 'products', hideBelow: 'lg' as const },
  { title: 'Stage', key: 'stage' },
  { title: 'Since', key: 'since', hideBelow: 'md' as const },
  { title: 'Pays a month', key: 'monthly', align: 'end' as const, hideBelow: 'md' as const },
]
const { visibleHeaders } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const { chosen: senders, kept, toolbar, clear } = useQuickFilter('Sent by', rows, (row) => [row.partner])
const shown = computed(() => matchingRows(kept.value, [...HEADERS, { key: 'website' }], search.value))

/* ── One submission: `?open=` ── */
const { record: opened, shown: one, drawer, open } = useOpenRecord((id) => network.referrals.find(({ referral }) => referral.id === id))

/** Winning a customer asks what it pays first. */
const winning = ref(false)
const monthly = ref<number | null>(null)
watch(() => [opened.value?.referral.id, opened.value?.referral.stage], () => {
  winning.value = false
  monthly.value = null
})
const next = computed(() => (opened.value ? NEXT_STAGES[opened.value.referral.stage] : []))
const forward = computed(() => next.value.find((stage) => stage !== 'Not won'))
const FORWARD: Partial<Record<ReferralStage, string>> = { 'In talks': 'Start talks', Won: 'Mark as won', Live: 'Mark as live' }
function move(stage: ReferralStage) {
  if (!opened.value) return
  if (stage === 'Won' && !winning.value) {
    winning.value = true
    return
  }
  const { company, referral } = opened.value
  admin.moveSubmission(company.id, referral.id, stage, Number(monthly.value) || 0)
  toast.success(`${referral.company}: ${stage.toLowerCase()}. ${company.name} sees it too.`)
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Customer submissions" :subtitle="`${all.length} customers sent · ${all.filter(isCustomer).length} signed with us`">
      <template #tabs><MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Filter submissions by stage" /></template>
    </MpPageHeader>

    <MpWidgetCard title="How far they get" :subtitle="`${usual === null ? 'No customer won yet' : `Usually ${usual} days from submitted to won`}${lost ? `, ${lost} not won` : ''}`">
      <PartnerFunnel :steps="funnel" first="All submissions" />
    </MpWidgetCard>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-model:search="search" v-model:quick-filter-value="senders" v-bind="toolbar" search-placeholder="Search submissions" :total-count="shown.length" @remove-filter="clear" @clear-filters="clear" />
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
        <template #item.customer="{ item }">
          <button type="button" class="mp-link pp-open" @click.stop="open(item.id)">{{ item.customer }}</button>
          <div class="text-caption text-medium-emphasis">{{ item.website }}</div>
        </template>
        <template #item.partner="{ item }">{{ item.partner }}</template>
        <template #item.products="{ item }"><span class="text-medium-emphasis">{{ item.products }}</span></template>
        <template #item.stage="{ item }"><MpStatusChip :status="item.stage" type="partner" size="sm" /></template>
        <template #item.since="{ item }"><span class="text-medium-emphasis text-no-wrap">{{ calendarDay(item.since) }}</span></template>
        <template #item.monthly="{ item }"><span class="pp-number">{{ item.monthly ? formatCurrency(item.monthly) : '—' }}</span></template>
        <template #no-data><MpEmptyState icon="search" title="No submissions here" description="Try another tab or search." /></template>
      </v-data-table>
    </v-card>

    <MpDrawerWrapper v-model="drawer" :title="one?.referral.company ?? ''" :subtitle="one ? `${one.referral.id} · Sent by ${one.company.name}` : ''">
      <template v-if="one">
        <PartnerSteps :steps="referralSteps(one.referral, calendarDay)" />
        <v-divider />
        <dl class="mp-label-value mp-label-value--inline">
          <div><dt>Website</dt><dd>{{ one.referral.website }}</dd></div>
          <div><dt>Interested in</dt><dd>{{ one.referral.products.join(', ') || 'Not said yet' }}</dd></div>
          <div><dt>Contact</dt><dd>{{ one.referral.contact }}<br>{{ one.referral.email }}</dd></div>
          <div><dt>Came from</dt><dd>{{ !one.referral.via ? 'The partner' : one.referral.via === LINK ? LINK : `Campaign ${one.referral.via}` }}</dd></div>
          <div v-if="one.referral.note"><dt>{{ one.referral.via ? 'What it said' : 'Partner’s note' }}</dt><dd>{{ one.referral.note }}</dd></div>
          <div v-if="isCustomer(one.referral)"><dt>Pays</dt><dd>{{ formatCurrency(one.referral.monthly) }} a month</dd></div>
          <div v-if="isCustomer(one.referral)"><dt>Commission</dt><dd>{{ formatCurrency(commissionOf(one.referral)) }} a month</dd></div>
        </dl>
        <p v-if="isCustomer(one.referral)" class="text-caption text-medium-emphasis mb-0">{{ RATES_NOTE }}</p>
        <v-text-field v-if="winning" v-model.number="monthly" type="number" min="1" prefix="$" label="What does the customer pay a month? *" hint="The partner’s commission is worked out from it" persistent-hint autofocus @keydown.enter="monthly && move('Won')" />
      </template>
      <template v-if="next.length" #footer>
        <v-btn v-if="next.includes('Not won')" variant="outlined" class="text-none" @click="move('Not won')">Not won</v-btn>
        <v-btn v-if="forward" color="primary" variant="flat" class="text-none" :disabled="winning && !(Number(monthly) > 0)" @click="move(forward)">{{ FORWARD[forward] }}</v-btn>
      </template>
    </MpDrawerWrapper>
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';
</style>
