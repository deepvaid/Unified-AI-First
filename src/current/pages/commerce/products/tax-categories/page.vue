<script setup lang="ts">
// Product Tax Category — live /commerce/:accountId/products/tax-categories
// (docs/current-app/specs/tax-categories.md). Newer layout: eyebrow, Filter and Export, a read-only
// list card with its title and count.
import { computed, ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { TYPES, taxRows } from './data'

const drawerOpen = ref(false)
const draft = ref<string | null>(null)
const type = ref<string | null>(null)

const rows = computed(() => (type.value ? taxRows.filter((r) => r.type === type.value) : taxRows))
const recordsLabel = computed(() => `${rows.value.length} records`)

const headers = [
  { title: 'ID', key: 'id', sortable: false },
  { title: 'Type', key: 'type', sortable: false },
  { title: 'Description', key: 'description', sortable: false },
  { title: 'Name', key: 'name', sortable: false },
]

function openDrawer() {
  draft.value = type.value
  drawerOpen.value = true
}
function apply() {
  type.value = draft.value
  drawerOpen.value = false
}
</script>

<template>
  <CurPage title="Product Tax Category" eyebrow="Products · Product Tax Category">
    <template #actions>
      <v-btn variant="outlined">Export</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="All tax categories" :meta="recordsLabel" empty-text="No records found">
      <template #actions><MpFilterButton :count="type ? 1 : 0" @click="openDrawer" /></template>
      <template #item.description="{ item }"><span class="clamp">{{ item.description }}</span></template>
    </CurTable>

    <MpDrawerWrapper v-model="drawerOpen" title="Filters" size="sm">
      <v-select v-model="draft" :items="TYPES" label="Type" clearable />
      <template #footer>
        <v-btn variant="outlined" @click="drawerOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="apply">Apply</v-btn>
      </template>
    </MpDrawerWrapper>
  </CurPage>
</template>

<style scoped>
.clamp {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
