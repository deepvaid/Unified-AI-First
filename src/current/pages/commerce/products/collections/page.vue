<script setup lang="ts">
// Collections — live /commerce/:accountId/products/collections (docs/current-app/specs/collections.md).
// Eyebrow, Filter and New Collection, then the list card with its title and count.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSplitButton from '@/components/MpSplitButton.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { liveDateTime } from '../../../../kit/seed'
import { cur } from '../../../../paths'
import { collectionRows, type CollectionRow } from './data'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const c = (path: string) => cur(`/commerce/${accountId}${path}`)

const drawerOpen = ref(false)
const status = ref<string | null>(null)
const type = ref<string | null>(null)
const parent = ref<string | null>(null)
const applied = ref<{ status: string | null; type: string | null }>({ status: null, type: null })
const removed = ref<number[]>([])

function apply() {
  applied.value = { status: status.value, type: type.value }
  drawerOpen.value = false
}
const rows = computed(() =>
  collectionRows.filter(
    (row) => !removed.value.includes(row.id) && (!applied.value.status || row.status === applied.value.status) && (!applied.value.type || row.type === applied.value.type),
  ),
)
const filterCount = computed(() => Number(!!applied.value.status) + Number(!!applied.value.type))
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Title', key: 'title', sortable: false },
  { title: 'Handle', key: 'handle', sortable: false },
  { title: 'Type', key: 'type', sortable: false, align: 'center' as const },
  { title: 'Products', key: 'products', sortable: false, align: 'center' as const },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Updated At', key: 'updated', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const collectionPath = (row: CollectionRow) => c(`/products/collections/${row.id}`)
</script>

<template>
  <CurPage title="Collections" eyebrow="Products · Collections">
    <template #actions>
      <MpSplitButton
        label="New Collection"
        emphasis="prominent"
        :items="[{ key: 'static', title: 'Manual Collection' }, { key: 'dynamic', title: 'Automated Collection' }]"
        @select="(key: string) => router.push(c(`/products/collections/new?type=${key}`))"
      />
    </template>

    <CurTable :headers="headers" :items="rows" title="All collections" :meta="recordsLabel" empty-text="No records found" @click:row="(_: unknown, { item }: { item: CollectionRow }) => router.push(collectionPath(item))">
      <template #actions><MpFilterButton :count="filterCount" @click="drawerOpen = true" /></template>
      <template #item.title="{ item }">
        <div>
          <router-link class="mp-link d-inline-flex align-center ga-1" :to="collectionPath(item)" @click.stop>
            {{ item.title }}<v-icon v-if="item.type === 'Automated'" icon="funnel" size="16" />
          </router-link>
          <div class="text-caption font-weight-medium text-primary text-uppercase">Root</div>
        </div>
      </template>
      <template #item.type="{ item }"><MpStatusChip :status="item.type" type="general" size="sm" variant="outlined" /></template>
      <template #item.products>--</template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
      <template #item.updated="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.updated)) }}</span></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end" @click.stop>
          <MpRowActionsMenu ariaLabel="Collection actions" :itemLabel="item.title">
            <MpMenuItem title="Edit" icon="pencil" :to="collectionPath(item)" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="removed.push(item.id)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="drawerOpen" title="Filters" size="sm">
      <MpFormGrid>
        <v-select v-model="status" :items="['Active', 'Inactive']" label="Status" clearable />
        <v-select v-model="type" :items="['Manual', 'Automated']" label="Type" clearable />
        <v-select v-model="parent" :items="collectionRows.map((r) => r.title)" label="Parent Collection" clearable />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="outlined" @click="drawerOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="apply">Apply</v-btn>
      </template>
    </MpDrawerWrapper>
  </CurPage>
</template>
