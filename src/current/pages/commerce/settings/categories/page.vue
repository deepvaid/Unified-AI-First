<script setup lang="ts">
// Product Categories — live /commerce/:accountId/settings/categories
// (docs/current-app/specs/settings-product-categories.md). Settings › Store Setup. The newer layout:
// eyebrow, Filter and New Product Category, a table card with its record count and a kebab per row.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterButton from '@/components/MpFilterButton.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import { liveDateTime } from '../../../../kit/seed'
import CategoryDrawer from './CategoryDrawer.vue'
import CategoryFiltersDrawer, { type CategoryFilters } from './CategoryFiltersDrawer.vue'
import { categoryRows, type CategoryRow } from './data'

const route = useRoute()
const settingsPath = cur(`/accounts/${String(route.params.accountId)}/settings`)
const all = ref<CategoryRow[]>([...categoryRows])
const filters = ref<CategoryFilters>({ status: null, visibility: null, parent: null })
const filterCount = computed(() => Object.values(filters.value).filter(Boolean).length)
const rows = computed(() =>
  all.value.filter((row) =>
    (!filters.value.status || row.status === filters.value.status)
    && (!filters.value.visibility || row.visibility === filters.value.visibility)
    && (!filters.value.parent || row.parent === filters.value.parent)),
)
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Products', key: 'products', sortable: false, align: 'center' as const },
  { title: 'Status', key: 'status', sortable: false, align: 'center' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const filtersOpen = ref(false)
const drawerOpen = ref(false)
const editing = ref<CategoryRow | null>(null)
function openNew() {
  editing.value = null
  drawerOpen.value = true
}
function edit(row: CategoryRow) {
  editing.value = row
  drawerOpen.value = true
}
function remove(row: CategoryRow) {
  all.value = all.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Product Categories" eyebrow="Settings · Product Categories" :back-to="settingsPath">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="openNew">New Product Category</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="All product categories" :meta="recordsLabel" empty-text="No records found">
      <template #actions><MpFilterButton :count="filterCount" @click="filtersOpen = true" /></template>
      <template #item.name="{ item }">
        <div class="d-flex align-center ga-1">
          <span>{{ item.name }}</span>
          <v-icon icon="funnel" size="small" color="primary" aria-hidden="true" />
        </div>
        <div class="mp-meta-label text-primary">{{ item.parent }}</div>
      </template>
      <template #item.status="{ item }">
        <div class="d-flex justify-center ga-1">
          <MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" />
          <MpStatusChip :status="item.visibility" type="general" size="sm" variant="outlined" />
        </div>
      </template>
      <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ liveDateTime(item.updatedAt) }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Product category actions" :itemLabel="item.name">
            <MpMenuItem title="Edit" icon="pencil" @click="edit(item)" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <CategoryFiltersDrawer v-model="filtersOpen" :applied="filters" @apply="(next) => (filters = next)" />
    <CategoryDrawer v-model="drawerOpen" :row="editing" />
  </CurPage>
</template>
