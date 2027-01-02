<script setup lang="ts">
// The agency partners: the customers each brings, and its profile, the ones waiting for a decision first. A row opens the
// profile to read and decide on.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { changedParts, referralFunnel } from '@/partners/maropost'
import { PARTNER_TIERS } from '@/partners/model'
import type { AgencyEntry } from '@/partners/directory'
import { inDirectory, profileState } from '@/partners/profile'
import { commissionText } from '@/partners/rates'
import { activeCustomers } from '@/partners/referrals'
import { customersSent } from '@/partners/reports'
import { shownStatus } from '@/partners/suspension'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'
import { downloadCsv } from '@/utils/exportCsv'
import { matchingRows } from '@/utils/matchingCount'

const router = useRouter()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()

/** Merchants find it: of a suspended agency they see nothing. */
const listed = ({ profile, company }: AgencyEntry) => inDirectory(profile) && !company.suspended
const GROUPS: { key: string; label: string; holds: (entry: AgencyEntry) => boolean }[] = [
  { key: 'all', label: 'All', holds: () => true },
  { key: 'waiting', label: 'Waiting for us', holds: ({ profile }) => profile.status === 'Pending approval' },
  { key: 'agency', label: 'With the agency', holds: (entry) => entry.profile.status !== 'Pending approval' && !listed(entry) },
  { key: 'listed', label: 'In the directory', holds: listed },
]
const tab = ref('all')
const tabs = computed(() => GROUPS.map(({ key, label, holds }) => ({ key, label, count: admin.profiles.filter(holds).length })))
const rows = computed(() => admin.profiles.filter(GROUPS.find((group) => group.key === tab.value)!.holds).map(({ company, profile }) => {
  const record = network.recordOf(company.id)
  const { sent, won, share } = customersSent(record.referrals)
  return {
    id: company.id,
    company,
    name: company.name,
    tier: PARTNER_TIERS.indexOf(company.tier),
    terms: commissionText(admin.termsNow(company.id).terms),
    own: network.ownIn(company.id)?.commission !== undefined,
    customers: activeCustomers(record),
    record,
    sent,
    won,
    share,
    // To sort by: of two with the same share, the one that sent more comes first.
    rank: sent ? won / sent + sent / 1e6 : -1,
    status: shownStatus(profileState(profile, calendarDay).status, company.suspended),
    late: admin.lateText('profiles', company.id),
    news: profile.status === 'Pending approval' ? (profile.listed ? `Changed: ${changedParts(profile).join(', ').toLowerCase()}` : 'First version') : '',
  }
}))
type Row = (typeof rows.value)[number]

const HEADERS = [
  { title: 'Agency', key: 'name', minWidth: '220px' },
  { title: 'Tier', key: 'tier', hideBelow: 'sm' as const },
  { title: 'Customers', key: 'customers', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Won', key: 'rank', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Profile', key: 'status', sortable: false },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const shown = computed(() => matchingRows(rows.value, [{ key: 'name' }, { key: 'company.tier' }, { key: 'status' }], search.value))
/** On a phone, in place of the columns it has no room for. */
const inShort = ({ company, customers, sent, won }: Row) =>
  [company.tier, customers && `${customers} ${customers === 1 ? 'customer' : 'customers'}`, sent && `${won} of ${sent} won`].filter(Boolean).join(' · ')
const profileRoute = (id: string) => ({ name: 'PartnerAdminProfile', params: { companyId: id } })

function download() {
  const reached = (row: Row, stage: string) => referralFunnel(row.record.referrals).find((step) => step.stage === stage)!.count
  downloadCsv('maropost-agency-partners', shown.value, [
    { title: 'Agency', value: 'name' },
    { title: 'Tier', value: (row) => row.company.tier },
    { title: 'Commission', value: 'terms' },
    { title: 'Own terms', value: (row) => (row.own ? 'yes' : '') },
    { title: 'Active customers', value: 'customers' },
    { title: 'From before this portal', value: (row) => row.record.earlier?.customers ?? 0 },
    { title: 'Sent', value: 'sent' },
    { title: 'In talks', value: (row) => reached(row, 'In talks') },
    { title: 'Won', value: 'won' },
    { title: 'Live', value: (row) => reached(row, 'Live') },
    { title: 'Share won', value: (row) => (row.share === null ? '' : `${row.share}%`) },
    { title: 'Profile', value: 'status' },
  ])
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Agency partners" subtitle="The customers they bring, and the profile merchants read">
      <template #actions><v-btn variant="outlined" prepend-icon="download" class="text-none" :disabled="!shown.length" @click="download">Download CSV</v-btn></template>
      <template #tabs><MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Filter agencies by who has their profile" /></template>
    </MpPageHeader>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-model:search="search" search-placeholder="Search agencies" :total-count="shown.length" />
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
        @click:row="(_: Event, { item }: { item: Row }) => router.push(profileRoute(item.id))"
      >
        <template #item.name="{ item }">
          <div class="d-flex align-center gap-3">
            <!-- Not on a phone, where the names need its room. -->
            <PartnerMark :look="item.company.look" size="sm" class="d-none d-sm-flex justify-center" />
            <div class="min-width-0" :class="{ 'pp-breaks': !isVisible('tier') }">
              <RouterLink :to="profileRoute(item.id)" class="mp-link" @click.stop>{{ item.name }}</RouterLink>
              <div v-if="!isVisible('tier')" class="text-caption text-medium-emphasis">{{ inShort(item) }}</div>
            </div>
          </div>
        </template>
        <template #item.tier="{ item }">
          {{ item.company.tier }}
          <div class="text-caption text-medium-emphasis">{{ item.terms }}{{ item.own ? ', own terms' : '' }}</div>
        </template>
        <template #item.customers="{ item }"><span class="pp-number">{{ item.customers || '—' }}</span></template>
        <template #item.rank="{ item }">
          <span class="pp-number">{{ item.sent ? `${item.won} of ${item.sent}` : '—' }}</span>
          <div v-if="item.sent" class="text-caption text-medium-emphasis">{{ item.share }}%</div>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="partner" size="sm" />
          <div v-if="item.late || item.news" class="text-caption" :class="item.late ? 'is-late' : 'text-medium-emphasis'">{{ item.late || item.news }}</div>
        </template>
        <template #no-data>
          <MpEmptyState v-if="search" icon="search" title="No agencies here" description="Try another tab or search." />
          <MpEmptyState v-else icon="circle-check" title="Nothing here" description="No agency profile is at this stage." />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';
</style>
