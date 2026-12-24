<script setup lang="ts">
import { computed, ref } from 'vue'
import { byDisplayDate } from '@/utils/displayDate'
import { useRouter } from 'vue-router'
import { useMerchLinks } from '@/composables/useMerchLinks'
import MpAlert from '@/components/MpAlert.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { useMerchPackage } from '@/composables/useMerchPackage'
import { ENGINE_FEATURES, limitOf } from '@/plg/merchandising'
import { listed } from '@/plg/plan'
import { useToast } from '@/composables/useToast'
import {
  useMerchandisingStore,
  ENGINE_TYPE_LABELS,
  ENGINE_PAGE_LABELS,
  type EnginePage,
  type EngineType,
  type RecommendationEngine,
} from '@/stores/useMerchandising'
import { matchingRows } from '@/utils/matchingCount'

const links = useMerchLinks()
const router = useRouter()
const store = useMerchandisingStore()
const toast = useToast()
const search = ref('')

// Channel-scoped editor route — this view only mounts inside the merchandising shell.
function engineLocation(id: string) {
  return links.to('MerchandisingChannelEngineEdit', { engineId: id })
}
function openEngine(id: string) {
  router.push(engineLocation(id))
}

const confirmDelete = ref<RecommendationEngine | null>(null)

const { plan, has, engineNote } = useMerchPackage()
/** An engine the store's package leaves out: kept, and not run for shoppers whatever its switch says. */
const isRun = (type: EngineType) => has(ENGINE_FEATURES[type])
/** What a trial may have here: one of each type, but for the types it leaves out. */
const trialNote = computed(() => {
  if (limitOf(plan.value, 'engines') === -1) return ''
  const out = (Object.keys(ENGINE_TYPE_LABELS) as EngineType[]).filter((type) => !isRun(type)).map((type) => ENGINE_TYPE_LABELS[type])
  return `Your free trial includes 1 recommendation engine of each type${out.length ? `, except ${listed(out)}` : ''}.`
})

function performDelete() {
  if (confirmDelete.value) {
    store.deleteEngine(confirmDelete.value.id)
    toast.info(`Engine “${confirmDelete.value.name}” deleted`)
  }
  confirmDelete.value = null
}

function duplicate(engine: RecommendationEngine) {
  const copy = store.duplicateEngine(engine.id)
  if (copy) toast.info(`Engine duplicated as “${copy.name}”`)
}
const filterPage = ref<'all' | EnginePage>('all')

const headers = [
  { title: 'State', key: 'status', sortable: false, width: 150 },
  { title: 'Engine name', key: 'name', sortable: true },
  { title: 'Page', key: 'page', sortable: false, width: 130, hideBelow: 'md' as const },
  { title: 'Type', key: 'type', sortable: false, width: 240, hideBelow: 'md' as const },
  { title: 'Last update', key: 'updatedAt', sortable: true, sort: byDisplayDate, align: 'end' as const, width: 220, hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 64 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

const pageOptions = [
  { title: 'All pages', value: 'all' },
  { title: 'Product', value: 'product' },
  { title: 'Cart', value: 'cart' },
  { title: 'Home', value: 'home' },
]

const typeOptions = computed(() => [
  { title: 'All types', value: 'all' },
  ...Object.entries(ENGINE_TYPE_LABELS).map(([value, title]) => ({ title, value })),
])

// Type is the promoted filter: a multi-select pill in the toolbar rather
// than a single-value select, so several values can be compared at once.
const filterTypeQuickFilter = computed(() => ({
  key: 'type',
  label: 'Type',
  options: typeOptions.value
    .filter((o) => o.value !== 'all')
    .map((o) => ({ label: o.title, value: o.value })),
}))
const filterType = ref<string[]>([])

const hasFilters = computed(() => Boolean(search.value) || filterPage.value !== 'all' || filterType.value.length > 0)
function clearFilters() {
  search.value = ''
  filterPage.value = 'all'
  filterType.value = []
}

const filteredEngines = computed(() => {
  let rows = store.engineList
  if (filterPage.value !== 'all') rows = rows.filter((e) => e.page === filterPage.value)
  if (filterType.value.length) rows = rows.filter((e) => filterType.value.includes(e.type))
  return rows
})
const shownEngines = computed(() => matchingRows(filteredEngines.value, headers, search.value))

const pageColor: Record<EnginePage, string> = {
  product: 'secondary',
  cart: 'info',
  home: 'primary',
  category: 'success',
  custom: 'warning',
}

const typeColor: Record<EngineType, string> = {
  personalized: 'primary',
  popular_products: 'success',
  newest_products: 'info',
  visual_recommendations: 'warning',
  frequently_purchased_together: 'info',
  recently_viewed: 'secondary',
  viewed_together: 'success',
  new_trending: 'warning',
}

function onToggle(engine: RecommendationEngine) {
  store.toggleEngineStatus(engine.id)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Recommendations"
      :subtitle="`Personalized engines running for ${store.activeStore.domain}`"
    >
      <template #actions>
        <v-btn
          color="primary"
          variant="flat"
          class="text-none"
          prepend-icon="plus"
          @click="openEngine('new')"
        >
          New engine
        </v-btn>
      </template>
    </MpPageHeader>

    <!-- Which engine shoppers see, said where the merchant switches them on and off. -->
    <MpAlert v-if="store.ownData" tone="info" live="off">
      On this store, the engine for the <strong>Product</strong> page fills the row under each product. When more than one is on, the first in the list is used.
    </MpAlert>

    <p v-if="trialNote" class="text-body-2 text-medium-emphasis">{{ trialNote }}</p>

    <v-card flat border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:quick-filter-value="filterType"
        :quick-filter="filterTypeQuickFilter"
        v-model:search="search"
        title="All engines"
        search-placeholder="Search engines…"
        :total-count="shownEngines.length"
      >
        <!-- Filter popover: `hide-details` is deliberate — these selects can never
             carry a hint or an error, and the popover is a dense surface. -->
        <template #filter-content>
          <v-select v-model="filterPage" label="Page" hide-details :items="pageOptions" />
        </template>
      </MpDataTableToolbar>

      <v-data-table
        :headers="visibleHeaders"
        :items="shownEngines"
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
          <div v-if="!isRun(item.type)" class="d-flex flex-column">
            <span class="text-caption font-weight-medium text-medium-emphasis">Not running</span>
            <span class="text-caption text-medium-emphasis">{{ engineNote(item.type) }}</span>
          </div>
          <div v-else class="d-flex align-center flex-wrap flex-sm-nowrap gap-2">
            <v-switch
              class="flex-shrink-0"
              :model-value="item.status === 'active'"
              color="success"
              density="compact"
              hide-details
              :aria-label="`Toggle ${item.name}`"
              @update:model-value="onToggle(item)"
            />
            <span
              class="text-caption font-weight-medium"
              :class="item.status === 'active' ? 'text-success' : 'text-medium-emphasis'"
            >
              {{ item.status === 'active' ? 'On' : 'Off' }}
            </span>
          </div>
        </template>

        <template #item.name="{ item }">
          <div class="d-flex flex-column">
            <router-link :to="engineLocation(item.id)" class="mp-link text-body-2" :class="{ 'text-break': !isVisible('type') }">{{ item.name }}</router-link>
            <span class="text-caption text-medium-emphasis">ID: {{ item.id }}</span>
            <!-- What has no room for its own column is said here. -->
            <span v-if="!isVisible('type')" class="text-caption text-medium-emphasis">{{ ENGINE_PAGE_LABELS[item.page] }} · {{ ENGINE_TYPE_LABELS[item.type] }}</span>
            <span v-if="!isVisible('updatedAt')" class="text-caption text-medium-emphasis">Updated {{ item.updatedAt }}</span>
          </div>
        </template>

        <template #item.page="{ item }">
          <v-chip
            size="x-small"
            variant="tonal"
            :color="pageColor[item.page]"
            class="font-weight-medium"
          >
            {{ ENGINE_PAGE_LABELS[item.page] }}
          </v-chip>
        </template>

        <template #item.type="{ item }">
          <v-chip
            size="x-small"
            variant="tonal"
            :color="typeColor[item.type]"
            class="font-weight-medium"
          >
            {{ ENGINE_TYPE_LABELS[item.type] }}
          </v-chip>
        </template>

        <template #item.updatedAt="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ item.updatedAt }}</span>
        </template>

        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Engine actions" :item-label="item.name">
            <MpMenuItem icon="pencil" title="Edit engine" @click="openEngine(item.id)" />
            <MpMenuItem icon="copy" title="Duplicate" :subtitle="engineNote(item.type) || undefined" :disabled="!!engineNote(item.type)" @click="duplicate(item)" />
            <MpMenuItem
              v-if="isRun(item.type)"
              :icon="item.status === 'active' ? 'circle-pause' : 'circle-play'"
              :title="item.status === 'active' ? 'Disable' : 'Enable'"
              @click="onToggle(item)"
            />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="confirmDelete = item" />
          </MpRowActionsMenu>
        </template>

        <template #no-data>
          <MpEmptyState
            :emphasis="hasFilters ? 'default' : 'prominent'"
            illustration="empty-products"
            icon="sparkles"
            :title="hasFilters ? 'No engines match your filters' : 'No engines yet'"
            :description="hasFilters ? 'Try a different keyword or clear your filters.' : 'Create your first recommendation engine to start personalizing the storefront.'"
            :action-label="hasFilters ? 'Clear filters' : 'New engine'"
            :action-icon="hasFilters ? 'x' : 'plus'"
            @action="hasFilters ? clearFilters() : openEngine('new')"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Delete confirm -->
    <MpConfirmDialog
      :model-value="!!confirmDelete"
      :title="`Delete “${confirmDelete?.name}”?`"
      message="The widget stops rendering on the storefront immediately."
      confirm-label="Delete engine"
      danger
      @update:model-value="confirmDelete = null"
      @confirm="performDelete"
    />

  </div>
</template>
