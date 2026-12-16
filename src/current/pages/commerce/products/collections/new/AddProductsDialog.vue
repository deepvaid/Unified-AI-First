<script setup lang="ts">
// "Add Products", as live (docs/current-app/specs/collection-new.md): a title with a search and a
// filter control at its right, a card "All products" with 16 records, a checkbox per row, Cancel and
// Save (Save adds the ticked products to the collection and closes).
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import { productRows, type ProductRow } from '../../data'

const open = defineModel<boolean>({ required: true })
const picked = defineModel<ProductRow[]>('picked', { required: true })
const emit = defineEmits<{ save: [] }>()

const rows = productRows.slice(0, 16)
const selected = ref<number[]>([])
watch(open, (isOpen) => {
  if (isOpen) selected.value = picked.value.map((row) => row.id)
})

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'SKU', key: 'sku', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
]
function save() {
  picked.value = rows.filter((row) => selected.value.includes(row.id))
  emit('save')
  open.value = false
}
</script>

<template>
  <MpDialog v-model="open" title="Add Products" size="lg">
    <template #headerActions>
      <v-btn icon="search" variant="text" aria-label="Search products" />
      <v-btn icon="filter" variant="text" aria-label="Filter products" />
    </template>
    <CurTable v-model="selected" :headers="headers" :items="rows" title="All products" :meta="`${rows.length} records`" show-select>
      <template #item.name="{ item }">
        <div class="d-flex align-center ga-3">
          <v-avatar rounded="lg" size="28" color="surface-variant"><v-icon icon="package" size="16" /></v-avatar>
          <div>
            <span class="mp-link">{{ item.name }}</span>
            <div v-if="item.variants" class="text-caption text-medium-emphasis">{{ item.variants }} variants</div>
          </div>
        </div>
      </template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
    </CurTable>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
    </template>
  </MpDialog>
</template>
