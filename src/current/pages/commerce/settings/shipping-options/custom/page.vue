<script setup lang="ts">
// Shipping Configuration › Custom Shipping — live /commerce/:accountId/settings/shipping-options/custom
// (docs/current-app/specs/settings-shipping-settings.md). The shared page (ShippingFrame) with Filter,
// Export, Import and New Custom Shipping; the ShipStation-first notice (dismissible) and the weight
// row; the "All" view row; the custom shipping table, empty on this store. Export and Import keep
// their look and do nothing (the capture did not press them).
import { computed, ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import AddShippingConditionDialog from '../AddShippingConditionDialog.vue'
import AllViewRow from '../AllViewRow.vue'
import ExpandableNotice from '../ExpandableNotice.vue'
import ShippingFiltersDrawer from '../ShippingFiltersDrawer.vue'
import ShippingFrame from '../ShippingFrame.vue'
import {
  LOCATIONS, SALES_CHANNELS, SHIPPING_ZONES, VALIDATION_STATUSES, customShippingRows,
  type AppliedFilters, type CustomShippingRow, type FilterField,
} from '../data'

const FIELDS: FilterField[] = [
  { key: 'channel', label: 'Sales Channel', items: SALES_CHANNELS },
  { key: 'location', label: 'Location', items: LOCATIONS },
  { key: 'zone', label: 'Shipping Zone', items: SHIPPING_ZONES },
  { key: 'validation', label: 'Validation Status', items: VALIDATION_STATUSES },
]
const filters = ref<AppliedFilters>({})
const filterCount = computed(() => Object.values(filters.value).filter(Boolean).length)
const rows = computed<CustomShippingRow[]>(() =>
  customShippingRows.filter((row) =>
    (!filters.value.channel || row.channel === filters.value.channel)
    && (!filters.value.location || row.location === filters.value.location)
    && (!filters.value.zone || row.zone === filters.value.zone)),
)
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Location', key: 'location', sortable: false },
  { title: 'Shipping Zone', key: 'zone', sortable: false },
  { title: 'Shipping Rate Name', key: 'rateName', sortable: false },
  { title: 'Shipping Method', key: 'method', sortable: false },
  { title: 'Sales Channel', key: 'channel', sortable: false },
  { title: 'Weight (Min)', key: 'weightMin', sortable: false },
  { title: 'Weight (Max)', key: 'weightMax', sortable: false },
  { title: 'Price (Min)', key: 'priceMin', sortable: false },
  { title: 'Price (Max)', key: 'priceMax', sortable: false },
  { title: 'Delivery Charge', key: 'charge', sortable: false },
  { title: 'Delivery Time', key: 'time', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const showFallback = ref(true)
const filtersOpen = ref(false)
const dialogOpen = ref(false)
</script>

<template>
  <ShippingFrame current="custom" title="Custom Shipping">
    <template #actions>
      <v-btn variant="outlined">Export</v-btn>
      <v-btn variant="outlined">Import</v-btn>
      <v-btn color="primary" variant="flat" @click="dialogOpen = true">New Custom Shipping</v-btn>
    </template>

    <MpAlert v-if="showFallback" tone="info" live="off" dismissible @dismiss="showFallback = false">
      ShipStation will be used as the primary shipping source. Your Custom Shipping Table will only be applied as a
      fallback. If you want to use only the Custom Shipping Table, please do not connect a ShipStation account.
    </MpAlert>
    <ExpandableNotice text="To apply weight-based custom shipping rates, your products need a weight attribute at checkout." />

    <AllViewRow @add="filtersOpen = true" />

    <!-- No row exists on this store, so live's cells and row menu were not seen. -->
    <CurTable
      :headers="headers"
      :items="rows"
      title="All custom shipping rates"
      :meta="recordsLabel"
      empty-text="Import Your Shipping Table"
      empty-description="To get started, first import your shipping table. Once imported, you can edit, update the shipping table. Please download the Table Example."
    >
      <template #actions><MpFilterButton :count="filterCount" @click="filtersOpen = true" /></template>
    </CurTable>

    <ShippingFiltersDrawer v-model="filtersOpen" :fields="FIELDS" :applied="filters" @apply="(next) => (filters = next)" />
    <AddShippingConditionDialog v-model="dialogOpen" />
  </ShippingFrame>
</template>
