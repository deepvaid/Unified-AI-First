<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAnalyticsStore } from '@/stores/useAnalytics'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { downloadCsv } from '@/utils/exportCsv'
import { useToast } from '@/composables/useToast'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { matchingRows } from '@/utils/matchingCount'

const store = useAnalyticsStore()
const toast = useToast()
const search = ref('')
const { loading } = useInitialLoad()

// Date + Revenue are the identity/headline pair and always show; the three
// supporting metrics drop out on narrower viewports so the table never
// side-scrolls on a phone.
const headers = [
  { title: 'Month', key: 'date', sortable: false },
  { title: 'Total Revenue', key: 'revenue', align: 'end' as const },
  { title: 'Orders Placed', key: 'orders', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Active Subscribers', key: 'subscribers', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Campaign Sends', key: 'sends', align: 'end' as const, hideBelow: 'md' as const },
]

const { visibleHeaders } = useResponsiveTableHeaders(headers)

// The twelve months before this one. (A date-range control used to sit here; it changed the title
// and nothing else.)
const rows = computed(() => store.chartData)

/** The rows the search leaves: what is counted and exported. */
const shownRows = computed(() => matchingRows(rows.value, headers, search.value))

function exportCsv() {
  downloadCsv('monthly-totals', shownRows.value, [
    { title: 'Date', value: 'date' },
    { title: 'Total Revenue', value: 'revenue' },
    { title: 'Orders Placed', value: 'orders' },
    { title: 'Active Subscribers', value: 'subscribers' },
    { title: 'Campaign Sends', value: 'sends' },
  ])
  toast.success(`Exported ${shownRows.value.length} row${shownRows.value.length === 1 ? '' : 's'}`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Monthly Analytics"
      subtitle="High-level overview of revenue and audience growth over time."
    >
      <template #actions>
        <v-btn variant="flat" prepend-icon="download" class="text-none" color="surface" @click="exportCsv">Export CSV</v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:search="search"
        :title="'Historical Performance · last 12 months'"
        :total-count="shownRows.length"
      />
      <MpTableSkeleton v-if="loading" :rows="7" :columns="5" />

      <v-data-table
        v-else
        :headers="visibleHeaders"
        :items="shownRows"
        :search="search"
        no-filter
        hover
        density="comfortable"
        :items-per-page="12"
        fixed-header
        class="flex-grow-1"
      >
        <template v-slot:item.revenue="{ item }">
          <span class="font-weight-medium">${{ item.revenue.toLocaleString() }}</span>
        </template>
        <template v-slot:item.orders="{ item }">{{ item.orders.toLocaleString() }}</template>
        <template v-slot:item.subscribers="{ item }">{{ item.subscribers.toLocaleString() }}</template>
        <template v-slot:item.sends="{ item }">{{ item.sends.toLocaleString() }}</template>
        <template #no-data>
          <MpEmptyState
            :emphasis="search ? 'default' : 'prominent'"
            illustration="empty-reports"
            icon="calendar-range"
            :title="search ? 'No months match your search' : 'No monthly data yet'"
            :description="search ? 'Try a different search term.' : 'Revenue and audience totals will appear here over time.'"
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>
