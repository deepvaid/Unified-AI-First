<script setup lang="ts">
// Shipping Configuration › Shipping Methods — live /commerce/:accountId/settings/shipping-options/shipping-methods
// (docs/current-app/specs/settings-shipping-settings.md). The shared top without the onboarding card;
// the title, its line and Add Shipping Method (its own page); the dismissible note; the "All" view
// row; the Shipping Methods table with a kebab per row.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import { cur } from '../../../../../paths'
import AllViewRow from '../AllViewRow.vue'
import ShippingFiltersDrawer from '../ShippingFiltersDrawer.vue'
import ShippingFrame from '../ShippingFrame.vue'
import { RATE_STRATEGIES, STATUSES, shippingMethodRows, type AppliedFilters, type FilterField, type ShippingMethodRow } from '../data'

const route = useRoute()
const accountId = String(route.params.accountId)
const methods = (rest = '') => cur(`/commerce/${accountId}/settings/shipping-options/shipping-methods${rest}`)
// The capture did not open a method; its address is a guess and lands on "Not rebuilt yet".
const methodTo = (row: ShippingMethodRow) => methods(`/${row.id}`)

const FIELDS: FilterField[] = [
  { key: 'strategy', label: 'Rate Selection Strategy', items: RATE_STRATEGIES },
  { key: 'status', label: 'Status', items: STATUSES },
]
const all = ref<ShippingMethodRow[]>([...shippingMethodRows])
const filters = ref<AppliedFilters>({})
const rows = computed(() =>
  all.value.filter((row) =>
    (!filters.value.strategy || row.strategy === filters.value.strategy)
    && (!filters.value.status || row.status === filters.value.status)),
)
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Display Name', key: 'name', sortable: false },
  { title: 'Rate Selection Strategy', key: 'strategy', sortable: false },
  { title: 'View Mapped Rates', key: 'mappedRates', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const showNote = ref(true)
const filtersOpen = ref(false)
function remove(row: ShippingMethodRow) {
  all.value = all.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <ShippingFrame current="shipping-methods">
    <CurPage title="Shipping Methods" subtitle="Control Shopper-facing delivery options and view rate mappings">
      <template #actions>
        <v-btn color="primary" variant="flat" :to="methods('/new')">Add Shipping Method</v-btn>
      </template>

      <MpAlert v-if="showNote" tone="info" live="off" dismissible @dismiss="showNote = false">
        Shipping methods define what shoppers see. Delivery ETA comes from mapped rates/services, or from min/max days
        when live rates have no ETA. Delivery charges &amp; Sales Channels are set by rates, not shipping methods
      </MpAlert>

      <AllViewRow @add="filtersOpen = true" />

      <CurTable :headers="headers" :items="rows" title="Shipping Methods" :meta="recordsLabel" empty-text="No records found">
        <template #item.name="{ item }">
          <router-link class="mp-link" :to="methodTo(item)">{{ item.name }}</router-link>
        </template>
        <template #item.mappedRates="{ item }">
          <a class="mp-link" href="#" @click.prevent>{{ item.mappedRates }}</a>
        </template>
        <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-end">
            <MpRowActionsMenu ariaLabel="Shipping method actions" :itemLabel="item.name">
              <MpMenuItem title="Edit" icon="pencil" :to="methodTo(item)" />
              <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item)" />
            </MpRowActionsMenu>
          </div>
        </template>
      </CurTable>
    </CurPage>

    <ShippingFiltersDrawer v-model="filtersOpen" :fields="FIELDS" :applied="filters" @apply="(next) => (filters = next)" />
  </ShippingFrame>
</template>
