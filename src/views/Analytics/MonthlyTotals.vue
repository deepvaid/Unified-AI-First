<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { useAnalyticsStore } from '@/stores/useAnalytics'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { downloadCsv } from '@/utils/exportCsv'
import { useToast } from '@/composables/useToast'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { matchingRows } from '@/utils/matchingCount'

const store = useAnalyticsStore()
const accounts = useAccountsStore()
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

// The twelve months before this one, or for an account of someone's own its months up to now. (A
// date-range control used to sit here; it changed the title and nothing else.)
const rows = computed(() => store.chartData)
const empty = computed(() => !rows.value.length)

/* ── The chart: one measure at a time, month by month ─────────── */
type Measure = 'revenue' | 'orders' | 'subscribers' | 'sends'
const MEASURES = [
  { value: 'revenue', label: 'Revenue' },
  { value: 'orders', label: 'Orders' },
  { value: 'subscribers', label: 'Subscribers' },
  { value: 'sends', label: 'Sends' },
]
const measure = ref<Measure>('revenue')
const write = (value: number) => `${measure.value === 'revenue' ? '$' : ''}${Math.round(value).toLocaleString('en-US')}`
const columns = computed(() => rows.value.map((row) => ({ label: row.date.split(' ')[0]!, month: row.date, value: row[measure.value] })))
const last = computed(() => columns.value[columns.value.length - 1])
const change = computed(() => {
  const before = columns.value[columns.value.length - 2]?.value
  return before && last.value ? Math.round(((last.value.value - before) / before) * 1000) / 10 : null
})
const chartStats = computed(() => {
  if (!columns.value.length) return []
  const total = columns.value.reduce((sum, column) => sum + column.value, 0)
  const best = columns.value.reduce((top, column) => (column.value > top.value ? column : top))
  return [
    { label: 'Best month', value: `${best.month}, ${write(best.value)}` },
    // Subscribers are the same people month after month: they have no twelve-month total.
    measure.value === 'subscribers'
      ? { label: `Gained since ${columns.value[0]!.month}`, value: write(last.value!.value - columns.value[0]!.value) }
      : { label: rows.value.length === 12 ? '12-month total' : 'Total so far', value: write(total) },
    { label: 'Average month', value: write(total / columns.value.length) },
  ]
})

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
  <div class="d-flex flex-column gap-5">
    <MpPageHeader
      title="Monthly Analytics"
      subtitle="High-level overview of revenue and audience growth over time."
    >
      <template v-if="!empty" #actions>
        <v-btn variant="flat" prepend-icon="download" class="text-none" color="surface" @click="exportCsv">Export CSV</v-btn>
      </template>
    </MpPageHeader>

    <MpWidgetCard
      v-if="last"
      :title="accounts.signedUp ? `${last.month} so far` : last.month"
      :value="write(last.value)"
      :trend="change === null ? undefined : `${change >= 0 ? '+' : ''}${change}% on the month before`"
      :trend-positive="(change ?? 0) >= 0"
      :stats="chartStats"
      class="monthly-chart"
    >
      <template #actions>
        <MpSegmentedControl :model-value="measure" :items="MEASURES" size="sm" ariaLabel="What the chart shows" @update:model-value="(value) => { measure = value as Measure }" />
      </template>
      <MpColumnChart :columns="columns" :format="write" :ariaLabel="`${MEASURES.find((one) => one.value === measure)!.label} by month`" />
    </MpWidgetCard>

    <v-card variant="flat" border rounded="lg" class="d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="!empty"
        v-model:search="search"
        :title="rows.length === 12 ? 'Historical Performance · last 12 months' : 'Month by month'"
        :total-count="shownRows.length"
      />
      <MpTableSkeleton v-if="loading" :rows="7" :columns="5" />
      <MpEmptyState
        v-else-if="empty"
        emphasis="prominent"
        illustration="empty-reports"
        title="No monthly figures yet"
        description="Revenue, orders and subscribers are added up by month here, from your first order or contact."
        action-label="Go to sales channels"
        @action="$router.push({ name: 'SalesChannels', params: $route.params })"
      />

      <v-data-table
        v-else
        :headers="visibleHeaders"
        :items="shownRows"
        :search="search"
        no-filter
        hover
        density="comfortable"
        :items-per-page="12"
      >
        <template v-slot:item.revenue="{ item }">
          <span class="font-weight-medium">${{ item.revenue.toLocaleString() }}</span>
        </template>
        <template v-slot:item.orders="{ item }">{{ item.orders.toLocaleString() }}</template>
        <template v-slot:item.subscribers="{ item }">{{ item.subscribers.toLocaleString() }}</template>
        <template v-slot:item.sends="{ item }">{{ item.sends.toLocaleString() }}</template>
        <template #no-data>
          <MpEmptyState
            icon="calendar-range"
            title="No months match your search"
            description="Try a different search term."
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<style scoped>
/* As tall as it needs: the card's own 100% is for a row of cards. */
.monthly-chart {
  height: auto;
}
</style>
