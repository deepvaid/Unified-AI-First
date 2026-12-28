<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { REJECT_REASONS, allowedActions, applicantName, applicationNumber, businessName, daysWaiting, isOpen, statusLabel } from '@/b2b/applications'
import type { TradeApplication } from '@/b2b/applications'
import { localDateKey } from '@/maropay/model'
import { placedOn } from '@/storefront/shopperOrders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { selectedWith } from '@/utils/matchingCount'
import { inControlCell } from '@/utils/rowClick'

/**
 * Commerce › B2B › Business Applications: the businesses that applied for a business
 * account on a store's storefront, one row each. Pending comes first because it is
 * what waits on the team. Approving gives the buyer a customer group, and a price
 * list that targets the group gives them their prices. It also starts a company;
 * an application that looks to be from a company the store already has says so,
 * and is approved on its own page, where the reviewer chooses. The rules are in src/b2b/.
 */
const route = useRoute()
const router = useRouter()
const toast = useToast()
const trade = useTradeAccountsStore()
const salesChannels = useSalesChannelsStore()

const accountId = computed(() => {
  const value = route.params.accountId
  return (Array.isArray(value) ? value[0] : value) ?? '2000290'
})

const storeName = (channelId: string): string => salesChannels.channels.find((channel) => channel.id === channelId)?.name ?? 'A store that was deleted'

interface Row {
  id: string
  application: TradeApplication
  /** "TA-1004". */
  number: string
  /** While it waits: the company on its store that it looks to be from. */
  matches: string
  applicant: string
  email: string
  business: string
  taxId: string
  store: string
  submittedAt: string
  status: string
  reviewer: string
  /** Days waiting; null once nobody waits on it. */
  age: number | null
}

const today = localDateKey(Date.now())
const { tradeApplications } = useAccountRecords(accountId)
const allRows = computed<Row[]>(() => tradeApplications.value.map((application) => ({
  id: application.id,
  application,
  number: applicationNumber(application),
  matches: (isOpen(application) && trade.companyMatching(application)?.company.name) || '',
  applicant: applicantName(application),
  email: application.applicant.email,
  business: businessName(application),
  taxId: application.business.taxId,
  store: storeName(application.channelId),
  submittedAt: application.submittedAt,
  status: statusLabel(application),
  // Whoever has it now, else whoever decided it.
  reviewer: application.reviewer ?? application.decision?.by ?? '',
  age: daysWaiting(application, today),
})))

// ── Tabs ─────────────────────────────────────────────────────────────
// A revoked approval stays under Approved, where its chip says Revoked.
const TABS = ['Pending', 'Approved', 'Rejected', 'Withdrawn'] as const
const activeTab = ref<string>('Pending')
// A link can open a tab (?tab=Rejected), as Da Vinci's does. The address is tidied, so that the same link works again.
watch(() => route.query.tab, (tab) => {
  const status = TABS.find((entry) => entry === tab)
  if (!status) return
  activeTab.value = status
  const { tab: _tab, ...query } = route.query
  void router.replace({ query })
}, { immediate: true })
const tabs = computed(() => [
  ...TABS.map((status) => ({ label: status, key: status, count: allRows.value.filter((row) => row.application.status === status).length })),
  { label: 'All', key: 'all', count: allRows.value.length },
])

// ── Search and the store filter ──────────────────────────────────────
const search = ref('')
const storeFilter = ref<string[]>([])
const storeOptions = computed(() =>
  [...new Set(tradeApplications.value.map((application) => application.channelId))].map((id) => ({ label: storeName(id), value: id })))
// Worth a filter only when more than one store has applications.
const storeQuickFilter = computed(() =>
  storeOptions.value.length > 1 ? { key: 'store', label: 'Store', icon: 'store', options: storeOptions.value } : undefined)
const activeFilters = computed(() =>
  storeFilter.value.length ? [{ key: 'store', label: `Store: ${storeFilter.value.map(storeName).join(', ')}` }] : [])

const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return allRows.value.filter((row) =>
    (activeTab.value === 'all' || row.application.status === activeTab.value)
    && (!storeFilter.value.length || storeFilter.value.includes(row.application.channelId))
    && (!q || [row.applicant, row.email, row.business, row.application.business.legalName, row.taxId, row.number].some((text) => text.toLowerCase().includes(q))))
})
const searching = computed(() => !!search.value.trim() || storeFilter.value.length > 0)

// ── Table ────────────────────────────────────────────────────────────
const headers = [
  { title: 'Applicant', key: 'applicant', sortable: true },
  { title: 'Business', key: 'business', sortable: true, hideBelow: 'sm' as const },
  { title: 'Tax ID', key: 'taxId', sortable: false, hideBelow: 'lg' as const },
  { title: 'Store', key: 'store', sortable: true, hideBelow: 'lg' as const },
  { title: 'Submitted', key: 'submittedAt', sortable: true, hideBelow: 'md' as const },
  { title: 'Status', key: 'status', sortable: true, hideBelow: 'sm' as const },
  { title: 'Reviewer', key: 'reviewer', sortable: true, hideBelow: 'lg' as const },
  { title: 'Age', key: 'age', sortable: true, align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 48 },
]
const hiddenColumns = ref<string[]>([])
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers, hiddenColumns)

function detailRoute(row: Row) {
  return { name: 'WholesaleApplicationDetail', params: { accountId: accountId.value, id: row.id } }
}

function ageLabel(age: number | null): string {
  if (age === null) return '—'
  return age === 0 ? 'Today' : `${age} ${age === 1 ? 'day' : 'days'}`
}

// ── Approve and reject, one row or the selection ─────────────────────
const selected = ref<string[]>([])
const withAllShown = computed(() => selectedWith(selected.value, rows.value))
// A selection belongs to the tab it was made on.
watch(activeTab, () => { selected.value = [] })

const can = (application: TradeApplication, action: 'approve' | 'reject'): boolean => allowedActions(application, 'merchant').includes(action)
const count = (n: number): string => `${n} ${n === 1 ? 'application' : 'applications'}`
/** "2 applications approved." plus what was left alone, when something in the selection was already decided. */
function outcome(done: number, asked: number, verb: string): string {
  return `${count(done)} ${verb}.${asked > done ? ` ${asked - done} already decided, so left as ${asked - done === 1 ? 'it was' : 'they were'}.` : ''}`
}

/**
 * Approves each with the default customer group of the store it was sent to. One
 * that looks to be from a company the store already has is left for its own page:
 * whether the applicant joins that company is the reviewer's choice.
 */
function approve(asked: string[]): void {
  const matched = allRows.value.filter((row) => asked.includes(row.id) && row.matches && can(row.application, 'approve'))
  const ids = asked.filter((id) => !matched.some((row) => row.id === id))
  const left = matched.length
    ? ` ${matched.length === 1 ? `${matched[0]!.applicant} looks to be from ${matched[0]!.matches}: open that application to choose its company.` : `${matched.length} look to be from companies you already have: open each to choose its company.`}`
    : ''
  if (!ids.length) {
    toast.info(left.trim())
    selected.value = []
    return
  }
  const approved = ids.flatMap((id) => {
    const application = trade.applicationById(id)
    const group = application ? trade.settingsFor(application.channelId).defaultGroup : ''
    return application && trade.approve(id, { group }) ? [{ application, group }] : []
  })
  const [first] = approved
  if (!first) toast.info('Nothing to approve: these applications are already decided.')
  else if (ids.length === 1) toast.success(`${businessName(first.application)} is approved, in the ${first.group} customer group.${left}`)
  else toast.success(`${outcome(approved.length, ids.length, 'approved')}${left}`)
  selected.value = []
}

const rejectReasons: string[] = [...REJECT_REASONS]
const rejectDialog = ref(false)
const rejectIds = ref<string[]>([])
const rejectReason = ref<string | null>(null)
function askReject(ids: string[]): void {
  rejectIds.value = [...ids]
  rejectReason.value = null
  rejectDialog.value = true
}

function confirmReject(): void {
  const reason = rejectReason.value
  if (!reason) return
  const done = rejectIds.value.filter((id) => trade.reject(id, { reason, shareReason: false })).length
  if (done) toast.success(outcome(done, rejectIds.value.length, 'rejected'))
  else toast.info('Nothing to reject: these applications are already decided.')
  rejectDialog.value = false
  selected.value = []
}
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      title="Business Applications"
      subtitle="Businesses that applied for a business account on your stores. Approve one and its buyer sees trade prices."
    >
      <template #tabs>
        <MpFilterTabs v-model="activeTab" :tabs="tabs" aria-label="Filter applications by status" />
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:search="search"
        v-model:hidden-columns="hiddenColumns"
        v-model:quick-filter-value="storeFilter"
        :quick-filter="storeQuickFilter"
        :headers="headers"
        :active-filters="activeFilters"
        :total-count="rows.length"
        title="Applications"
        search-placeholder="Search by name, email, business, tax ID or number"
        @remove-filter="storeFilter = []"
        @clear-filters="storeFilter = []"
      />

      <v-data-table
        :key="activeTab"
        v-model="selected"
        :headers="visibleHeaders"
        :items="rows"
        item-value="id"
        show-select
        hover
        density="comfortable"
        :items-per-page="15"
        :sort-by="[{ key: 'submittedAt', order: 'desc' }]"
        fixed-header
        class="flex-grow-1"
        @click:row="(e: Event, row: { item: Row }) => { if (!inControlCell(e)) router.push(detailRoute(row.item)) }"
      >
        <!-- Labelled select boxes (WCAG W-04). aria-checked is dropped: Vuetify's "mixed" is invalid on a native checkbox. -->
        <template #header.data-table-select="{ allSelected, selectAll, someSelected }">
          <v-checkbox-btn
            :model-value="allSelected"
            :indeterminate="someSelected && !allSelected"
            :aria-checked="undefined"
            aria-label="Select all applications"
            @update:model-value="selectAll(!allSelected)"
          />
        </template>
        <template #item.data-table-select="{ internalItem, isSelected, toggleSelect }">
          <v-checkbox-btn
            :model-value="isSelected(internalItem)"
            :aria-label="`Select the application from ${internalItem.raw.business}`"
            @click.stop
            @update:model-value="toggleSelect(internalItem)"
          />
        </template>

        <template #item.applicant="{ item }">
          <div class="py-2">
            <RouterLink :to="detailRoute(item)" class="mp-link text-body-2 font-weight-medium" @click.stop>{{ item.applicant }}</RouterLink>
            <div class="text-caption text-medium-emphasis" :class="{ 'text-break': !isVisible('business') }">{{ item.email }}</div>
            <!-- A dropped Business column folds in here rather than disappearing. -->
            <div v-if="!isVisible('business')" class="text-caption text-medium-emphasis">{{ item.business }}</div>
            <!-- The company the store already has that this application looks to be from. -->
            <div v-if="item.matches" class="text-caption text-medium-emphasis"><v-icon size="12" class="me-1" aria-hidden="true">building-2</v-icon>Matches {{ item.matches }}</div>
            <div v-if="!isVisible('status') && !hiddenColumns.includes('status')" class="mt-1"><MpStatusChip :status="item.status" type="application" size="sm" /></div>
          </div>
        </template>
        <template #item.business="{ item }">
          <span class="text-body-2">{{ item.business }}</span>
        </template>
        <template #item.taxId="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ item.taxId || '—' }}</span>
        </template>
        <template #item.store="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ item.store }}</span>
        </template>
        <template #item.submittedAt="{ item }">
          <div class="text-body-2 text-medium-emphasis text-no-wrap">{{ placedOn(item.submittedAt) }}</div>
          <div class="text-caption text-medium-emphasis text-no-wrap">{{ item.number }}</div>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="application" size="sm" />
        </template>
        <template #item.reviewer="{ item }">
          <span class="text-body-2 text-no-wrap" :class="{ 'text-medium-emphasis': !item.reviewer }">{{ item.reviewer || 'Unassigned' }}</span>
        </template>
        <template #item.age="{ item }">
          <span class="text-body-2 text-no-wrap" :class="{ 'text-medium-emphasis': item.age === null }">{{ ageLabel(item.age) }}</span>
        </template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Application actions" :item-label="`${item.business}, ${item.applicant}`">
            <MpMenuItem icon="eye" title="Open" :to="detailRoute(item)" />
            <MpMenuItem v-if="can(item.application, 'approve') && !item.matches" icon="check" title="Approve" @click="approve([item.id])" />
            <MpMenuItem v-if="can(item.application, 'reject')" icon="x" title="Reject" @click="askReject([item.id])" />
          </MpRowActionsMenu>
        </template>

        <template #no-data>
          <MpEmptyState
            v-if="!allRows.length"
            emphasis="prominent"
            illustration="empty-contacts"
            title="No applications yet"
            description="When a business applies for a business account on one of your stores, its application appears here."
          />
          <MpEmptyState
            v-else-if="searching"
            icon="search-x"
            title="No applications match"
            description="Try a different search term, another store or another status."
          />
          <MpEmptyState
            v-else
            icon="inbox"
            :title="activeTab === 'Pending' ? 'Nothing is waiting on you' : `No ${activeTab.toLowerCase()} applications`"
            :description="activeTab === 'Pending' ? 'Every application has been looked at. New ones appear here.' : 'Applications with this status appear here.'"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpFloatingBulkBar :count="selected.length" :total="withAllShown.length" @clear="selected = []" @select-all="selected = withAllShown">
      <v-btn size="small" variant="flat" color="surface" rounded="lg" prepend-icon="check" class="text-none" @click="approve(selected)">Approve</v-btn>
      <v-btn size="small" variant="flat" color="surface" rounded="lg" prepend-icon="x" class="text-none" @click="askReject(selected)">Reject</v-btn>
    </MpFloatingBulkBar>

    <!-- One reason for every application being rejected. A note, or a reason the applicant reads, is given on the application's own page. -->
    <MpDialog v-model="rejectDialog" size="sm" :title="`Reject ${count(rejectIds.length)}?`">
      <v-select
        v-model="rejectReason"
        :items="rejectReasons"
        label="Reason *"
        placeholder="Choose a reason"
        hint="Kept on the application for your team. It is not shown to the applicant, who gets an email with the decision."
        persistent-hint
      />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="rejectDialog = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!rejectReason" @click="confirmReject">Reject</v-btn>
      </template>
    </MpDialog>
  </div>
</template>
