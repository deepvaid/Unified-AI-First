<script setup lang="ts">
// Fulfillments — live /commerce/:accountId/fulfillment (docs/current-app/specs/fulfillment.md).
// The newer layout: eyebrow and Filter, then the Fulfillment Queue card with its record count and the
// locations select in its head, and a row menu with Edit (the detail page) and Change Location (a
// dialog). No tabs, no search.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterButton from '@/components/MpFilterButton.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurFilterSelect from '../../../kit/CurFilterSelect.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { liveDateTime } from '../../../kit/seed'
import { cur } from '../../../paths'
import ChangeLocationDialog from './ChangeLocationDialog.vue'
import FulfillmentFiltersDrawer from './FulfillmentFiltersDrawer.vue'
import { ALL_LOCATIONS, LOCATIONS, fulfillmentRows, matches, type FulfillmentFilters, type FulfillmentRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)

const LOCATION_ITEMS: string[] = [ALL_LOCATIONS, ...LOCATIONS]
const rows = ref<FulfillmentRow[]>([...fulfillmentRows])
const location = ref(ALL_LOCATIONS)
const filters = ref<FulfillmentFilters>({})
const drawerOpen = ref(false)
const changing = ref<FulfillmentRow | null>(null)
const changeOpen = ref(false)

const visible = computed(() =>
  rows.value.filter((row) => (location.value === ALL_LOCATIONS || row.location === location.value) && matches(row, filters.value)),
)
const recordsLabel = computed(() => `${visible.value.length} ${visible.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'ID', key: 'number', sortable: false },
  { title: 'Order', key: 'order', sortable: false },
  { title: 'Customer', key: 'customer', sortable: false },
  { title: 'Location', key: 'location', sortable: false },
  { title: 'Fulfillment Status', key: 'status', sortable: false },
  { title: 'Payment Status', key: 'payment', sortable: false },
  { title: 'Product Qty', key: 'productQty', sortable: false, align: 'end' as const },
  { title: 'Order Status', key: 'orderStatus', sortable: false },
  { title: 'Sales Channel', key: 'channel', sortable: false },
  { title: 'Total', key: 'total', sortable: false, align: 'end' as const },
  { title: 'Created At', key: 'createdAt' },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const, fixed: 'end' as const },
]
const sortBy = ref([{ key: 'createdAt', order: 'desc' as const }])

const detailPath = (row: FulfillmentRow) => c(`/fulfillment/${row.id}`)
function changeLocation(row: FulfillmentRow) {
  changing.value = row
  changeOpen.value = true
}
function moveTo(next: string) {
  const id = changing.value?.id
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, location: next } : row))
}
</script>

<template>
  <CurPage title="Fulfillments" eyebrow="Fulfillments">
    <CurTable v-model:sort-by="sortBy" :headers="headers" :items="visible" title="Fulfillment Queue" :meta="recordsLabel">
      <template #actions>
        <CurFilterSelect v-model="location" :items="LOCATION_ITEMS" label="Location" all-label="All locations" />
        <MpFilterButton :count="Object.keys(filters).length" @click="drawerOpen = true" />
      </template>
      <template #item.number="{ item }">
        <router-link class="mp-link" :to="detailPath(item)">#{{ item.number }}</router-link>
      </template>
      <template #item.order="{ item }">
        <router-link class="mp-link" :to="c(`/orders/${item.order.row.id}`)">#{{ item.order.row.number }}</router-link>
      </template>
      <!-- An email breaks before its @ when the column is narrow, so all twelve columns fit beside the side menu. -->
      <template #item.customer="{ item }"><template v-for="(part, i) in item.order.customer.email.split('@')" :key="i"><template v-if="i"><wbr>@</template>{{ part }}</template></template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="fulfillment" size="sm" variant="outlined" /></template>
      <template #item.payment="{ item }"><MpStatusChip :status="item.order.row.payment" type="payment" size="sm" variant="outlined" /></template>
      <template #item.orderStatus="{ item }"><MpStatusChip :status="item.order.row.status" type="order" size="sm" variant="outlined" /></template>
      <template #item.channel="{ item }">{{ item.order.row.channel }}</template>
      <template #item.total="{ item }"><span class="text-no-wrap">{{ item.order.row.net }}</span></template>
      <template #item.createdAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.createdAt)) }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Fulfillment actions" :itemLabel="`#${item.number}`">
            <MpMenuItem title="Edit" icon="pencil" :to="detailPath(item)" />
            <MpMenuItem title="Change Location" icon="building" @click="changeLocation(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <FulfillmentFiltersDrawer v-model="drawerOpen" :applied="filters" @apply="(next) => (filters = next)" />
    <ChangeLocationDialog v-model="changeOpen" :fulfillment="changing" @save="moveTo" />
  </CurPage>
</template>
