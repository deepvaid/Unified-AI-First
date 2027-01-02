<script setup lang="ts">
// Every partner with its tier, what it brings and what is next with it, who waits for Maropost on top. Each kind has a tab with its
// own figures; who applied has one too. A row opens the partner's page.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import AdminApplications from './AdminApplications.vue'
import AdminTurn from './AdminTurn.vue'
import { useQuickFilter } from '@/composables/useQuickFilter'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { storesWith } from '@/partners/apps'
import type { Statement } from '@/partners/earnings'
import { dueOf, monthsTo } from '@/partners/earnings'
import type { PartnerCompany } from '@/partners/model'
import { PARTNER_TIERS, PARTNER_TYPE_LABELS, isAgency, refersCustomers, sellsApps, senderOf, typesText } from '@/partners/model'
import { commissionText, percent, small, termsOf } from '@/partners/rates'
import { activeCustomers } from '@/partners/referrals'
import { changeText, customersPay, customersSent, totalsOf } from '@/partners/reports'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

const route = useRoute()
const router = useRouter()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()

/** An agency that is a Trusted Advisor too is among the agencies, as in what it earns. */
const KINDS: { key: string; label: string; holds: (company: PartnerCompany) => boolean }[] = [
  { key: 'all', label: 'All', holds: () => true },
  { key: 'app', label: `${PARTNER_TYPE_LABELS.app}s`, holds: sellsApps },
  { key: 'agency', label: `${PARTNER_TYPE_LABELS.agency}s`, holds: isAgency },
  { key: 'advisor', label: `${PARTNER_TYPE_LABELS.advisor}s`, holds: (company) => refersCustomers(company) && senderOf(company) === 'advisor' },
]
/** `?tab=applied` is who asked to become a partner. */
const tab = computed({
  get: () => String(route.query.tab ?? 'all'),
  set: (key) => void router.replace({ query: key === 'all' ? {} : { tab: key } }),
})
const inTab = (company: PartnerCompany, key: string) => KINDS.find((kind) => kind.key === key)?.holds(company) ?? true
const appliedCount = computed(() => admin.queues.find((queue) => queue.key === 'applied')!.count)
const tabs = computed(() => {
  const [all, ...kinds] = KINDS.map(({ key, label }) => ({ key, label, count: network.companies.filter((company) => inTab(company, key)).length }))
  return [all!, { key: 'applied', label: 'Applied', count: appliedCount.value }, ...kinds]
})

const count = (value: number, one: string) => `${value.toLocaleString('en-US')} ${one}${value === 1 ? '' : 's'}`
const all = computed(() => admin.accounts.map(({ company, statements }) => {
  const record = network.recordOf(company.id)
  const money = totalsOf(statements)
  const [before, now] = statements.slice(-2) as [Statement, Statement]
  // Out of the store while it is suspended, and still the partner's.
  const live = record.apps.filter((app) => app.status === 'Live')
  const installs = live.reduce((total, app) => total + storesWith(app), 0)
  const customers = activeCustomers(record)
  const turn = admin.turnOfPartner(company, statements)
  return {
    id: company.id, company, name: company.name, types: typesText(company), tier: PARTNER_TIERS.indexOf(company.tier), turn, next: turn.text,
    brings: [live.length && `${count(live.length, company.suspended ? 'app' : 'live app')}, ${count(installs, 'install')}`, customers && count(customers, 'customer')].filter(Boolean).join(', ') || 'Nothing yet',
    own: !!network.ownIn(company.id), live: live.length, installs, customers, money, earned: money.total, sales: money.sales, commission: money.commission, pays: customersPay(record),
    month: now.sales, change: now.sales || before.sales ? changeText(now.sales, before.sales, before.month.short) : '', due: dueOf(statements),
    // To search by.
    says: [company.suspended && 'Suspended', network.ownIn(company.id) && 'Own terms', ...admin.workFor(company.id).flatMap((one) => [one.title, one.next])].filter(Boolean).join('. '),
    apps: record.apps.map((app) => app.name).join(' '), people: record.team.map((one) => one.name).join(' '),
  }
}))
type Row = (typeof all.value)[number]

/** What is compared: one amount every kind has, or the three figures of one kind. */
const FIGURES: Record<string, { title: string; key: string; align?: 'end'; sortable?: false; hideBelow?: 'sm' | 'md' | 'lg' }[]> = {
  all: [{ title: 'Brings us', key: 'brings', sortable: false, hideBelow: 'md' }, { title: 'Earned, 12 months', key: 'earned', align: 'end', hideBelow: 'sm' }],
  app: [{ title: 'Live apps', key: 'live', align: 'end', hideBelow: 'sm' }, { title: `Stores paid, ${new Date(network.now).toLocaleDateString('en-US', { month: 'long' })}`, key: 'month', align: 'end', hideBelow: 'md' }, { title: 'Stores paid, 12 months', key: 'sales', align: 'end', hideBelow: 'md' }],
  agency: [{ title: 'Customers', key: 'customers', align: 'end', hideBelow: 'sm' }, { title: 'They pay us a month', key: 'pays', align: 'end', hideBelow: 'md' }, { title: 'Commission, 12 months', key: 'commission', align: 'end', hideBelow: 'md' }],
}
const figures = computed(() => FIGURES[tab.value === 'advisor' ? 'agency' : tab.value] ?? FIGURES.all!)
/** On a phone the amount the rows are ordered by stands in the line under the name. */
const AMOUNTS: Record<string, string> = { all: 'earned', app: 'stores paid', agency: 'commission', advisor: 'commission' }
const amountLine = (row: Row) => (biggest(row) && !isVisible(figures.value[figures.value.length - 1]!.key) ? ` · ${AMOUNTS[tab.value] ?? 'earned'} ${formatCurrency(biggest(row))}` : '')
const biggest = (row: Row) => Number(row[figures.value[figures.value.length - 1]!.key as 'earned'])
const headers = computed(() => [
  { title: 'Partner', key: 'name', minWidth: '220px' },
  { title: 'Tier', key: 'tier', hideBelow: 'sm' as const },
  ...figures.value,
  { title: 'What is next', key: 'next', sortable: false, hideBelow: 'md' as const, minWidth: '180px' },
])
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
/** The amount stands under the name there: its heading goes along. */
const shownHeaders = computed(() => visibleHeaders.value.map((one) => (one.key === 'name' && !isVisible(figures.value[figures.value.length - 1]!.key) ? { ...one, title: 'Partner, amounts for 12 months' } : one)))
/** Who waits for Maropost first, the late ones on top, then who brings most. */
const rows = computed(() => all.value.filter(({ company }) => inTab(company, tab.value))
  .sort((a, b) => Number(a.turn.rank > 1) - Number(b.turn.rank > 1) || Number(!!b.turn.late) - Number(!!a.turn.late) || (a.turn.rank > 1 ? 0 : a.turn.rank - b.turn.rank) || biggest(b) - biggest(a) || a.name.localeCompare(b.name)))
const search = ref('')
const { chosen: tiers, kept, toolbar, clear } = useQuickFilter('Tier', rows, (row) => [row.company.tier], PARTNER_TIERS)
const shown = computed(() => matchingRows(kept.value, ['name', 'types', 'company.tier', 'next', 'says', 'apps', 'people'].map((key) => ({ key })), search.value))

/** Counted from the rows that wait, so that it says what the list shows. */
const summary = computed(() => {
  const applied = appliedCount.value
  const companies = `${applied} ${applied === 1 ? 'company' : 'companies'}`
  if (tab.value === 'applied') return applied ? `${companies} ${applied === 1 ? 'waits' : 'wait'} for an answer` : 'Companies that want to become a partner'
  const ours = rows.value.filter(({ turn }) => turn.rank === 0).length
  const wait = ours && `${ours} ${ours === 1 ? 'waits' : 'wait'} for you`
  const kind = KINDS.find(({ key }) => key === tab.value)?.label ?? 'partners'
  if (tab.value !== 'all') return [`${rows.value.length} ${tab.value === 'advisor' ? kind : small(kind)}`, wait].filter(Boolean).join(' · ')
  // The menu counts what is done on this page: who to answer or raise, and who applied.
  const here = admin.toAnswer.length + admin.toRaise.length
  return [`${rows.value.length} partners`, wait && `${wait}${here ? `, ${here} of them to answer or raise` : ''}`, applied && `${companies} applied`].filter(Boolean).join(' · ')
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
    { title: 'Customers pay us a month', value: (row) => row.pays.toFixed(2) },
    { title: 'Sent', value: (row) => customers(row).sent },
    { title: 'Won', value: (row) => customers(row).won },
    { title: 'Stores paid, 12 months', value: (row) => row.money.sales.toFixed(2) },
    { title: 'Our share, 12 months', value: (row) => row.money.share.toFixed(2) },
    { title: 'Commission, 12 months', value: (row) => row.money.commission.toFixed(2) },
    { title: 'Earned, 12 months', value: (row) => row.money.total.toFixed(2) },
    { title: `To pay out, up to ${monthsTo(network.now, 2)[0]!.label}`, value: (row) => row.due.toFixed(2) },
    { title: 'What is next', value: 'next' },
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
      <v-data-table :key="tab" :headers="shownHeaders" :items="shown" item-value="id" no-filter hover density="comfortable" :items-per-page="25" :hide-default-footer="shown.length <= 25" @click:row="(_: Event, { item }: { item: Row }) => router.push(pageOf(item.id))">
        <template #item.name="{ item }">
          <div class="d-flex align-center gap-3">
            <PartnerMark :look="item.company.look" size="sm" />
            <div class="min-width-0" :class="{ 'pp-breaks': !isVisible('next') }">
              <div class="partner-name">
                <RouterLink :to="pageOf(item.id)" class="mp-link" @click.stop>{{ item.name }}</RouterLink>
                <MpStatusChip v-if="item.company.suspended" status="Suspended" type="partner" size="sm" />
              </div>
              <div class="text-caption text-medium-emphasis">{{ isVisible('tier') ? '' : `${item.company.tier} · ` }}{{ isVisible(figures[0]!.key) ? item.types : item.brings }}{{ amountLine(item) }}</div>
              <AdminTurn v-if="!isVisible('next')" :turn="item.turn" />
            </div>
          </div>
        </template>
        <template #item.tier="{ item }">{{ item.company.tier }}<div v-if="item.own" class="text-caption text-medium-emphasis">Own terms</div></template>
        <template #item.brings="{ item }"><span class="text-medium-emphasis">{{ item.brings }}</span></template>
        <template #item.earned="{ item }"><span class="pp-number">{{ item.earned ? formatCurrency(item.earned) : '—' }}</span></template>
        <template #item.live="{ item }"><span class="pp-number">{{ item.live || '—' }}</span><div v-if="item.installs" class="text-caption text-medium-emphasis text-no-wrap">{{ count(item.installs, 'install') }}</div></template>
        <template #item.month="{ item }"><span class="pp-number">{{ item.month ? formatCurrency(item.month) : '—' }}</span><div v-if="item.change && !item.change.startsWith('As in')" class="text-caption text-medium-emphasis text-no-wrap">{{ item.change }}</div></template>
        <template #item.sales="{ item }"><span class="pp-number">{{ item.sales ? formatCurrency(item.sales) : '—' }}</span></template>
        <template #item.customers="{ item }"><span class="pp-number">{{ item.customers || '—' }}</span></template>
        <template #item.pays="{ item }"><span class="pp-number">{{ item.pays ? formatCurrency(item.pays) : '—' }}</span></template>
        <template #item.commission="{ item }"><span class="pp-number">{{ item.commission ? formatCurrency(item.commission) : '—' }}</span></template>
        <template #item.next="{ item }"><AdminTurn :turn="item.turn" /></template>
        <template #no-data><MpEmptyState icon="search" title="No partners here" description="Try another tab, filter or search." /></template>
      </v-data-table>
    </v-card>
    <p v-if="tab === 'advisor' && network.companies.some((company) => isAgency(company) && company.types.includes('advisor'))" class="text-caption text-medium-emphasis mb-0">A company that is an agency too is under {{ PARTNER_TYPE_LABELS.agency }}s, and earns as one.</p>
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
