<script setup lang="ts">
// Shipping Configuration › Shipping Zones — live /commerce/:accountId/settings/shipping-options/shipping-zones
// (docs/current-app/specs/settings-shipping-settings.md). The shared page (ShippingFrame) with Filter,
// Export, Import and New Shipping Zone (its own page); the "All" view row; the zones table, empty on
// this store. Export and Import keep their look and do nothing (the capture did not press them).
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterButton from '@/components/MpFilterButton.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import { cur } from '../../../../../paths'
import AllViewRow from '../AllViewRow.vue'
import ShippingFiltersDrawer from '../ShippingFiltersDrawer.vue'
import ShippingFrame from '../ShippingFrame.vue'
import {
  COUNTRIES, STATES, STATUSES, VALIDATION_STATUSES, shippingZoneRows,
  type AppliedFilters, type FilterField, type ShippingZoneRow,
} from '../data'

const route = useRoute()
const accountId = String(route.params.accountId)

const FIELDS: FilterField[] = [
  { key: 'country', label: 'Country', items: COUNTRIES },
  { key: 'state', label: 'State', items: STATES },
  { key: 'validation', label: 'Validation Status', items: VALIDATION_STATUSES },
  { key: 'status', label: 'Status', items: STATUSES },
]
const filters = ref<AppliedFilters>({})
const filterCount = computed(() => Object.values(filters.value).filter(Boolean).length)
const rows = computed<ShippingZoneRow[]>(() =>
  shippingZoneRows.filter((row) =>
    (!filters.value.country || row.country === filters.value.country)
    && (!filters.value.state || row.state === filters.value.state)
    && (!filters.value.status || row.status === filters.value.status)),
)
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Shipping Zone Name', key: 'name', sortable: false },
  { title: 'Country', key: 'country', sortable: false },
  { title: 'State', key: 'state', sortable: false },
  { title: 'Zip Codes', key: 'zipCodes', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const filtersOpen = ref(false)
</script>

<template>
  <ShippingFrame current="shipping-zones" title="Shipping Zones">
    <template #actions>
      <v-btn variant="outlined">Export</v-btn>
      <v-btn variant="outlined">Import</v-btn>
      <v-btn color="primary" variant="flat" :to="cur(`/commerce/${accountId}/settings/shipping-options/shipping-zones/new`)">New Shipping Zone</v-btn>
    </template>

    <AllViewRow @add="filtersOpen = true" />

    <!-- No zone exists on this store, so live's cells and row menu were not seen. -->
    <CurTable
      :headers="headers"
      :items="rows"
      title="All shipping zones"
      :meta="recordsLabel"
      empty-text="You have no Shipping zones created yet!"
      empty-description="Please create new shipping zones or import existing ones. This helps ensure accurate rates for different regions."
      empty-icon="truck"
    >
      <template #actions><MpFilterButton :count="filterCount" @click="filtersOpen = true" /></template>
    </CurTable>

    <ShippingFiltersDrawer v-model="filtersOpen" :fields="FIELDS" :applied="filters" @apply="(next) => (filters = next)" />
  </ShippingFrame>
</template>
