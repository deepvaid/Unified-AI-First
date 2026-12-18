<script setup lang="ts">
// Inventory — live /commerce/:accountId/inventory (docs/current-app/specs/inventory.md).
// Newer layout: eyebrow, Export and Import (a menu), then the Inventory Items card with its record
// count and the location select in its head.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSplitButton from '@/components/MpSplitButton.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { ALL_LOCATIONS, LOCATIONS, inventoryRows, locationText, type InventoryRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const LOCATION_ITEMS: string[] = [ALL_LOCATIONS, ...LOCATIONS]
const location = ref(ALL_LOCATIONS)
const rows = ref<InventoryRow[]>([...inventoryRows])
const visible = computed(() =>
  location.value === ALL_LOCATIONS ? rows.value : rows.value.filter((row) => row.locations?.includes(location.value)),
)
const recordsLabel = computed(() => `${visible.value.length} ${visible.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Title', key: 'title', sortable: false },
  { title: 'SKU', key: 'sku', sortable: false },
  { title: 'Location', key: 'location', sortable: false },
  { title: 'Reserved', key: 'reserved', sortable: false, align: 'end' as const },
  { title: 'Available', key: 'available', sortable: false, align: 'end' as const },
  { title: 'In Stock', key: 'inStock', sortable: false, align: 'end' as const },
  { title: 'Faulty', key: 'faulty', sortable: false, align: 'end' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const fmt = (n: number) => n.toLocaleString('en-US')
function remove(row: InventoryRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Inventory" eyebrow="Multi-location · Inventory">
    <template #actions>
      <v-btn variant="outlined">Export</v-btn>
      <MpSplitButton label="Import" :items="[{ key: 'ftp', title: 'Import FTP' }, { key: 'upload', title: 'Upload File' }]" />
    </template>

    <CurTable :headers="headers" :items="visible" title="Inventory Items" :meta="recordsLabel">
      <template #actions>
        <!-- A filter of this table: no label, no message line, as live. -->
        <v-select v-model="location" :items="LOCATION_ITEMS" aria-label="Location" hide-details class="cur-location-select" />
      </template>
      <template #item.title="{ item }">
        <div class="d-flex align-center ga-3">
          <v-avatar rounded="lg" size="32" color="surface-variant"><v-icon icon="image" size="16" /></v-avatar>
          <router-link class="mp-link" :to="cur(`/commerce/${accountId}/products/${item.id}`)">{{ item.title }}</router-link>
        </div>
      </template>
      <template #item.location="{ item }">{{ locationText(item.locations) }}</template>
      <template #item.available="{ item }">{{ fmt(item.available) }}</template>
      <template #item.inStock="{ item }">{{ fmt(item.inStock) }}</template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Inventory actions" :itemLabel="item.title">
          <MpMenuItem title="Edit" icon="pencil" :to="cur(`/commerce/${accountId}/products/${item.id}`)" />
          <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item)" />
        </MpRowActionsMenu>
      </template>
    </CurTable>
  </CurPage>
</template>

<style scoped>
.cur-location-select {
  width: var(--mp-component-toolbar-searchWidth);
  flex: 0 0 auto;
}
</style>
