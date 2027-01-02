<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useToast } from '@/composables/useToast'
import { useRbacStore } from '@/stores/useRbac'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
import { companyStatus, companyWaiting } from '@/b2b/companies'
import { taxStanding } from '@/b2b/tax'
import type { Company } from '@/b2b/companies'
import { placedOn } from '@/storefront/shopperOrders'
import { inControlCell } from '@/utils/rowClick'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'

/**
 * Commerce › B2B › Companies: the businesses a store approved for a business account,
 * one row each, with how many buyers each has. A company is made by approving an
 * application (Business Applications) or by importing a file (CompanyImport.vue), never
 * here, so the page has no Create button; a rejected application makes none. The rules are in src/b2b/companies.ts.
 */
const route = useRoute()
const router = useRouter()
const trade = useTradeAccountsStore()
const salesChannels = useSalesChannelsStore()
const team = useTradeTeamStore()
const rbac = useRbacStore()
const toast = useToast()

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})
const applicationsRoute = computed(() => ({ name: 'WholesaleApplications', params: { accountId: accountId.value } }))

const storeName = (channelId: string): string => salesChannels.channels.find((channel) => channel.id === channelId)?.name ?? 'A store that was deleted'

interface Row {
  id: string
  company: Company
  name: string
  taxId: string
  store: string
  group: string
  /** Buyers who still have trade access. */
  buyers: number
  /** The admin who manages all locations. */
  adminName: string
  /** Open applications that look to be from this company. */
  waiting: number
  /** Whether it pays its store's tax; '' where the store charges none. */
  tax: string
  /** Who of the team looks after it. */
  sales: string
  createdAt: string
  status: string
}

const TAX = { exempt: 'No tax', check: 'Certificate to check', pays: 'Pays tax' } as const
const taxOf = (company: Company): string =>
  (salesChannels.channels.find(({ id }) => id === company.channelId)?.webStore?.tax ? TAX[taxStanding(trade.certificatesOf(company), trade.taxDecisionFor(company))] : '')

const { tradeApplications, tradeCompanies } = useAccountRecords(accountId)
const allRows = computed<Row[]>(() => tradeCompanies.value.map((company) => {
  const buyers = trade.members(company)
  return {
    id: company.id,
    company,
    name: company.name,
    taxId: company.taxId,
    store: storeName(company.channelId),
    group: company.customerGroup,
    buyers: buyers.length,
    adminName: trade.adminFor(company)?.name ?? 'Admin required',
    waiting: companyWaiting(company, trade.applications).length,
    tax: taxOf(company),
    sales: team.salespersonOf(company)?.name ?? '',
    createdAt: company.createdAt,
    status: companyStatus(company, trade.applications, trade.buyers),
  }
}))

/* ── Who looks after them ── */
const selected = ref<string[]>([])
const assigning = ref(false)
const person = ref<string | null>(null)
const people = computed(() => rbac.users.filter(({ status }) => status === 'active').map(({ id, name }) => ({ id, name })))
function assign() {
  const chosen = people.value.find(({ id }) => id === person.value) ?? null
  team.assign(tradeCompanies.value.filter(({ id }) => selected.value.includes(id)), chosen)
  toast.success(`${chosen?.name ?? 'Nobody'} looks after ${selected.value.length} ${selected.value.length === 1 ? 'company' : 'companies'}`)
  selected.value = []
  assigning.value = false
}

const waitingCount = computed(() => tradeApplications.value.filter((app) => app.status === 'Pending').length)

// ── Tabs ─────────────────────────────────────────────────────────────
const activeTab = ref<string>('all')
const mine = (row: Row) => team.salespersonOf(row.company)?.id === rbac.currentUserId
const tabs = computed(() => [
  { label: 'All', key: 'all', count: allRows.value.length },
  { label: 'Mine', key: 'mine', count: allRows.value.filter(mine).length },
  ...(['Active', 'Inactive'] as const).map((status) => ({ label: status, key: status, count: allRows.value.filter((row) => row.status === status).length })),
])

// ── Search and the store filter ──────────────────────────────────────
const search = ref('')
const storeFilter = ref<string[]>([])
const storeOptions = computed(() => [...new Set(tradeCompanies.value.map((company) => company.channelId))].map((id) => ({ label: storeName(id), value: id })))
// Worth a filter only when more than one store has companies.
const storeQuickFilter = computed(() =>
  storeOptions.value.length > 1 ? { key: 'store', label: 'Store', icon: 'store', options: storeOptions.value } : undefined)
const activeFilters = computed(() =>
  storeFilter.value.length ? [{ key: 'store', label: `Store: ${storeFilter.value.map(storeName).join(', ')}` }] : [])

const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return allRows.value.filter((row) =>
    (activeTab.value === 'all' || (activeTab.value === 'mine' ? mine(row) : row.status === activeTab.value))
    && (!storeFilter.value.length || storeFilter.value.includes(row.company.channelId))
    && (!q || [row.name, row.company.legalName, row.taxId, row.adminName, row.sales, ...trade.members(row.company).map(b => b.name + ' ' + b.email)].some((text) => text.toLowerCase().includes(q))))
})
const searching = computed(() => !!search.value.trim() || storeFilter.value.length > 0)

// ── Table ────────────────────────────────────────────────────────────
const headers = [
  { title: 'Company', key: 'name', sortable: true },
  { title: 'Tax ID', key: 'taxId', sortable: false, hideBelow: 'lg' as const },
  { title: 'Store', key: 'store', sortable: true, hideBelow: 'md' as const },
  { title: 'Customer group', key: 'group', sortable: true, hideBelow: 'md' as const },
  { title: 'Buyers', key: 'buyers', sortable: true, align: 'end' as const },
  { title: 'Tax', key: 'tax', sortable: true, hideBelow: 'md' as const },
  { title: 'Salesperson', key: 'sales', sortable: true, hideBelow: 'lg' as const },
  { title: 'Approved', key: 'createdAt', sortable: true, hideBelow: 'lg' as const },
  { title: 'Status', key: 'status', sortable: true },
]
const hiddenColumns = ref<string[]>([])
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers, hiddenColumns)
/** Store, customer group and tax, read under the name where their columns have no room. One turned off by hand stays off. */
const foldedLine = (row: Row) => (['store', 'group', 'tax', 'sales'] as const)
  .filter((key) => !isVisible(key) && !hiddenColumns.value.includes(key)).map((key) => row[key]).filter(Boolean).join(' · ')

function detailRoute(row: Row) {
  return { name: 'CompanyDetail', params: { accountId: accountId.value, id: row.id } }
}
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      title="Companies"
      subtitle="The businesses you approved for a business account, each with its buyers. Approving an application adds one, and so does importing a file."
    >
      <template #actions>
        <v-btn variant="outlined" prepend-icon="upload" :to="{ name: 'CompanyImport', params: { accountId } }">Import companies</v-btn>
      </template>
      <template #tabs>
        <MpFilterTabs v-model="activeTab" :tabs="tabs" aria-label="Filter companies by status" />
      </template>
    </MpPageHeader>

    <MpAlert v-if="waitingCount" tone="info" live="off">
      {{ waitingCount }} {{ waitingCount === 1 ? 'application is' : 'applications are' }} waiting for a decision.
      <template #actions>
        <v-btn variant="text" class="text-none" :to="applicationsRoute">Review applications</v-btn>
      </template>
    </MpAlert>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:search="search"
        v-model:hidden-columns="hiddenColumns"
        v-model:quick-filter-value="storeFilter"
        :quick-filter="storeQuickFilter"
        :headers="headers"
        :active-filters="activeFilters"
        :total-count="rows.length"
        title="Companies"
        search-placeholder="Search by company, tax ID or buyer"
        @remove-filter="storeFilter = []"
        @clear-filters="storeFilter = []"
      />

      <v-data-table
        v-model="selected"
        :headers="visibleHeaders"
        :items="rows"
        item-value="id"
        show-select
        hover
        density="comfortable"
        :items-per-page="15"
        fixed-header
        class="flex-grow-1"
        @click:row="(event: Event, row: { item: Row }) => { if (!inControlCell(event)) router.push(detailRoute(row.item)) }"
      >
        <template #header.data-table-select="{ allSelected, selectAll, someSelected }">
          <v-checkbox-btn
            :model-value="allSelected"
            :indeterminate="someSelected && !allSelected"
            :aria-checked="undefined"
            aria-label="Select all companies"
            @update:model-value="selectAll(!allSelected)"
          />
        </template>
        <template #item.data-table-select="{ internalItem, isSelected, toggleSelect }">
          <v-checkbox-btn
            :model-value="isSelected(internalItem)"
            :aria-label="`Select ${internalItem.raw.name}`"
            @update:model-value="toggleSelect(internalItem)"
          />
        </template>
        <template #item.name="{ item }">
          <div class="py-2">
            <RouterLink :to="detailRoute(item)" class="mp-link text-body-2 font-weight-medium" @click.stop>{{ item.name }}</RouterLink>
            <div class="text-caption text-medium-emphasis">
              <span v-if="item.company.parentId" class="d-block">Part of {{ trade.companyById(item.company.parentId)?.name }}</span>{{ item.adminName }}<template v-if="item.waiting">. {{ item.waiting }} waiting to join</template>
            </div>
            <!-- Dropped columns fold in here rather than disappearing. -->
            <div v-if="foldedLine(item)" class="text-caption text-medium-emphasis">{{ foldedLine(item) }}</div>
          </div>
        </template>
        <template #item.taxId="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ item.taxId || '—' }}</span>
        </template>
        <template #item.store="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ item.store }}</span>
        </template>
        <template #item.group="{ item }">
          <span class="text-body-2 text-no-wrap">{{ item.group }}</span>
        </template>
        <template #item.buyers="{ item }">
          <span class="text-body-2">{{ item.buyers }}</span>
        </template>
        <template #item.tax="{ item }">
          <span class="text-body-2 text-no-wrap" :class="item.tax === TAX.check ? 'font-weight-medium' : 'text-medium-emphasis'">{{ item.tax || '—' }}</span>
        </template>
        <template #item.sales="{ item }"><span class="text-body-2 text-no-wrap">{{ item.sales || '—' }}</span></template>
        <template #item.createdAt="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ placedOn(item.createdAt) }}</span>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" size="sm" />
        </template>

        <template #no-data>
          <MpEmptyState
            v-if="!allRows.length"
            emphasis="prominent"
            illustration="empty-contacts"
            title="No companies yet"
            description="A business becomes a company here when you approve its business account application."
            action-label="Review applications"
            action-icon="arrow-right"
            @action="router.push(applicationsRoute)"
          />
          <MpEmptyState
            v-else-if="searching"
            icon="search-x"
            title="No companies match"
            description="Try a different search term, another store or another status."
          />
          <MpEmptyState
            v-else
            icon="building-2"
            :title="activeTab === 'mine' ? 'You look after no company yet' : `No ${activeTab.toLowerCase()} companies`"
            :description="activeTab === 'mine' ? 'Tick companies in the list, and choose “Assign salesperson”.' : activeTab === 'Inactive' ? 'A company is inactive once none of its buyers has trade access.' : 'Companies with a buyer who has trade access appear here.'"
          />
        </template>
      </v-data-table>
    </v-card>
    <MpFloatingBulkBar :count="selected.length" :total="rows.length" @clear="selected = []">
      <v-btn variant="text" size="small" prepend-icon="user-check" @click="person = null; assigning = true">Assign salesperson</v-btn>
    </MpFloatingBulkBar>
    <MpDialog v-model="assigning" size="sm" title="Assign a salesperson" :subtitle="`For ${selected.length} ${selected.length === 1 ? 'company' : 'companies'}. Their locations follow.`">
      <v-select v-model="person" :items="people" item-title="name" item-value="id" label="Salesperson" placeholder="Nobody" clearable hint="The company sees the name in the store." persistent-hint />
      <template #footer><v-btn variant="text" @click="assigning = false">Cancel</v-btn><v-btn color="primary" variant="flat" @click="assign">Assign</v-btn></template>
    </MpDialog>
  </div>
</template>
