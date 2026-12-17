<script setup lang="ts">
// Reservations — live /commerce/:accountId/inventory/reservations (docs/current-app/specs/reservations.md).
// Newer layout: eyebrow and New Reservation, the reservations card with its record count and the
// location select in its head, and the New Reservation dialog.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import { CATALOGUE } from '../../../../../business/catalogue'
import { ALL_LOCATIONS, LOCATIONS, reservationRows, type ReservationRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const location = ref(ALL_LOCATIONS)
const rows = ref<ReservationRow[]>([...reservationRows])
const visible = computed(() => (location.value === ALL_LOCATIONS ? rows.value : rows.value.filter((row) => row.location === location.value)))
const recordsLabel = computed(() => `${visible.value.length} ${visible.value.length === 1 ? 'record' : 'records'}`)

const dialog = ref(false)
const item = ref<string | null>(null)
const newLocation = ref<string | null>(null)
const description = ref('')
const ITEMS: string[] = CATALOGUE.map((p) => p.name)
const LOCATION_ITEMS: string[] = [...LOCATIONS]
const FILTER_ITEMS: string[] = [ALL_LOCATIONS, ...LOCATIONS]

function openDialog() {
  item.value = null
  newLocation.value = null
  description.value = ''
  dialog.value = true
}

const headers = [
  { title: 'Title', key: 'title', sortable: false },
  { title: 'SKU', key: 'sku', sortable: false },
  { title: 'Order Number', key: 'orderNumber', sortable: false },
  { title: 'Location', key: 'location', sortable: false },
  { title: 'Description', key: 'description', sortable: false },
  { title: 'Qty', key: 'qty', sortable: false, align: 'end' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'center' as const },
]
function remove(row: ReservationRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Reservations" eyebrow="Multi-location · Reservations">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="openDialog">New Reservation</v-btn>
    </template>

    <CurTable :headers="headers" :items="visible" title="All reservations" :meta="recordsLabel">
      <template #actions>
        <!-- A filter of this table: no label, no message line, as live. -->
        <v-select v-model="location" :items="FILTER_ITEMS" aria-label="Location" hide-details class="cur-location-select" />
      </template>
      <template #item.orderNumber="{ item: row }">
        <router-link v-if="row.orderId" class="mp-link" :to="cur(`/commerce/${accountId}/orders/${row.orderId}`)">#{{ row.orderNumber }}</router-link>
        <span v-else>N/A</span>
      </template>
      <template #item.actions="{ item: row }">
        <MpRowActionsMenu ariaLabel="Reservation actions" :itemLabel="row.title">
          <MpMenuItem title="Edit" icon="pencil" @click="openDialog" />
          <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(row)" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <MpDialog v-model="dialog" title="New Reservation" size="sm">
      <MpFormGrid>
        <div class="d-flex align-center ga-2 mp-form-grid__full">
          <v-select v-model="item" :items="ITEMS" label="Item to Reserve*" class="flex-grow-1" />
          <v-icon icon="info" aria-label="About reserving an item" />
        </div>
        <v-select v-model="newLocation" :items="LOCATION_ITEMS" label="Location*" class="mp-form-grid__full" />
        <v-textarea v-model="description" label="Description" rows="3" class="mp-form-grid__full" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" @click="dialog = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="dialog = false">Save</v-btn>
      </template>
    </MpDialog>
  </CurPage>
</template>

<style scoped>
.cur-location-select {
  width: var(--mp-component-toolbar-searchWidth);
  flex: 0 0 auto;
}
</style>
