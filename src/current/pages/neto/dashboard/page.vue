<script setup lang="ts">
// Neto › store selection — live /neto/dashboard (docs/current-app/specs/neto.md), drawn as the
// Merchandising store selection is (merchandise/stores/page.vue) at the product owner's ask,
// 30 Dec 2026, without live's promo cards. Live logs you in to the store's Neto control panel,
// which is outside this app, so here a store only says so.
import { computed, ref } from 'vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useToast } from '@/composables/useToast'
import { useTrialAccount } from '../../../kit/trialAccount'
import { NETO_STORES, type NetoStore } from './data'

const VIEWS = [
  { value: 'grid', label: 'Grid view', icon: 'layout-grid' },
  { value: 'list', label: 'List view', icon: 'list' },
]
const view = ref<string | null>('grid')
const search = ref('')
// An account someone just signed up for has no Neto store.
const { account: trialAccount } = useTrialAccount()
const stores = computed(() => (trialAccount.value ? [] : NETO_STORES))
const found = computed(() => {
  const text = search.value.trim().toLowerCase()
  return text ? stores.value.filter((store) => `${store.name} ${store.domain}`.toLowerCase().includes(text)) : stores.value
})

const toast = useToast()
const login = (store: NetoStore) =>
  toast.info(`The live app logs you in to ${store.name} in Neto here. Neto is not connected in this prototype.`)

const headers = [
  { title: 'Store', key: 'name', sortable: false },
  { title: 'Domain', key: 'domain', sortable: false },
  { title: '', key: 'login', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Welcome to Neto" subtitle="Choose a store to open its Neto control panel.">
    <CurTable
      v-if="view === 'list'"
      v-model:search="search"
      :headers="headers"
      :items="stores"
      item-value="id"
      title="Select store to login"
      searchable
      search-placeholder="Search stores or domains…"
      empty-icon="store"
      empty-text="No stores yet"
      empty-description="A Neto store you have access to shows here."
    >
      <template #actions><MpSegmentedControl v-model="view" :items="VIEWS" size="sm" ariaLabel="Store view" /></template>
      <template #item.name="{ item }">
        <div class="d-flex align-center ga-3">
          <v-avatar rounded="lg" color="primary" variant="tonal" size="32"><span class="font-weight-bold">{{ item.name.charAt(0) }}</span></v-avatar>
          <span class="font-weight-medium">{{ item.name }}</span>
        </div>
      </template>
      <template #item.domain="{ item }"><span class="text-medium-emphasis">{{ item.domain }}</span></template>
      <template #item.login="{ item }">
        <v-btn variant="text" color="primary" append-icon="log-in" :aria-label="`Login to ${item.name}`" @click="login(item)">Login</v-btn>
      </template>
    </CurTable>

    <v-card v-else flat border rounded="lg">
      <MpDataTableToolbar v-model:search="search" title="Select store to login" :total-count="found.length" search-placeholder="Search stores or domains…">
        <template #actions><MpSegmentedControl v-model="view" :items="VIEWS" size="sm" ariaLabel="Store view" /></template>
      </MpDataTableToolbar>
      <div v-if="found.length" class="store-grid">
        <MpListRow v-for="store in found" :key="store.id" variant="boxed" clickable :aria-label="`Login to ${store.name}`" @click="login(store)">
          <template #title><span class="d-block text-truncate">{{ store.name }}</span></template>
          <template #subtitle><span class="d-block text-truncate" :title="store.domain">{{ store.domain }}</span></template>
          <template #lead>
            <v-avatar rounded="lg" color="primary" variant="tonal" size="40"><span class="font-weight-bold">{{ store.name.charAt(0) }}</span></v-avatar>
          </template>
          <template #trailing><v-icon icon="log-in" size="16" class="text-medium-emphasis" /></template>
        </MpListRow>
      </div>
      <MpEmptyState v-else-if="!stores.length" icon="store" title="No stores yet" description="A Neto store you have access to shows here." :heading-level="3" />
      <MpEmptyState v-else icon="search" title="No results found" :description="`No store matches “${search.trim()}”.`" :heading-level="3" />
    </v-card>
  </CurPage>
</template>

<style scoped>
.store-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(var(--mp-component-toolbar-searchWidth), 100%), 1fr));
  gap: var(--mp-space-12);
  padding: var(--mp-space-8) var(--mp-space-24) var(--mp-space-24);
}
</style>
