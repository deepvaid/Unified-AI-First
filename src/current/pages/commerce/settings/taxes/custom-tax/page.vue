<script setup lang="ts">
// Taxes › Custom Taxes — live /commerce/:accountId/settings/taxes/custom-tax
// (docs/current-app/specs/settings-taxes.md). Settings › Store Setup. The shared page (TaxesFrame)
// titled "Tax Rates" with New Tax Rate, the rates table card (live's double border dropped), then
// Tax Calculation Settings. Save stores nothing.
import { computed, ref } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import AddStateTaxDrawer from '../AddStateTaxDrawer.vue'
import TaxesFrame from '../TaxesFrame.vue'
import { TAX_CONFIGURATIONS, taxRateRows, type TaxRateRow } from '../data'

const rows = ref<TaxRateRow[]>([...taxRateRows])
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Country', key: 'country', sortable: false },
  { title: 'State', key: 'state', sortable: false },
  { title: 'Code', key: 'code', sortable: false },
  { title: 'Tax Rate', key: 'rate', sortable: false, align: 'end' as const },
  { title: 'Attribute', key: 'attribute', sortable: false },
  { title: 'Overrides', key: 'overrides', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const drawerOpen = ref(false)
const editing = ref<TaxRateRow | null>(null)
function openNew() {
  editing.value = null
  drawerOpen.value = true
}
function edit(row: TaxRateRow) {
  editing.value = row
  drawerOpen.value = true
}
function remove(row: TaxRateRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}

const configuration = ref<string | null>('Tax Inclusive')
const giftCards = ref(false)
</script>

<template>
  <TaxesFrame current="custom-tax" title="Tax Rates">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="openNew">New Tax Rate</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="All tax rates" :meta="recordsLabel" empty-text="No records found">
      <template #item.rate="{ item }">{{ item.rate.toFixed(1) }}%</template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Tax rate actions" :itemLabel="`${item.country} ${item.code}`">
            <MpMenuItem title="Edit" icon="pencil" @click="edit(item)" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Tax Calculation Settings" />
      <MpFormGrid>
        <v-text-field model-value="System Tax Provider" label="Tax Provider" readonly class="mp-field-readonly" />
        <v-select v-model="configuration" :items="TAX_CONFIGURATIONS" label="Tax Configuration" clearable />
        <v-checkbox v-model="giftCards" label="Apply tax to gift cards?" hide-details />
      </MpFormGrid>
      <div class="d-flex justify-end mt-4">
        <v-btn color="primary" variant="flat">Save</v-btn>
      </div>
    </v-card>

    <AddStateTaxDrawer v-model="drawerOpen" :row="editing" />
  </TaxesFrame>
</template>
