<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { orderStatusOf } from '@/commerce/orderRules'
import type { Order } from '@/stores/useCommerce'
import { isWithinRange, type DateRangeValue } from '@/stores/useAnalytics'
import MpDateRangeSelect from '@/components/MpDateRangeSelect.vue'
import { datesFromQuery } from '@/utils/reportDates'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { downloadCsv } from '@/utils/exportCsv'
import { useToast } from '@/composables/useToast'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { matchingRows } from '@/utils/matchingCount'

const route = useRoute()
const router = useRouter()
const { orders } = useAccountRecords(() => route.params.accountId as string)
const empty = computed(() => !orders.value.length)
const toast = useToast()
const search = ref('')
const filterStatus = ref<string[]>([])

// The one filter this report has, so it lives in the toolbar as a pill rather
// than behind a drawer.
const filterStatusQuickFilter = {
  key: 'status',
  label: 'Status',
  options: (['Completed', 'Processing', 'Cancelled', 'Refunded', 'On Hold']).map((v) => ({ label: v, value: v })),
}
const dateRange = ref<DateRangeValue>(datesFromQuery(useRoute().query, { preset: 'Last 30 days' }))
const { loading } = useInitialLoad()

// Order number + customer identify the row and always show; amount, status and
// date drop out progressively so the table never side-scrolls on a phone.
const headers = [
  { title: 'Order Number', key: 'orderNumber', sortable: true },
  { title: 'Customer', key: 'customerName' },
  { title: 'Total', key: 'total', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Status', key: 'status', value: orderStatusOf, hideBelow: 'md' as const },
  { title: 'Date', key: 'date', hideBelow: 'md' as const },
]

const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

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

const filteredOrders = computed(() =>
  orders.value.filter(
    (o) =>
      isWithinRange(o.date, dateRange.value) &&
      (filterStatus.value.length === 0 || filterStatus.value.includes(orderStatusOf(o))),
  ),
)

/** A row opens the order. */
function orderLink(order: Order) {
  return { name: 'OrderDetail', params: { accountId: route.params.accountId as string, orderId: String(order.id) } }
}

/** The rows the search leaves: what is counted and exported. */
const shownRows = computed(() => matchingRows(filteredOrders.value, headers, search.value))

function exportCsv() {
  downloadCsv('sales-by-order', shownRows.value, [
    { title: 'Order Number', value: 'orderNumber' },
    { title: 'Customer', value: (o) => o.customer.name },
    { title: 'Total', value: 'total' },
    { title: 'Status', value: orderStatusOf },
    { title: 'Date', value: 'date' },
  ])
  toast.success(`Exported ${shownRows.value.length} row${shownRows.value.length === 1 ? '' : 's'}`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Sales by Order"
      :subtitle="empty ? undefined : `${orders.length.toLocaleString('en-US')} ${orders.length === 1 ? 'order' : 'orders'} on record`"
    >
      <template v-if="!empty" #actions>
        <MpDateRangeSelect v-model="dateRange" />
        <v-btn variant="flat" prepend-icon="download" class="text-none" color="surface" @click="exportCsv">Export CSV</v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="!empty"
        v-model:quick-filter-value="filterStatus"
        :quick-filter="filterStatusQuickFilter"
        v-model:search="search"
        title="Order Analytics"
        :active-filters="activeFilterEntries"
        :total-count="shownRows.length"
        @remove-filter="removeFilter"
        @clear-filters="clearAllFilters"
      />
      <MpTableSkeleton v-if="loading" :rows="7" :columns="5" />
      <MpEmptyState
        v-else-if="empty"
        emphasis="prominent"
        illustration="empty-orders"
        title="No orders yet"
        description="Every order from your stores and sales channels is listed here, from the first one."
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
        :items-per-page="15"
        fixed-header
        class="flex-grow-1"
        @click:row="(_e: unknown, { item }: { item: Order }) => router.push(orderLink(item))"
      >
        <template v-slot:item.orderNumber="{ item }">
          <router-link :to="orderLink(item)" class="mp-link" @click.stop>{{ item.orderNumber }}</router-link>
          <!-- What has no room for its own column is said here. -->
          <div v-if="!isVisible('total')">${{ item.total }}</div>
          <div v-if="!isVisible('status')" class="mt-1"><MpStatusChip :status="orderStatusOf(item)" type="order" size="sm" /></div>
        </template>
        <template v-slot:item.customerName="{ item }">{{ item.customer.name }}</template>
        <template v-slot:item.total="{ item }">${{ item.total }}</template>
        <template v-slot:item.status="{ item }">
          <MpStatusChip :status="orderStatusOf(item)" type="order" size="sm" />
        </template>
        <template #no-data>
          <MpEmptyState
            icon="shopping-bag"
            :title="search || filterStatus.length ? 'No orders match your filters' : 'No orders in this range'"
            :description="search || filterStatus.length ? 'Try a different search or clear filters.' : 'Try a wider date range.'"
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>
