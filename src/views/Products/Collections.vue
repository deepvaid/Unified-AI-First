<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  useProductExtrasStore, formatStamp,
  type Collection, type CollectionType, type CollectionStatus,
} from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { conditionsLine } from '@/commerce/collectionRules'
import { useCollectionProducts } from '@/composables/useCollectionProducts'
import { useToast } from '@/composables/useToast'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpSplitButton, { type SplitButtonItem } from '@/components/MpSplitButton.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'

/**
 * Product collections — automated (rule-driven) or manual groupings used for
 * storefront merchandising. Rebuilt from UAT; see docs/rebuild/collections/.
 */
const store = useProductExtrasStore()
const salesChannels = useSalesChannelsStore()
const { held } = useCollectionProducts()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const accountId = computed(() => String(route.params.accountId))
const basePath = computed(() => `/commerce/${accountId.value}/products/collections`)

/** The store a demo store's collection belongs to, by name; '' for the account's own collections. */
const storeName = (collection: Collection) => salesChannels.getChannel(accountId.value, collection.salesChannels[0])?.name ?? ''

const search = ref('')
const typeFilter = ref<'All types' | CollectionType>('All types')
// Status is the promoted filter: a multi-select pill in the toolbar rather
// than a single-value select, so several values can be compared at once.
const statusQuickFilter = {
  key: 'status',
  label: 'Status',
  options: (['Active', 'Inactive']).map((v) => ({ label: v, value: v })),
}
const statusFilter = ref<string[]>([])
const parentFilter = ref<'All parents' | string>('All parents')
const selected = ref<number[]>([])

const headers = [
  { title: 'Title', key: 'title', sortable: true, minWidth: '180px' },
  { title: 'Handle', key: 'handle', sortable: true, hideBelow: 'lg' as const },
  { title: 'Type', key: 'type', sortable: true, hideBelow: 'md' as const },
  { title: 'Products', key: 'productCount', align: 'end' as const, sortable: true, hideBelow: 'md' as const },
  { title: 'Status', key: 'status', sortable: true, hideBelow: 'sm' as const },
  { title: 'Store', key: 'store', sortable: false, hideBelow: 'lg' as const },
  { title: 'Updated at', key: 'updatedAt', sortable: true, hideBelow: 'lg' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 56 },
]
const hiddenColumns = ref<string[]>([])
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers, hiddenColumns)
/** The table is too narrow for this column, which then reads under the name. One turned off in the column menu stays off. */
const folded = (key: string) => !isVisible(key) && !hiddenColumns.value.includes(key)

const parents = computed(() => Array.from(new Set(store.collections.map((c) => c.parent))))

/** What each collection holds right now: its count and its pictures come from the same products, a picture they share shown once. */
const PICTURES = 3
const rows = computed(() => store.collections.map((c) => {
  const { count, pictures } = held(c)
  return { ...c, productCount: count, pictures: [...new Set(pictures)].slice(0, PICTURES) }
}))

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return rows.value.filter((c) => {
    const byTerm = !term || c.title.toLowerCase().includes(term) || c.handle.toLowerCase().includes(term)
      || storeName(c).toLowerCase().includes(term)
    const byType = typeFilter.value === 'All types' || c.type === typeFilter.value
    const byStatus = !statusFilter.value.length || statusFilter.value.includes(c.status)
    const byParent = parentFilter.value === 'All parents' || c.parent === parentFilter.value
    return byTerm && byType && byStatus && byParent
  })
})

const hasFilters = computed(() =>
  Boolean(search.value) || typeFilter.value !== 'All types'
  || statusFilter.value.length || parentFilter.value !== 'All parents',
)

function clearFilters() {
  search.value = ''
  typeFilter.value = 'All types'
  statusFilter.value = []
  parentFilter.value = 'All parents'
}

const activeFilterEntries = computed(() => {
  const entries: Array<{ key: string; label: string }> = []
  if (typeFilter.value !== 'All types') entries.push({ key: 'type', label: `Type: ${typeFilter.value}` })
  if (statusFilter.value.length) entries.push({ key: 'status', label: `Status: ${statusFilter.value.join(', ')}` })
  if (parentFilter.value !== 'All parents') entries.push({ key: 'parent', label: `Parent: ${parentFilter.value}` })
  return entries
})

function removeFilter(key: string) {
  if (key === 'type') typeFilter.value = 'All types'
  if (key === 'status') statusFilter.value = []
  if (key === 'parent') parentFilter.value = 'All parents'
}

function ruleSummary(collection: Collection): string {
  return collection.type === 'Automated' ? conditionsLine(collection.rules, collection.matchMode) : ''
}

// ── Create / edit ───────────────────────────────────────────────────
const newCollectionActions: SplitButtonItem[] = [
  { key: 'Automated', icon: 'wand-sparkles', title: 'Automated collection', subtitle: 'Products join automatically when they match your rules' },
  { key: 'Manual', icon: 'hand', title: 'Manual collection', subtitle: 'You pick the exact products it contains' },
]

function createCollection(type: CollectionType) {
  router.push(`${basePath.value}/new?type=${type === 'Automated' ? 'automated' : 'manual'}`)
}

function openEdit(collection: Collection) {
  router.push(`${basePath.value}/${collection.id}`)
}

// ── Delete ──────────────────────────────────────────────────────────
const confirmDelete = ref(false)
const pendingDelete = ref<Collection | null>(null)

function askDelete(collection: Collection) {
  pendingDelete.value = collection
  confirmDelete.value = true
}

function doDelete() {
  if (!pendingDelete.value) return
  store.deleteCollection(pendingDelete.value.id)
  selected.value = selected.value.filter((id) => id !== pendingDelete.value?.id)
  toast.success('Collection deleted')
  pendingDelete.value = null
}

// ── Bulk actions ────────────────────────────────────────────────────
const confirmBulkDelete = ref(false)

function bulkStatus(status: CollectionStatus) {
  store.setCollectionsStatus(selected.value, status)
  toast.success(`${selected.value.length} collection${selected.value.length === 1 ? '' : 's'} set to ${status.toLowerCase()}`)
  selected.value = []
}

function doBulkDelete() {
  const count = selected.value.length
  store.deleteCollections(selected.value)
  selected.value = []
  toast.success(`${count} collection${count === 1 ? '' : 's'} deleted`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <MpPageHeader
      eyebrow="Products"
      title="Collections"
      :subtitle="store.collections.length ? `${store.collections.length} collection${store.collections.length === 1 ? '' : 's'} across ${parents.length} parent${parents.length === 1 ? '' : 's'}` : undefined"
    >
      <template #actions>
        <MpSplitButton
          label="New collection"
          icon="plus"
          emphasis="prominent"
          :items="newCollectionActions"
          @select="(key) => createCollection(key as CollectionType)"
        />
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="store.collections.length"
        v-model:quick-filter-value="statusFilter"
        :quick-filter="statusQuickFilter"
        v-model:search="search"
        v-model:hidden-columns="hiddenColumns"
        title="All collections"
        search-placeholder="Search title, handle or store"
        :total-count="filtered.length"
        :active-filters="activeFilterEntries"
        :headers="headers"
        @remove-filter="removeFilter"
        @clear-filters="clearFilters"
      >
        <!-- Filter drawer: `hide-details` is deliberate — a table filter never
             carries a hint, and the drawer is a dense surface. -->
        <template #filter-content>
          <MpFormSection title="Filter by" />
          <MpFormGrid>
            <v-select v-model="typeFilter" :items="['All types', 'Automated', 'Manual']" label="Type" hide-details />
            <v-select v-model="parentFilter" :items="['All parents', ...parents]" label="Parent collection" hide-details />
          </MpFormGrid>
        </template>
      </MpDataTableToolbar>

      <v-data-table
        v-model="selected"
        :headers="visibleHeaders"
        :items="filtered"
        :hide-default-header="!store.collections.length"
        :hide-default-footer="!store.collections.length"
        :items-per-page="10"
        item-value="id"
        show-select
        hover
        density="comfortable"
        fixed-header
        class="flex-grow-1"
      >
        <template #header.data-table-select="{ allSelected, selectAll, someSelected }">
          <v-checkbox-btn
            :model-value="allSelected"
            :indeterminate="someSelected && !allSelected"
            :aria-checked="undefined"
            aria-label="Select all rows"
            @update:model-value="selectAll(!allSelected)"
          />
        </template>
        <template #item.data-table-select="{ internalItem, isSelected, toggleSelect }">
          <v-checkbox-btn
            :model-value="isSelected(internalItem)"
            :aria-label="`Select ${internalItem.raw.title}`"
            @update:model-value="toggleSelect(internalItem)"
          />
        </template>
        <template #item.title="{ item }">
          <div class="py-1">
            <router-link :to="`${basePath}/${item.id}`" class="mp-link text-body-2 text-break">{{ item.title }}</router-link>
            <div class="text-caption text-medium-emphasis">
              {{ item.parent }}<template v-if="folded('store') && storeName(item)"> · {{ storeName(item) }}</template><template v-if="ruleSummary(item)"> · {{ ruleSummary(item) }}</template>
            </div>
            <!-- What has no room for its own column is said here. -->
            <div v-if="folded('productCount')" class="d-flex align-center flex-wrap ga-1 mt-1">
              <v-avatar v-for="(picture, n) in item.pictures" :key="n" size="32" rounded="lg" class="border flex-shrink-0">
                <v-img v-if="picture" :src="picture" alt="" cover />
                <v-icon v-else size="16" class="text-medium-emphasis">image</v-icon>
              </v-avatar>
              <span class="text-caption text-medium-emphasis text-no-wrap" :class="{ 'ml-1': item.productCount }">{{ item.productCount || 'No' }} {{ item.productCount === 1 ? 'product' : 'products' }}</span>
            </div>
            <div v-if="folded('status')" class="mt-1"><MpStatusChip :status="item.status" type="general" size="sm" /></div>
          </div>
        </template>
        <template #item.handle="{ item }">
          <span class="col-mono text-no-wrap text-body-2 text-medium-emphasis">{{ item.handle }}</span>
        </template>
        <template #item.type="{ item }">
          <v-chip size="small" variant="tonal" :color="item.type === 'Automated' ? 'primary' : 'secondary'" label>
            <v-icon start size="16">{{ item.type === 'Automated' ? 'wand-sparkles' : 'hand' }}</v-icon>
            {{ item.type }}
          </v-chip>
        </template>
        <template #item.productCount="{ item }">
          <div v-if="item.productCount" class="d-flex align-center justify-end ga-1">
            <v-avatar v-for="(picture, n) in item.pictures" :key="n" size="40" rounded="lg" class="border flex-shrink-0">
              <v-img v-if="picture" :src="picture" alt="" cover />
              <v-icon v-else size="16" class="text-medium-emphasis">image</v-icon>
            </v-avatar>
            <span class="col-count text-body-2 font-weight-medium">{{ item.productCount }}</span>
          </div>
          <span v-else class="text-body-2 text-medium-emphasis text-no-wrap">No products</span>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="general" size="sm" />
        </template>
        <template #item.store="{ item }">
          <span class="text-body-2">{{ storeName(item) || '—' }}</span>
        </template>
        <template #item.updatedAt="{ item }">
          <!-- The day and the time on a line each, so neither breaks in the middle. -->
          <div v-for="part in formatStamp(item.updatedAt).split(' at ')" :key="part" class="text-body-2 text-medium-emphasis text-no-wrap">{{ part }}</div>
        </template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Collection actions" :item-label="item.title">
            <MpMenuItem icon="pencil" title="Edit" @click="openEdit(item)" />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="askDelete(item)" />
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
            :emphasis="hasFilters ? 'default' : 'prominent'"
            illustration="empty-products"
            icon="folder"
            :title="hasFilters ? 'No collections match your filters' : 'No collections yet'"
            :description="hasFilters ? 'Try a different search term or clear your filters.' : 'Collections group products for storefront merchandising and navigation.'"
            :action-label="hasFilters ? 'Clear filters' : 'New automated collection'"
            :action-icon="hasFilters ? 'x' : 'plus'"
            @action="hasFilters ? clearFilters() : createCollection('Automated')"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpFloatingBulkBar :count="selected.length" :total="filtered.length" @clear="selected = []">
      <v-btn variant="text" class="text-none" prepend-icon="circle-check" @click="bulkStatus('Active')">Set active</v-btn>
      <v-btn variant="text" class="text-none" prepend-icon="circle-pause" @click="bulkStatus('Inactive')">Set inactive</v-btn>
      <v-btn variant="text" class="text-none text-error" prepend-icon="trash-2" @click="confirmBulkDelete = true">Delete</v-btn>
    </MpFloatingBulkBar>

    <MpConfirmDialog
      v-model="confirmDelete"
      title="Delete this collection?"
      :message="`“${pendingDelete?.title}” is removed from your storefront. Its products aren't deleted.`"
      confirm-label="Delete collection"
      danger
      @confirm="doDelete"
    />

    <MpConfirmDialog
      v-model="confirmBulkDelete"
      title="Delete selected collections?"
      :message="`${selected.length} collection${selected.length === 1 ? '' : 's'} will be removed from your storefront. Their products aren't deleted.`"
      confirm-label="Delete collections"
      danger
      @confirm="doBulkDelete"
    />
  </div>
</template>

<style scoped>
.col-mono {
  font-family: var(--mp-fontFamily-mono);
}

/* As wide for 6 as for 40, so the pictures line up down the column. */
.col-count {
  min-width: var(--mp-space-28);
  font-variant-numeric: tabular-nums;
}
</style>
