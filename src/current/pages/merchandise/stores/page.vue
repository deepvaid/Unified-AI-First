<script setup lang="ts">
// Merchandising › store selection — live /merchandise/:accountId/stores, drawn from the Figma file
// "Merchandising" (grid and list views) at the product owner's ask, 17 Dec 2026
// (docs/current-app/specs/merchandising-unified.md). A store opens its Overview. The stores are the
// account's connected web stores (kit/merchStores.ts); the count sits under the card's title, where
// every table card of the replica has it.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { cur } from '../../../paths'
import { useMerchStores } from '../../../kit/merchStores'
import { storeRow } from './merch'

type Row = ReturnType<typeof storeRow>

const route = useRoute()
const router = useRouter()
const overview = (row: Row) => cur(`/merchandise/${String(route.params.accountId)}/stores/${row.id}/home`)

const VIEWS = [
  { value: 'grid', label: 'Grid view', icon: 'layout-grid' },
  { value: 'list', label: 'List view', icon: 'list' },
]
const view = ref<string | null>('grid')
const search = ref('')
const stores = useMerchStores()
const rows = computed(() => stores.value.map(storeRow))
const found = computed(() => {
  const text = search.value.trim().toLowerCase()
  return text ? rows.value.filter((row) => `${row.name} ${row.domain}`.toLowerCase().includes(text)) : rows.value
})

const headers = [
  { title: 'Channel', key: 'name', sortable: false },
  { title: 'Domain', key: 'domain', sortable: false },
  { title: 'Merchandise', key: 'merchandise', sortable: false },
  { title: 'Sync health', key: 'health', sortable: false },
  { title: 'Last activity', key: 'lastActivity', sortable: false },
  { title: '', key: 'open', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Welcome to Merchandising Cloud" subtitle="Choose a store to manage search, collections, and recommendations.">
    <CurTable
      v-if="view === 'list'"
      v-model:search="search"
      :headers="headers"
      :items="rows"
      item-value="id"
      title="Select store to login"
      searchable
      search-placeholder="Search stores or domains…"
      empty-icon="store"
      empty-text="No stores yet"
      @click:row="(_: Event, { item }: { item: Row }) => router.push(overview(item))"
    >
      <template #actions><MpSegmentedControl v-model="view" :items="VIEWS" size="sm" ariaLabel="Store view" /></template>
      <template #item.name="{ item }">
        <div class="d-flex align-center ga-3">
          <v-avatar rounded="lg" color="primary" variant="tonal" size="32"><v-icon icon="globe" size="16" /></v-avatar>
          <div>
            <router-link class="mp-link font-weight-medium" :to="overview(item)" @click.stop>{{ item.name }}</router-link>
            <div class="text-caption text-medium-emphasis">{{ item.platform }}</div>
          </div>
        </div>
      </template>
      <template #item.domain="{ item }"><span class="text-medium-emphasis">{{ item.domain }}</span></template>
      <template #item.merchandise="{ item }"><MpStatusChip :status="item.merchandise" type="connection" size="sm" /></template>
      <template #item.health="{ item }">
        <span class="d-inline-flex align-center ga-2"><v-badge dot inline :color="item.health === 'Healthy' ? 'success' : 'warning'" />{{ item.health }}</span>
      </template>
      <template #item.open="{ item }">
        <v-btn variant="text" color="primary" append-icon="chevron-right" :to="overview(item)" @click.stop>Open overview</v-btn>
      </template>
    </CurTable>

    <v-card v-else flat border rounded="lg">
      <MpDataTableToolbar v-model:search="search" title="Select store to login" :total-count="found.length" search-placeholder="Search stores or domains…">
        <template #actions><MpSegmentedControl v-model="view" :items="VIEWS" size="sm" ariaLabel="Store view" /></template>
      </MpDataTableToolbar>
      <div v-if="found.length" class="store-grid">
        <MpListRow v-for="row in found" :key="row.id" variant="boxed" :to="overview(row)" :subtitle="row.platform">
          <!-- One line each, cut with an ellipsis, as the Figma's tiles are. -->
          <template #title><span class="d-block text-truncate" :title="row.domain">{{ row.domain }}</span></template>
          <template #subtitle><span class="d-block text-truncate">{{ row.name }} · {{ row.platform }}</span></template>
          <template #lead>
            <v-avatar rounded="lg" color="primary" variant="tonal" size="40"><span class="font-weight-bold">{{ row.name.charAt(0) }}</span></v-avatar>
          </template>
          <template #trailing><v-icon icon="chevron-right" size="16" class="text-medium-emphasis" /></template>
        </MpListRow>
      </div>
      <MpEmptyState v-else-if="!rows.length" icon="store" title="No stores yet" description="A web store connected to Merchandising shows here." :heading-level="3" />
      <MpEmptyState v-else icon="search" title="No results found" :description="`No store matches “${search.trim()}”.`" :heading-level="3" />
    </v-card>
  </CurPage>
</template>

<style scoped>
.store-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-toolbar-searchMinWidth), 1fr));
  gap: var(--mp-space-12);
  padding: var(--mp-space-8) var(--mp-space-24) var(--mp-space-24);
}
</style>
