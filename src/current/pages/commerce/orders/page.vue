<script setup lang="ts">
// Sales Orders — live /commerce/:accountId/orders (docs/current-app/specs/sales-orders.md).
// The newer layout: eyebrow, Filter / Export / Import / Import Logs / New Draft Order, the saved-view
// tabs with "Add filter +" on the tabs' line, and the "All orders" card with its record count and the "Filter by:" chips.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterButton from '@/components/MpFilterButton.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { liveDateTime } from '../../../kit/seed'
import { cur } from '../../../paths'
import OrderFiltersDrawer from './OrderFiltersDrawer.vue'
import CustomViewsMenu from './CustomViewsMenu.vue'
import { FIELD_LABEL, VIEWS, orderRows, rawValue, type FilterField } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)

const view = ref<string>('all')
const shownViews = ref<string[]>(VIEWS.map((v) => v.key))
const tabs = computed(() => VIEWS.filter((v) => shownViews.value.includes(v.key)).map((v) => ({ key: v.key, label: v.label })))
const filters = ref<Partial<Record<FilterField, string>>>({})
const drawerOpen = ref(false)

function chooseView(key: string) {
  view.value = key
  const chosen = VIEWS.find((v) => v.key === key)
  filters.value = chosen && 'filter' in chosen ? { [chosen.filter.field]: chosen.filter.value } : {}
}
function clearFilter(field?: FilterField) {
  if (field) {
    const next = { ...filters.value }
    delete next[field]
    filters.value = next
  } else filters.value = {}
  if (!Object.keys(filters.value).length) view.value = 'all'
}

const chips = computed(() => (Object.entries(filters.value) as [FilterField, string][]).map(([field, value]) => ({ field, label: `${FIELD_LABEL[field]}: ${value}` })))
const rows = computed(() =>
  orderRows.filter((row) => (Object.entries(filters.value) as [FilterField, string][]).every(([field, value]) => rawValue(row, field) === value)),
)
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Order', key: 'number', sortable: false },
  { title: 'Contact', key: 'contact', sortable: false },
  { title: 'Fulfillment Status', key: 'fulfillment', sortable: false },
  { title: 'Payment Status', key: 'payment', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Items Exchanged', key: 'exchanged', sortable: false },
  { title: 'Sales Channel', key: 'channel', sortable: false },
  { title: 'Tags', key: 'tags', sortable: false },
  { title: 'Net Payable', key: 'net', sortable: false, align: 'end' as const },
  { title: 'Date Added', key: 'added' },
]
const sortBy = ref([{ key: 'added', order: 'desc' as const }])
</script>

<template>
  <CurPage title="Sales Orders" eyebrow="Sales Orders">
    <template #actions>
      <v-btn variant="outlined">Export</v-btn>
      <v-btn variant="outlined">Import</v-btn>
      <v-btn icon="list" variant="outlined" aria-label="Import Logs" :to="c('/orders/import')" />
      <v-btn color="primary" variant="flat" :to="c('/orders/draft/new')">New Draft Order</v-btn>
    </template>

    <template #tabs>
      <div class="d-flex align-center ga-2">
        <MpFilterTabs :model-value="view" :tabs="tabs" aria-label="Order views" @update:model-value="chooseView" />
        <CustomViewsMenu v-model="shownViews" @new="drawerOpen = true" />
      </div>
    </template>

    <CurTable
      v-model:sort-by="sortBy"
      :headers="headers"
      :items="rows"
      title="All orders"
      :meta="recordsLabel"
      empty-text="No records found"
    >
      <template #actions><MpFilterButton :count="chips.length" @click="drawerOpen = true" /></template>
      <template v-if="chips.length" #filters>
        <div class="d-flex align-center flex-wrap ga-2">
          <span class="text-body-2 text-medium-emphasis">Filter by:</span>
          <v-chip v-for="chip in chips" :key="chip.field" color="primary" variant="tonal" size="small" closable @click:close="clearFilter(chip.field)">
            {{ chip.label }}
          </v-chip>
          <button type="button" class="mp-link text-body-2" @click="clearFilter()">Clear</button>
        </div>
      </template>
      <template #item.number="{ item }">
        <router-link class="mp-link" :to="c(`/orders/${item.id}`)">{{ item.number }}</router-link>
      </template>
      <template #item.contact="{ item }">
        <router-link class="mp-link" :to="cur(`/accounts/${accountId}/contacts/${item.contactId}`)">{{ item.contact }}</router-link>
      </template>
      <template #item.fulfillment="{ item }"><MpStatusChip :status="item.fulfillment" type="fulfillment" size="sm" variant="outlined" /></template>
      <template #item.payment="{ item }"><MpStatusChip :status="item.payment" type="payment" size="sm" variant="outlined" /></template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="order" size="sm" variant="outlined" /></template>
      <template #item.exchanged="{ item }"><MpStatusChip :status="item.exchanged" type="general" size="sm" variant="outlined" /></template>
      <template #item.net="{ item }"><span class="text-no-wrap">{{ item.net }}</span></template>
      <template #item.added="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.added)) }}</span></template>
    </CurTable>

    <OrderFiltersDrawer v-model="drawerOpen" :applied="filters" @apply="(next) => { filters = next; view = 'all' }" />
  </CurPage>
</template>
