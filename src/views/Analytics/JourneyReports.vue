<script setup lang="ts">
import { ref, computed } from 'vue'
import { journeySends, journeyTotals, type JourneySendRow, type JourneySendTotals } from '@/marketing/journeyReport'
import { formatRate } from '@/marketing/campaignRates'
import { useCampaignsStore } from '@/stores/useCampaigns'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { downloadCsv } from '@/utils/exportCsv'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { useToast } from '@/composables/useToast'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

const store = useCampaignsStore()
const toast = useToast()
const search = ref('')
const filterStatus = ref<string[]>([])

// The one filter this report has, so it lives in the toolbar as a pill rather
// than behind a drawer.
const filterStatusQuickFilter = {
  key: 'status',
  label: 'Status',
  options: (['Active', 'Paused', 'Draft']).map((v) => ({ label: v, value: v })),
}

const expanded = ref<string[]>([])

// The live report's columns. A journey's row is the sum of the emails it sends, which the row opens
// into (src/marketing/journeyReport.ts); the sends are the contacts at each email step of its flow.
const headers = [
  { title: 'Details', key: 'data-table-expand', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 48 },
  { title: 'Journey Name', key: 'name', sortable: true },
  { title: 'Status', key: 'status', hideBelow: 'md' as const },
  { title: 'Active Contacts', key: 'activeContacts', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Sent', key: 'sent', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Delivered', key: 'delivered', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Opens', key: 'opens', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Clicks', key: 'clicks', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Bounces', key: 'bounces', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Total Revenue', key: 'revenue', align: 'end' as const },
]

// Name + revenue always show; supporting columns drop out
// progressively so the table never side-scrolls on a phone. A send's row draws the same columns.
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const { loading } = useInitialLoad()

const COUNT_KEYS = ['sent', 'delivered', 'opens', 'clicks', 'bounces'] as const

function sendCell(send: JourneySendRow, key: string): string {
  if (key === 'revenue') return formatCurrency(send.revenue)
  const count = COUNT_KEYS.find((k) => k === key)
  return count ? send[count].toLocaleString('en-US') : ''
}

// Each rate stands under the count it is worked out from, on the base every campaign page uses: delivered
// out of sent, opens and clicks out of delivered (src/marketing/campaignRates.ts). Columns sort by the count.
const RATE_BASE = { delivered: 'sent', opens: 'delivered', clicks: 'delivered' } as const
function rate(row: JourneySendTotals, key: string): string {
  const of = RATE_BASE[key as keyof typeof RATE_BASE]
  return of && row[of] > 0 ? formatRate((row[key as keyof typeof RATE_BASE] / row[of]) * 100) : ''
}
/** On a phone, where the Opens and Clicks columns are gone, both rates stand under the name. */
const foldedRates = (row: JourneySendTotals) => (row.sent > 0 && !isVisible('opens') ? `${rate(row, 'opens')}\u00a0opened · ${rate(row, 'clicks')}\u00a0clicked` : '')

const activeFilterEntries = computed(() => {
  const filters: Array<{ key: string; label: string }> = []
  if (filterStatus.value.length > 0) filters.push({ key: 'status', label: `Status: ${filterStatus.value.join(', ')}` })
  return filters
})

function removeFilter(_key: string) {
  filterStatus.value = []
}

function clearAllFilters() {
  filterStatus.value = []
}

// A journey's figures are its totals since it started, with no dates, so there is no range to choose.
const empty = computed(() => !store.journeys.length)
const filteredJourneys = computed(() =>
  store.journeys
    .filter(j => filterStatus.value.length === 0 || filterStatus.value.includes(j.status))
    .map((j) => {
      const sends = journeySends(store.getFlow(j.id) ?? [], j.revenue)
      // Contacts still progressing through the journey (enrolled minus completed).
      return { id: j.id, name: j.name, status: j.status, activeContacts: j.enrolled - j.completed, sends, ...journeyTotals(sends) }
    }),
)

/** The rows the search leaves: what is counted and exported. */
const shownRows = computed(() => matchingRows(filteredJourneys.value, headers, search.value))

function exportCsv() {
  downloadCsv('journey-reports', shownRows.value, [
    { title: 'Journey Name', value: 'name' },
    { title: 'Status', value: 'status' },
    { title: 'Active Contacts', value: 'activeContacts' },
    { title: 'Sent', value: 'sent' },
    { title: 'Delivered', value: 'delivered' },
    { title: 'Opens', value: 'opens' },
    { title: 'Clicks', value: 'clicks' },
    { title: 'Bounces', value: 'bounces' },
    { title: 'Total Revenue', value: 'revenue' },
    { title: 'Delivery Rate', value: (j) => rate(j, 'delivered') },
    { title: 'Open Rate', value: (j) => rate(j, 'opens') },
    { title: 'Click Rate', value: (j) => rate(j, 'clicks') },
  ])
  toast.success(`Exported ${shownRows.value.length} row${shownRows.value.length === 1 ? '' : 's'}`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Journey Reports"
      :subtitle="empty ? undefined : `${store.journeys.length} ${store.journeys.length === 1 ? 'journey' : 'journeys'}. Open and click rates are out of the emails delivered.`"
    >
      <template v-if="!empty" #actions>
        <v-btn variant="flat" prepend-icon="download" class="text-none" color="surface" @click="exportCsv">Export CSV</v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="!empty"
        v-model:quick-filter-value="filterStatus"
        :quick-filter="filterStatusQuickFilter"
        v-model:search="search"
        title="All Journeys · All time"
        :active-filters="activeFilterEntries"
        :total-count="shownRows.length"
        @remove-filter="removeFilter"
        @clear-filters="clearAllFilters"
      />
      <MpTableSkeleton v-if="loading" :rows="7" :columns="6" />
      <MpEmptyState
        v-else-if="empty"
        emphasis="prominent"
        illustration="empty-reports"
        title="No journeys yet"
        description="Each journey is listed here with what its emails sent and earned."
        action-label="New journey"
        action-icon="plus"
        @action="$router.push({ name: 'CreateJourney', params: $route.params })"
      />

      <v-data-table
        v-else
        v-model:expanded="expanded"
        :headers="visibleHeaders"
        :items="shownRows"
        :search="search"
        no-filter
        item-value="id"
        show-expand
        hover
        density="comfortable"
        :items-per-page="15"
        fixed-header
        class="flex-grow-1"
      >
        <template #item.data-table-expand="{ item, isExpanded, toggleExpand, internalItem }">
          <v-btn
            :icon="isExpanded(internalItem) ? 'chevron-down' : 'chevron-right'"
            variant="text"
            size="small"
            :aria-label="isExpanded(internalItem) ? `Hide the emails of ${item.name}` : `Show the emails of ${item.name}`"
            :aria-expanded="isExpanded(internalItem) ? 'true' : 'false'"
            @click="toggleExpand(internalItem)"
          />
        </template>
        <template v-slot:item.name="{ item }">
          <span class="font-weight-medium" :class="{ 'text-break': !isVisible('status') }">{{ item.name }}</span>
          <!-- What has no room for its own column is said here. -->
          <div v-if="foldedRates(item)" class="text-caption text-medium-emphasis">{{ foldedRates(item) }}</div>
          <div v-if="!isVisible('status')" class="mt-1"><MpStatusChip :status="item.status" type="general" size="sm" /></div>
        </template>
        <template v-slot:item.activeContacts="{ item }">{{ item.activeContacts.toLocaleString('en-US') }}</template>
        <template v-slot:item.status="{ item }">
          <MpStatusChip :status="item.status" type="general" size="sm" />
        </template>
        <template v-slot:item.sent="{ item }">{{ item.sent.toLocaleString('en-US') }}</template>
        <template v-slot:item.delivered="{ item }">
          {{ item.delivered.toLocaleString('en-US') }}
          <div v-if="item.sent > 0" class="text-caption text-medium-emphasis mp-money">{{ rate(item, 'delivered') }}</div>
        </template>
        <template v-slot:item.opens="{ item }">
          {{ item.opens.toLocaleString('en-US') }}
          <div v-if="item.sent > 0" class="text-caption text-medium-emphasis mp-money">{{ rate(item, 'opens') }}</div>
        </template>
        <template v-slot:item.clicks="{ item }">
          {{ item.clicks.toLocaleString('en-US') }}
          <div v-if="item.sent > 0" class="text-caption text-medium-emphasis mp-money">{{ rate(item, 'clicks') }}</div>
        </template>
        <template v-slot:item.bounces="{ item }">{{ item.bounces.toLocaleString('en-US') }}</template>
        <template v-slot:item.revenue="{ item }">{{ formatCurrency(item.revenue) }}</template>

        <template #expanded-row="{ columns, item }">
          <tr v-if="item.sends.length === 0" class="send-row">
            <td :colspan="columns.length" class="text-center text-medium-emphasis">This journey sends no email.</td>
          </tr>
          <tr v-for="send in item.sends" :key="send.id" class="send-row">
            <td v-for="h in visibleHeaders" :key="h.key" :class="{ 'text-end': h.align === 'end' }">
              <template v-if="h.key === 'name'">
                <span class="send-marker" aria-hidden="true">↳</span>{{ send.name }}
                <div v-if="foldedRates(send)" class="text-caption text-medium-emphasis">{{ foldedRates(send) }}</div>
              </template>
              <template v-else>
                {{ sendCell(send, h.key) }}
                <div v-if="rate(send, h.key)" class="text-caption text-medium-emphasis mp-money">{{ rate(send, h.key) }}</div>
              </template>
            </td>
          </tr>
        </template>
        <template #no-data>
          <MpEmptyState
            icon="waypoints"
            title="No journeys match your filters"
            description="Try a different search or clear filters."
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<style scoped>
.send-row td {
  background: var(--surface-secondary);
  color: var(--on-surface);
}

.send-marker {
  color: var(--on-surface-muted);
  margin-inline-end: var(--mp-space-6);
}
</style>
