<script setup lang="ts">
// Every partner with its tier, the customers it has and what came in over the last 12 months. A row opens the partner's
// page. Who waits for an answer stands first; who applied has a tab of its own.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import AdminApplications from './AdminApplications.vue'
import { useQuickFilter } from '@/composables/useQuickFilter'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { dueOf, monthsTo } from '@/partners/earnings'
import type { PartnerCompany, PartnerType } from '@/partners/model'
import { PARTNER_TIERS, PARTNER_TYPE_LABELS, refersCustomers, sellsApps, typesText } from '@/partners/model'
import { commissionText, percent, termsOf } from '@/partners/rates'
import { activeCustomers } from '@/partners/referrals'
import { customersSent, totalsOf } from '@/partners/reports'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

const route = useRoute()
const router = useRouter()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()

const TYPES: PartnerType[] = ['app', 'agency', 'advisor']
/** `?tab=applied` is who asked to become a partner. */
const tab = computed({
  get: () => String(route.query.tab ?? 'all'),
  set: (key) => void router.replace({ query: key === 'all' ? {} : { tab: key } }),
})
const inTab = (company: PartnerCompany, key: string) => key === 'all' || company.types.includes(key as PartnerType)
const appliedCount = computed(() => admin.queues.find((queue) => queue.key === 'applied')!.count)
const tabs = computed(() => [{ key: 'all', label: 'All' }, ...TYPES.map((type) => ({ key: type, label: `${PARTNER_TYPE_LABELS[type]}s` }))]
  .map((one) => ({ ...one, count: network.companies.filter((company) => inTab(company, one.key)).length }))
  .concat({ key: 'applied', label: 'Applied', count: appliedCount.value }))

/** Who says it is fixed, who asks for other terms, who is ready for the next tier, then the suspended ones. */
const WAITS = ['fixed', 'wish', 'ready', 'suspended', ''] as const
const all = computed(() => admin.accounts.map(({ company, statements }) => {
  const { id } = company
  const record = network.recordOf(id)
  const money = totalsOf(statements)
  const late = admin.lateText('answer', id)
  const answers = admin.toAnswer.some((one) => one.id === id)
  const fixed = answers && !!record.suspended?.told
  const line = admin.termsLine(company)
  const wish = line === 'Asks for other terms'
  const waits: (typeof WAITS)[number] = fixed ? 'fixed' : wish ? 'wish' : line.startsWith('Ready') ? 'ready' : company.suspended ? 'suspended' : ''
  return {
    id, company, name: company.name, types: typesText(company), tier: PARTNER_TIERS.indexOf(company.tier), waits,
    says: fixed ? ['Says it is fixed', late].filter(Boolean).join('. ') : '',
    line: wish && late ? `${line}. ${late}` : line,
    // To search by.
    place: company.suspended ? 'Suspended' : '',
    late: !!late,
    customers: activeCustomers(record), sales: money.sales, commission: money.commission, money, due: dueOf(statements),
  }
}).sort((a, b) => WAITS.indexOf(a.waits) - WAITS.indexOf(b.waits) || a.name.localeCompare(b.name)))
const rows = computed(() => all.value.filter(({ company }) => inTab(company, tab.value)))
type Row = (typeof rows.value)[number]

const HEADERS = [
  { title: 'Partner', key: 'name', minWidth: '220px' },
  { title: 'Tier', key: 'tier', width: '190px' },
  { title: 'Customers', key: 'customers', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Stores paid, 12 months', key: 'sales', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Commission, 12 months', key: 'commission', align: 'end' as const, hideBelow: 'md' as const },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const { chosen: tiers, kept, toolbar, clear } = useQuickFilter('Tier', rows, (row) => [row.company.tier], PARTNER_TIERS)
const shown = computed(() => matchingRows(kept.value, [...HEADERS, ...['types', 'company.tier', 'line', 'says', 'place'].map((key) => ({ key }))], search.value))

const summary = computed(() => {
  const applied = appliedCount.value
  if (tab.value === 'applied') return applied ? `${applied} ${applied === 1 ? 'company waits' : 'companies wait'} for an answer` : 'Companies that want to become a partner'
  const waiting = all.value.filter(({ waits }) => waits && waits !== 'suspended').length
  return [`${network.companies.length} partners`, waiting && `${waiting} ${waiting === 1 ? 'waits' : 'wait'} for us`].filter(Boolean).join(' · ')
})

const pageOf = (id: string) => ({ name: 'PartnerAdminPartner', params: { companyId: id } })
function download() {
  const terms = ({ company }: Row) => termsOf(company, network.ownIn(company.id))
  const customers = ({ id }: Row) => customersSent(network.recordOf(id).referrals)
  downloadCsv('maropost-partners', shown.value, [
    { title: 'Partner', value: 'name' },
    { title: 'Kind', value: 'types' },
    { title: 'Tier', value: (row) => row.company.tier },
    { title: 'Commission', value: (row) => (refersCustomers(row.company) ? commissionText(terms(row)) : '') },
    { title: 'Our share of app sales above $1 million', value: (row) => (sellsApps(row.company) ? percent(terms(row).share) : '') },
    { title: 'Own terms', value: (row) => (network.ownIn(row.id) ? 'yes' : '') },
    { title: 'Suspended', value: (row) => (row.company.suspended ? 'yes' : '') },
    { title: 'Live apps', value: (row) => network.recordOf(row.id).apps.filter((app) => app.status === 'Live').length },
    { title: 'Active customers', value: 'customers' },
    { title: 'Sent', value: (row) => customers(row).sent },
    { title: 'Won', value: (row) => customers(row).won },
    { title: 'Stores paid, 12 months', value: (row) => row.money.sales.toFixed(2) },
    { title: 'Our share, 12 months', value: (row) => row.money.share.toFixed(2) },
    { title: 'Commission, 12 months', value: (row) => row.money.commission.toFixed(2) },
    { title: 'Earned, 12 months', value: (row) => row.money.total.toFixed(2) },
    { title: `To pay out, up to ${monthsTo(network.now, 2)[0]!.label}`, value: (row) => row.due.toFixed(2) },
  ])
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Partners" :subtitle="summary">
      <template #actions>
        <v-btn v-if="tab === 'applied'" variant="outlined" append-icon="external-link" class="text-none" :to="{ name: 'PartnerApply' }">See the application form</v-btn>
        <v-btn v-else variant="outlined" prepend-icon="download" class="text-none" :disabled="!shown.length" @click="download">Download CSV</v-btn>
      </template>
      <template #tabs><MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Filter partners by type" /></template>
    </MpPageHeader>

    <AdminApplications v-if="tab === 'applied'" />
    <v-card v-else flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-model:search="search" v-model:quick-filter-value="tiers" v-bind="toolbar" search-placeholder="Search partners" :total-count="shown.length" @remove-filter="clear" @clear-filters="clear" />
      <v-data-table :key="tab" :headers="visibleHeaders" :items="shown" item-value="id" no-filter hover density="comfortable" :items-per-page="25" :hide-default-footer="shown.length <= 25" @click:row="(_: Event, { item }: { item: Row }) => router.push(pageOf(item.id))">
        <template #item.name="{ item }">
          <div class="d-flex align-center gap-3">
            <!-- Not on a phone, where the names need its room. -->
            <PartnerMark :look="item.company.look" size="sm" class="d-none d-sm-flex justify-center" />
            <div class="min-width-0" :class="{ 'pp-breaks': !isVisible('customers') }">
              <div class="partner-name">
                <RouterLink :to="pageOf(item.id)" class="mp-link" @click.stop>{{ item.name }}</RouterLink>
                <MpStatusChip v-if="item.company.suspended" status="Suspended" type="partner" size="sm" />
              </div>
              <div class="text-caption" :class="item.says && item.late ? 'is-late' : 'text-medium-emphasis'">{{ item.says || item.types }}</div>
            </div>
          </div>
        </template>
        <template #item.tier="{ item }">
          {{ item.company.tier }}
          <div v-if="item.line" class="text-caption" :class="item.waits === 'wish' && item.late ? 'is-late' : 'text-medium-emphasis'">{{ item.line }}</div>
        </template>
        <template #item.customers="{ item }"><span class="pp-number">{{ item.customers || '—' }}</span></template>
        <template #item.sales="{ item }"><span class="pp-number">{{ item.sales ? formatCurrency(item.sales) : '—' }}</span></template>
        <template #item.commission="{ item }"><span class="pp-number">{{ item.commission ? formatCurrency(item.commission) : '—' }}</span></template>
        <template #no-data><MpEmptyState icon="search" title="No partners here" description="Try another tab, filter or search." /></template>
      </v-data-table>
    </v-card>
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

.partner-name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-space-8);
}
</style>
