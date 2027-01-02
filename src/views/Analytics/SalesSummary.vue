<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { useAnalyticsStore, dateRangeLabel, isWithinRange, type DateRangeValue, type SalesChannel } from '@/stores/useAnalytics'
import { addDays, dateSpan, getDateWindow, groupDays, groupValues, shortDate } from '@/stores/dashboards/period'
import { localDateKey } from '@/utils/localDate'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpColumnChart, { type ChartColumn } from '@/components/MpColumnChart.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import { useRoute } from 'vue-router'
import MpDateRangeSelect from '@/components/MpDateRangeSelect.vue'
import { datesFromQuery } from '@/utils/reportDates'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { downloadCsv } from '@/utils/exportCsv'
import { useToast } from '@/composables/useToast'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'

const store = useAnalyticsStore()
const accounts = useAccountsStore()
const { orders } = useAccountRecords(() => accounts.activeId)
const empty = computed(() => !orders.value.length)
const toast = useToast()

// The period's orders, by where they came from. A change on the period before is shown for the
// last 7, 30 and 90 days.
const dateRange = ref<DateRangeValue>(datesFromQuery(useRoute().query, { preset: 'Last 30 days' }))
const sales = computed(() => store.salesBySource(dateRange.value))
const salesChannels = computed(() => sales.value.channels)
/** "last 30 days" in a sentence; a custom range keeps its months' capitals. */
const periodText = computed(() => (dateRange.value.preset === 'Custom' ? dateRangeLabel(dateRange.value) : dateRange.value.preset.toLowerCase()))

/** "+8.9%" against the period before, or nothing when there is none to compare. */
function change(now: number, before: number | undefined): { trend?: string; positive?: boolean; period?: string } {
  if (!before) return {}
  const pct = ((now - before) / before) * 100
  const days = dateRange.value.preset === 'Last 7 days' ? 7 : dateRange.value.preset === 'Last 90 days' ? 90 : 30
  return { trend: `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`, positive: pct >= 0, period: `vs. prior ${days} days` }
}
const revenueChange = computed(() => change(sales.value.revenue, sales.value.prior?.revenue))
const ordersChange = computed(() => change(sales.value.orders, sales.value.prior?.orders))
const avgOrderChange = computed(() => change(avgOrderValue.value, sales.value.prior ? sales.value.prior.revenue / sales.value.prior.orders : undefined))

/* ── The same orders, over time ───────────────────────────────── */
const PRESETS = {
  'Last 7 days': 'last_7_days', 'Last 30 days': 'last_30_days', 'Last 90 days': 'last_90_days',
  'This month': 'month_to_date', 'This year': 'year_to_date', Custom: 'custom',
} as const
/** What each day's orders came to. */
const dayTotals = computed(() => {
  const totals = new Map<string, number>()
  for (const order of orders.value) totals.set(order.date, (totals.get(order.date) ?? 0) + parseFloat(order.total))
  return totals
})
// Days up to a month, weeks up to four, then months. Every day of the range is in a column, a part week
// at its start too, so the columns come to the gross order value above them.
const overTime = computed(() => {
  const range = dateRange.value
  const inRange = [...dayTotals.value.keys()].filter((day) => isWithinRange(day, range)).sort()
  if (!inRange.length) return null
  // A custom range open at one end, or longer than the orders go back, is drawn where there are orders.
  const window = getDateWindow({
    rangePreset: PRESETS[range.preset], grain: 'daily', comparison: 'previous_period',
    ...(range.preset === 'Custom' ? { startDate: inRange[0], endDate: inRange[inRange.length - 1] } : {}),
  })
  const daily = (from: Date) => Array.from({ length: window.days }, (_, i) => dayTotals.value.get(localDateKey(addDays(from, i))) ?? 0)
  const { grain, groups } = groupDays(window, window.days <= 31 ? 'daily' : window.days <= 120 ? 'weekly' : 'monthly')
  const partWeek = groups[0]!.from
  if (partWeek > 0) groups.unshift({ from: 0, to: partWeek })
  const now = daily(window.currentStart)
  const before = sales.value.prior ? groupValues(daily(window.previousStart), groups) : null
  const dateEvery = groups.length <= 8 ? 1 : groups.length <= 14 ? 4 : 8
  const columns = groupValues(now, groups).map((value, i): ChartColumn => {
    const { from, to } = groups[i]!
    const start = addDays(window.currentStart, from)
    const span = dateSpan(start, addDays(window.currentStart, to - 1))
    const wholeMonth = grain === 'monthly' && start.getDate() === 1 && addDays(window.currentStart, to).getDate() === 1
    return {
      label: wholeMonth ? start.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : span,
      axis: grain === 'monthly' ? start.toLocaleDateString('en-US', { month: 'short' })
        // More than eight columns: a date under every fourth, or every eighth past fourteen, with room for it before the end.
        : i % dateEvery === 0 && (dateEvery === 1 || i < groups.length - 3) ? shortDate(start) : '',
      value,
      ...(before ? { compare: before[i] } : {}),
    }
  })
  const best = columns.reduce((top, column) => (column.value > top.value ? column : top))
  const unit = grain === 'daily' ? 'day' : grain === 'weekly' ? 'week' : 'month'
  return {
    unit,
    columns,
    /** Why the first column can be short. */
    partWeek: partWeek > 0 ? `The first week has ${partWeek} ${partWeek === 1 ? 'day' : 'days'}` : '',
    stats: [
      { label: `Best ${unit}`, value: `${best.label}, ${currency(best.value)}` },
      { label: 'Average day', value: currency(now.reduce((sum, value) => sum + value, 0) / window.days) },
    ],
  }
})

function exportCsv() {
  downloadCsv('sales-summary', salesChannels.value, [
    { title: 'Channel', value: 'channel' },
    { title: 'Revenue', value: 'revenue' },
    { title: 'Orders', value: 'orders' },
    { title: 'Avg Order', value: (c) => (c.orders ? Math.round(c.revenue / c.orders) : 0) },
    { title: 'Share', value: (c) => `${c.share.toFixed(1)}%` },
    { title: 'vs. prior', value: (c) => (c.delta === null ? '' : `${c.delta >= 0 ? '+' : ''}${c.delta.toFixed(1)}%`) },
  ])
  toast.success(`Exported ${salesChannels.value.length} rows`)
}

const totalOrders = computed(() => sales.value.orders)
const avgOrderValue = computed(() => (totalOrders.value ? sales.value.revenue / totalOrders.value : 0))
const topChannel = computed(() => salesChannels.value[0])
const maxRevenue = computed(() => Math.max(...salesChannels.value.map((c) => c.revenue), 1))
/** A channel's bar, against the best one. */
const barWidth = (c: SalesChannel) => `${(c.revenue / maxRevenue.value) * 100}%`

const currency = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

// Channel + Revenue are the identity/headline pair and always show; the derived
// metrics drop out progressively so the table never side-scrolls on a phone,
// where the bar, the orders and the share move under the channel's name.
const tableHeaders = [
  { title: 'Channel', key: 'channel' },
  { title: 'Revenue, drawn', key: 'bar', sortable: false, width: '32%', headerProps: { class: 'mp-th-sr' }, hideBelow: 'md' as const },
  { title: 'Revenue', key: 'revenue', align: 'end' as const },
  { title: 'Orders', key: 'orders', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Avg Order', key: 'aov', value: (c: SalesChannel) => (c.orders ? c.revenue / c.orders : 0), align: 'end' as const, headerProps: { class: 'text-no-wrap' }, hideBelow: 'md' as const },
  { title: 'Share', key: 'share', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'vs. prior', key: 'delta', align: 'end' as const, headerProps: { class: 'text-no-wrap' }, hideBelow: 'sm' as const },
]

const { visibleHeaders, isVisible } = useResponsiveTableHeaders(tableHeaders)
const { loading } = useInitialLoad()
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Sales Summary"
      subtitle="Gross order totals by source, before refunds, cancellations and tax deductions. See Profit for net revenue."
    >
      <template v-if="!empty" #actions>
        <MpDateRangeSelect v-model="dateRange" />
        <v-btn variant="flat" prepend-icon="download" class="text-none" color="surface" @click="exportCsv">Export Report</v-btn>
      </template>
    </MpPageHeader>

    <v-card v-if="empty" variant="flat" border rounded="lg">
      <MpEmptyState
        emphasis="prominent"
        illustration="empty-reports"
        title="No sales yet"
        description="Sales by day and by where they came from show here from your first order."
        action-label="Go to sales channels"
        @action="$router.push({ name: 'SalesChannels', params: $route.params })"
      />
    </v-card>

    <!-- KPI row -->
    <v-row v-if="!empty" dense>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard
          label="Gross order value"
          :value="currency(sales.revenue)"
          icon="dollar-sign"
          color="primary"
          :trend="revenueChange.trend"
          :trend-positive="revenueChange.positive"
          :period="revenueChange.period"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard
          label="Orders"
          :value="totalOrders.toLocaleString()"
          icon="shopping-bag"
          :trend="ordersChange.trend"
          :trend-positive="ordersChange.positive"
          :period="ordersChange.period"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard
          label="Avg Order Value"
          :value="currency(avgOrderValue)"
          icon="receipt"
          :trend="avgOrderChange.trend"
          :trend-positive="avgOrderChange.positive"
          :period="avgOrderChange.period"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <MpKpiCard
          label="Top Channel"
          :value="topChannel?.channel ?? '—'"
          icon="trophy"
          :sub-stat="topChannel ? `${topChannel.share}% of revenue` : ''"
        />
      </v-col>
    </v-row>

    <!-- Sales over time -->
    <MpWidgetCard
      v-if="overTime"
      :title="`Gross order value by ${overTime.unit}`"
      :subtitle="[revenueChange.period ? '' : dateRangeLabel(dateRange), overTime.partWeek].filter(Boolean).join('. ')"
      :stats="overTime.stats"
      class="sales-chart"
    >
      <MpColumnChart
        :columns="overTime.columns"
        :format="currency"
        :series-label="dateRangeLabel(dateRange)"
        :compare-label="revenueChange.period?.replace('vs. prior', 'Prior')"
        :ariaLabel="`Gross order value by ${overTime.unit}, ${periodText}`"
      />
    </MpWidgetCard>

    <!-- Revenue by channel -->
    <v-card v-if="!empty" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <div class="channel-head">
        <MpSectionHeader
          title="Revenue by Channel"
          :description="`Attributed revenue, ${periodText}`"
        />
      </div>

      <MpTableSkeleton v-if="loading" :rows="6" :columns="6" />

      <v-data-table
        v-else
        :headers="visibleHeaders"
        :items="salesChannels"
        density="comfortable"
        :items-per-page="-1"
        hide-default-footer
      >
        <template #item.channel="{ item }">
          <div class="d-flex align-center ga-2">
            <v-icon size="16" class="text-medium-emphasis">{{ item.icon }}</v-icon>
            <span class="font-weight-medium text-no-wrap">{{ item.channel }}</span>
          </div>
          <!-- What has no room for its own column is said here. -->
          <template v-if="!isVisible('bar')">
            <span class="channel-track mt-1" aria-hidden="true"><span class="mp-figure-table__bar" :style="{ width: barWidth(item) }" /></span>
            <div class="text-caption text-medium-emphasis">{{ isVisible('orders') ? '' : `${item.orders.toLocaleString()} ${item.orders === 1 ? 'order' : 'orders'} · ` }}{{ item.share.toFixed(1) }}% of revenue</div>
          </template>
        </template>
        <template #item.bar="{ item }">
          <span class="channel-track" aria-hidden="true"><span class="mp-figure-table__bar" :style="{ width: barWidth(item) }" /></span>
        </template>
        <template #item.revenue="{ item }">
          <span class="font-weight-medium">{{ currency(item.revenue) }}</span>
        </template>
        <template #item.orders="{ item }">{{ item.orders.toLocaleString() }}</template>
        <template #item.aov="{ item }">{{ currency(item.orders ? item.revenue / item.orders : 0) }}</template>
        <template #item.share="{ item }">{{ item.share.toFixed(1) }}%</template>
        <template #item.delta="{ item }">
          <span v-if="item.delta !== null" :class="item.delta >= 0 ? 'text-success' : 'text-error'" class="font-weight-medium">
            {{ item.delta >= 0 ? '+' : '' }}{{ item.delta.toFixed(1) }}%
          </span>
          <span v-else class="text-medium-emphasis">—</span>
        </template>
        <template #no-data>
          <MpEmptyState
            icon="bar-chart-3"
            title="No channel data"
            description="Revenue attribution will appear here once orders are recorded."
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<style scoped>
/* As tall as it needs: the card's own 100% is for a row of cards. */
.sales-chart {
  flex: none;
  height: auto;
}

.channel-head {
  padding: var(--mp-component-card-padding) var(--mp-component-card-padding) 0;
}

.channel-track {
  display: block;
  border-radius: var(--mp-radius-4);
  background: var(--surface-secondary);
}
</style>
