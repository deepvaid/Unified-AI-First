<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { isWithinRange, type DateRangeValue } from '@/stores/useAnalytics'
import MpDateRangeSelect from '@/components/MpDateRangeSelect.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { downloadCsv } from '@/utils/exportCsv'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { useToast } from '@/composables/useToast'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { matchingRows } from '@/utils/matchingCount'
import { stockDate as dateAndTime } from '@/commerce/stockDisplay'

const toast = useToast()
const search = ref('')
const filterLevel = ref<string[]>([])

// The one filter this report has, so it lives in the toolbar as a pill rather
// than behind a drawer.
const filterLevelQuickFilter = {
  key: 'level',
  label: 'Log Level',
  options: (['INFO', 'WARNING', 'ERROR']).map((v) => ({ label: v, value: v })),
}
const dateRange = ref<DateRangeValue>({ preset: 'Last 30 days' })

const headers = [
  { title: 'Timestamp', key: 'time', sortable: true, hideBelow: 'sm' as const },
  { title: 'Level', key: 'level' },
  { title: 'Message', key: 'message' },
]

// For a log, Level + Message are the content, so those always show and the
// timestamp is what drops on a phone — the inverse of the report tables, where
// the leading identity column stays.
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const { loading } = useInitialLoad()

// One entry a minute back from the current minute. Levels follow the entry number (mostly INFO, an
// ERROR now and then): drawn at random, a third of the log read ERROR and the mix changed on refresh.
const thisMinute = Math.floor(Date.now() / 60000) * 60000
const MESSAGES = {
  INFO: [
    'Order import finished',
    'Webhook delivered: Order Fulfilled Hook',
    'Segment recalculated: High Value Customers',
    'Product feed refreshed',
    'Journey step sent: Welcome Series',
    'Contact import finished',
    'Inventory sync finished',
  ],
  WARNING: [
    'Webhook answered slowly and was tried again: New Contact Hook',
    'Product feed skipped a product with no price',
    'API key is close to its hourly limit: Production Key',
  ],
  ERROR: [
    'Webhook failed, the address answered 500: New Contact Hook',
    'Contact import stopped: the file has no email column',
  ],
}
// The sample lines are the demo company's. An account someone signed up for has none.
const logs = Array.from({ length: useAccountsStore().signedUp ? 0 : 50 }, (_, i) => {
  const level = i % 11 === 4 ? 'ERROR' as const : i % 5 === 2 ? 'WARNING' as const : 'INFO' as const
  return { time: new Date(thisMinute - i * 60000).toISOString(), level, message: MESSAGES[level][i % MESSAGES[level].length]! }
})

const empty = !logs.length

const activeFilterEntries = computed(() => {
  const filters: Array<{ key: string; label: string }> = []
  if (filterLevel.value.length > 0) filters.push({ key: 'level', label: `Level: ${filterLevel.value.join(', ')}` })
  return filters
})

function removeFilter(_key: string) {
  filterLevel.value = []
}

function clearAllFilters() {
  filterLevel.value = []
}

const filteredLogs = computed(() =>
  logs.filter(
    (l) =>
      isWithinRange(l.time, dateRange.value) &&
      (filterLevel.value.length === 0 || (l.level != null && filterLevel.value.includes(l.level))),
  ),
)

/** Search reads the time as the page writes it. */
const SEARCHED = [{ value: (l: object) => dateAndTime((l as { time: string }).time) }, { key: 'level' }, { key: 'message' }]
/** The rows the search leaves: what is counted and exported. */
const shownRows = computed(() => matchingRows(filteredLogs.value, SEARCHED, search.value))

function exportCsv() {
  downloadCsv('log-inspector', shownRows.value, [
    { title: 'Timestamp', value: 'time' },
    { title: 'Level', value: (l) => l.level ?? '' },
    { title: 'Message', value: 'message' },
  ])
  toast.success(`Exported ${shownRows.value.length} row${shownRows.value.length === 1 ? '' : 's'}`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Log Inspector"
      subtitle="What ran in the background, and what went wrong"
    >
      <template v-if="!empty" #actions>
        <MpDateRangeSelect v-model="dateRange" />
        <v-btn variant="flat" prepend-icon="download" class="text-none" color="surface" @click="exportCsv">Export Logs</v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="!empty"
        v-model:quick-filter-value="filterLevel"
        :quick-filter="filterLevelQuickFilter"
        v-model:search="search"
        title="System Logs"
        :active-filters="activeFilterEntries"
        :total-count="shownRows.length"
        @remove-filter="removeFilter"
        @clear-filters="clearAllFilters"
      />
      <MpTableSkeleton v-if="loading" :rows="7" :columns="3" />
      <MpEmptyState
        v-else-if="empty"
        emphasis="prominent"
        illustration="empty-reports"
        title="Nothing logged yet"
        description="Imports, syncs and webhooks are listed here as they run, with what went wrong if one fails."
      />

      <v-data-table v-else :headers="visibleHeaders" :items="shownRows" :search="search" no-filter hover density="comfortable" :items-per-page="15" fixed-header class="flex-grow-1">
        <template v-slot:item.level="{ item }">
          <MpStatusChip :status="item.level ?? ''" type="general" size="sm" />
        </template>
        <template #item.time="{ item }">
          <span class="text-body-2 text-no-wrap">{{ dateAndTime(item.time) }}</span>
        </template>
        <template #item.message="{ item }">
          <span class="text-body-2">{{ item.message }}</span>
          <div v-if="!isVisible('time')" class="text-caption text-medium-emphasis">{{ dateAndTime(item.time) }}</div>
        </template>
        <template #no-data>
          <MpEmptyState
            icon="scroll-text"
            :title="search || filterLevel.length ? 'No log entries match your filters' : 'No log entries in this range'"
            :description="search || filterLevel.length ? 'Try a different search or clear filters.' : 'Try a wider date range.'"
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>
