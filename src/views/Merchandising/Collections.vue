<script setup lang="ts">
import { computed, ref } from 'vue'
import { byDisplayDate } from '@/utils/displayDate'
import { useRoute, useRouter } from 'vue-router'
import { useMerchLinks } from '@/composables/useMerchLinks'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { useToast } from '@/composables/useToast'
import {
  useMerchandisingStore,
  COLLECTION_FILTER_LABELS,
  isCatalogueCollection,
  type CollectionFilterType,
  type SmartCollection,
} from '@/stores/useMerchandising'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import { useCollectionIssues } from '@/composables/useCollectionIssues'
import MerchNotUsedNote from './MerchNotUsedNote.vue'
import { matchingRows } from '@/utils/matchingCount'
import { isItsOwn } from '@/merchandising/collectionHealth'
import { countLabel } from '@/merchandising/countLabel'

const links = useMerchLinks()
const route = useRoute()
const router = useRouter()
const store = useMerchandisingStore()
const toast = useToast()
const { issuesOf, textOf } = useCollectionIssues()
const search = ref('')

/** Route to the collection configuration editor (Shopify Filters / Activation / Sorting). */
function collectionRoute(collection: SmartCollection) {
  return links.to('MerchandisingChannelCollectionEdit', { collectionId: collection.id }, tab.value === 'attention' ? { tab: 'attention' } : undefined)
}

function editCollection(collection: SmartCollection) {
  router.push(collectionRoute(collection))
}

/** Open the channel-scoped pinning editor for this collection. */
function editPins(collection: SmartCollection) {
  const existing = store.pinningRuleList.find((r) => r.collectionId === collection.id)
  router.push(links.to('MerchandisingChannelPinning', { ruleId: existing?.id ?? 'new' }, existing ? undefined : { collection: collection.id }))
}
// Type is the promoted filter: a multi-select pill in the toolbar rather
// than a single-value select, so several values can be compared at once.
const filterTypeQuickFilter = computed(() => ({
  key: 'type',
  label: 'Type',
  options: ([
              { title: 'All types', value: 'all' },
              { title: 'Manual', value: 'manual' },
              { title: 'Synced', value: 'synced' },
            ])
    .filter((o) => o.value !== 'all')
    .map((o) => ({ label: o.title, value: o.value })),
}))
const filterType = ref<string[]>([])
const filtering = computed(() => Boolean(search.value) || filterType.value.length > 0 || tab.value !== 'all')

const noneNeeding = computed(() => tab.value === 'attention' && !search.value && !filterType.value.length)
const issuesById = computed(() => new Map(store.collectionList.map((c) => [c.id, issuesOf(c)] as const)))
/** The collections that do not show what the store has. A store with none has no tabs. */
const needing = computed(() => new Set([...issuesById.value].filter(([, issues]) => issues.some(isItsOwn)).map(([id]) => id)))
// In the address, so that the way back from a collection opens the same tab.
const tab = computed({
  get: () => (route.query.tab === 'attention' ? 'attention' : 'all'),
  set: (key: string) => { void router.replace({ query: { ...route.query, tab: key === 'all' ? undefined : key } }) },
})
const tabs = computed(() => [
  { label: 'All', key: 'all', count: store.collectionList.length },
  { label: 'Needs attention', key: 'attention', count: needing.value.size },
])
const productsIn = (collection: SmartCollection): number | null => store.countIn(collection)
/** A collection that follows the store was last updated by the store's last sync. */
const updatedOf = (collection: SmartCollection): string =>
  (collection.filterType === 'synced' && !collection.copyOf && !links.liveOnly && !needing.value.has(collection.id) ? store.syncInfo.lastDeltaSync : collection.updatedAt)

const headers = [
  { title: 'Status', key: 'status', sortable: false, width: 150 },
  { title: 'Collection', key: 'name', sortable: true },
  ...(links.liveOnly ? [] : [{ title: 'Products', key: 'products', value: productsIn, sortable: true, align: 'end' as const, width: 110, hideBelow: 'sm' as const }]),
  { title: 'Filter Type', key: 'filterType', sortable: false, width: 160, hideBelow: 'sm' as const },
  { title: 'Last Update', key: 'updatedAt', value: updatedOf, sortable: true, sort: byDisplayDate, align: 'end' as const, width: 220, hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 64 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

const filteredCollections = computed(() => {
  let rows = store.collectionList
  if (tab.value === 'attention') rows = rows.filter((c) => needing.value.has(c.id))
  if (filterType.value.length) rows = rows.filter((c) => filterType.value.includes(c.filterType))
  return rows
})
const shownCollections = computed(() => matchingRows(filteredCollections.value, headers, search.value))

function onToggle(collection: SmartCollection) {
  store.toggleCollectionStatus(collection.id)
}

function duplicate(collection: SmartCollection) {
  const copy = store.duplicateCollection(collection.id)
  if (copy) toast.info(`Collection duplicated as “${copy.name}”`)
}

/* ── Delete confirm ────────────────────────────────────────────── */
const confirmDeleteOpen = ref(false)
const pendingDelete = ref<SmartCollection | null>(null)
const deleteUses = ref<string[]>([])

function askDelete(collection: SmartCollection) {
  pendingDelete.value = collection
  deleteUses.value = store.collectionUses(collection.id)
  confirmDeleteOpen.value = true
}

function doDelete() {
  if (pendingDelete.value) {
    store.deleteCollection(pendingDelete.value.id)
    toast.info(`Collection “${pendingDelete.value.name}” deleted`)
  }
  pendingDelete.value = null
}

/* ── Create collection drawer ─────────────────────────────────── */
const createDrawer = ref(false)
const newCollection = ref<{ name: string; filterType: CollectionFilterType }>({ name: '', filterType: 'manual' })

function openCreate() {
  newCollection.value = { name: '', filterType: 'manual' }
  createDrawer.value = true
}

function submitCreate() {
  const name = newCollection.value.name.trim()
  if (!name) return
  store.createCollection({ name, filterType: newCollection.value.filterType })
  createDrawer.value = false
  toast.info(`Collection “${name}” created`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Collections"
      :subtitle="`${store.collectionList.length} smart collections · ${store.activeStore.domain}`"
    >
      <template #actions>
        <v-btn
          color="primary"
          variant="flat"
          class="text-none"
          prepend-icon="plus"
          @click="openCreate"
        >
          Create collection
        </v-btn>
      </template>
    </MpPageHeader>

    <MerchNotUsedNote what="changes made to collections here" />

    <MpFilterTabs v-if="needing.size || tab !== 'all'" v-model="tab" :tabs="tabs" aria-label="Collections" />

    <v-card flat border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:quick-filter-value="filterType"
        :quick-filter="filterTypeQuickFilter"
        v-model:search="search"
        search-placeholder="Filter collections…"
        :total-count="shownCollections.length"
      />

      <v-data-table
        :headers="visibleHeaders"
        :items="shownCollections"
        :search="search"
        no-filter
        item-value="id"
        hover
        density="comfortable"
        :items-per-page="20"
        fixed-header
        class="flex-grow-1"
      >
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status === 'active' ? 'Active' : 'Inactive'" type="general" size="sm" />
        </template>

        <template #item.name="{ item }">
          <router-link class="font-weight-bold text-body-2 text-primary collection-link" :class="{ 'text-break': !isVisible('filterType') }" :to="collectionRoute(item)">{{ item.name }}</router-link>
          <div v-for="issue in issuesById.get(item.id)" :key="issue.kind" class="text-caption" :class="isItsOwn(issue) ? 'collection-issue' : 'text-medium-emphasis'">{{ textOf(issue).short }}</div>
          <!-- What has no room for its own column is said here. -->
          <div v-if="!isVisible('products') && !links.liveOnly && productsIn(item) !== null" class="text-caption text-medium-emphasis">{{ countLabel(productsIn(item)!, 'product') }}</div>
          <div v-if="!isVisible('filterType')" class="text-caption text-medium-emphasis">{{ COLLECTION_FILTER_LABELS[item.filterType] }}</div>
          <div v-if="!isVisible('updatedAt') && updatedOf(item)" class="text-caption text-medium-emphasis">Updated {{ updatedOf(item) }}</div>
        </template>

        <template #item.filterType="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ COLLECTION_FILTER_LABELS[item.filterType] }}</span>
        </template>

        <template #item.updatedAt="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ updatedOf(item) }}</span>
        </template>

        <template #item.products="{ item }">
          <span class="text-body-2" :class="{ 'text-medium-emphasis': productsIn(item) === null }">{{ productsIn(item) ?? '—' }}</span>
        </template>

        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Collection actions" :item-label="item.name">
            <MpMenuItem icon="pencil" title="Edit collection" @click="editCollection(item)" />
            <MpMenuItem icon="pin" title="Edit pins" @click="editPins(item)" />
            <MpMenuItem icon="copy" title="Duplicate" @click="duplicate(item)" />
            <MpMenuItem
              :icon="item.status === 'active' ? 'circle-pause' : 'circle-play'"
              :title="item.status === 'active' ? 'Disable' : 'Enable'"
              @click="onToggle(item)"
            />
            <!-- A collection of the store's own catalogue is there while the store has it: it is disabled, not deleted. -->
            <template v-if="!isCatalogueCollection(item.id)">
              <v-divider class="my-1" />
              <MpMenuItem icon="trash-2" title="Delete" danger @click="askDelete(item)" />
            </template>
          </MpRowActionsMenu>
        </template>

        <template #no-data>
          <MpEmptyState
            :emphasis="filtering ? 'default' : 'prominent'"
            illustration="empty-products"
            icon="layers"
            :title="noneNeeding ? 'Nothing needs attention' : filtering ? 'No collections match' : 'No collections yet'"
            :description="noneNeeding ? 'Collections that no longer match the store show here.' : filtering ? 'Try a different keyword or clear filters.' : 'Create your first smart collection to start merchandising.'"
            :action-label="!filtering ? 'Create collection' : undefined"
            action-icon="plus"
            @action="openCreate"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Create collection drawer -->
    <MpDrawerWrapper v-model="createDrawer" title="Create collection" subtitle="Add a smart collection to this store">
      <MpFormGrid>
        <v-text-field
          v-model="newCollection.name"
          label="Collection name *"
          placeholder="collections/summer-sale"
          autofocus
        />
        <v-select
          v-model="newCollection.filterType"
          label="Filter type"
          :items="[
            { title: 'Manual — curate products by hand', value: 'manual' },
            { title: 'Synced — mirrors your store platform', value: 'synced' },
          ]"
          hint="Manual collections can be pinned and merchandised in Default Merchandising"
          persistent-hint
        />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="createDrawer = false">Cancel</v-btn>
        <v-btn
          color="primary"
          variant="flat"
          class="text-none"
          prepend-icon="plus"
          :disabled="!newCollection.name.trim()"
          @click="submitCreate"
        >
          Create collection
        </v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      v-model="confirmDeleteOpen"
      title="Delete collection?"
      :message="`“${pendingDelete?.name}” will be permanently deleted. This cannot be undone.`"
      :consequences="deleteUses"
      confirm-label="Delete"
      danger
      @confirm="doDelete"
    />

  </div>
</template>

<style scoped>
.collection-issue {
  color: var(--warn-ink);
}

.collection-link {
  text-decoration: none;
}
.collection-link:hover {
  text-decoration: underline;
}
.collection-link:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  border-radius: var(--mp-radius-4);
}
</style>
