<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { hasLeft } from '@/commerce/orderRules'
import { useCommerceStore, type Order } from '@/stores/useCommerce'
import { isWithinRange, type DateRangeValue } from '@/stores/useAnalytics'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDateRangeSelect from '@/components/MpDateRangeSelect.vue'
import { datesFromQuery } from '@/utils/reportDates'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { downloadCsv } from '@/utils/exportCsv'
import { useToast } from '@/composables/useToast'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { matchingRows } from '@/utils/matchingCount'

const route = useRoute()
const router = useRouter()
const store = useCommerceStore()
const { orders } = useAccountRecords(() => route.params.accountId as string)
const toast = useToast()
const search = ref('')
const filterCourier = ref<string[]>([])
const dateRange = ref<DateRangeValue>(datesFromQuery(useRoute().query, { preset: 'Last 30 days' }))

const courierOf = (order: Order): string => store.shownFulfillmentOf(order).tracking?.courier ?? ''

// Order number + customer identify the row and always show; courier, amount and
// date drop out progressively so the table never side-scrolls on a phone.
const headers = [
  { title: 'Order Number', key: 'orderNumber', sortable: true },
  { title: 'Customer', key: 'customerName' },
  { title: 'Courier', key: 'courier', value: courierOf, hideBelow: 'sm' as const },
  { title: 'Total', key: 'total', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Date', key: 'date', hideBelow: 'md' as const },
]

const { visibleHeaders } = useResponsiveTableHeaders(headers)
const { loading } = useInitialLoad()

const couriers = ['UPS', 'FedEx', 'USPS', 'DHL']
// The one filter this report has, so it lives in the toolbar as a pill rather
// than behind a drawer.
const filterCourierQuickFilter = {
  key: 'courier',
  label: 'Courier',
  options: (couriers).map((v) => ({ label: v, value: v })),
}


// Dispatched = it has left, by the fulfillment status and courier its own page shows (order.status carries the
// sales state, not dispatch). A sale at the register is "Shipped" too, over the counter: no courier took it, so
// it is not a dispatch.
const isDispatched = (o: Order): boolean => o.channelType !== 'offline_store' && hasLeft(store.shownFulfillmentOf(o).status)
const empty = computed(() => !orders.value.some(isDispatched))
const dispatchedOrders = computed(() =>
  orders.value.filter(
    (o) =>
      isWithinRange(o.date, dateRange.value) &&
      isDispatched(o) &&
      (filterCourier.value.length === 0 || filterCourier.value.includes(courierOf(o))),
  ),
)

const activeFilterEntries = computed(() => {
  const filters: Array<{ key: string; label: string }> = []
  if (filterCourier.value.length > 0) filters.push({ key: 'courier', label: `Courier: ${filterCourier.value.join(', ')}` })
  return filters
})

function removeFilter(_key: string) {
  filterCourier.value = []
}

function clearAllFilters() {
  filterCourier.value = []
}

/** A row opens the order. */
function orderLink(order: Order) {
  return { name: 'OrderDetail', params: { accountId: route.params.accountId as string, orderId: String(order.id) } }
}

/** The rows the search leaves: what is counted and exported. */
const shownRows = computed(() => matchingRows(dispatchedOrders.value, headers, search.value))

function exportCsv() {
  downloadCsv('dispatched-orders', shownRows.value, [
    { title: 'Order Number', value: 'orderNumber' },
    { title: 'Customer', value: (o) => o.customer.name },
    { title: 'Courier', value: courierOf },
    { title: 'Total', value: 'total' },
    { title: 'Date', value: 'date' },
  ])
  toast.success(`Exported ${shownRows.value.length} row${shownRows.value.length === 1 ? '' : 's'}`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Dispatched Orders"
      :subtitle="empty ? undefined : `${dispatchedOrders.length.toLocaleString('en-US')} dispatched ${dispatchedOrders.length === 1 ? 'order' : 'orders'}`"
    >
      <template v-if="!empty" #actions>
        <MpDateRangeSelect v-model="dateRange" />
        <v-btn variant="flat" prepend-icon="download" class="text-none" color="surface" @click="exportCsv">Export CSV</v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="!empty"
        v-model:quick-filter-value="filterCourier"
        :quick-filter="filterCourierQuickFilter"
        v-model:search="search"
        title="Dispatched Orders"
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
        title="Nothing dispatched yet"
        description="An order is listed here, with its courier, once it has been shipped."
        action-label="Go to Sales Orders"
        @action="$router.push({ name: 'SalesOrders', params: $route.params })"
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
        </template>
        <template v-slot:item.customerName="{ item }">{{ item.customer.name }}</template>
        <template v-slot:item.total="{ item }">${{ item.total }}</template>
        <template #no-data>
          <MpEmptyState
            icon="truck"
            :title="search || filterCourier.length ? 'No dispatched orders match your filters' : 'No dispatched orders'"
            :description="search || filterCourier.length ? 'Try a different search, courier, or date range.' : 'Orders appear here once they ship.'"
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>
