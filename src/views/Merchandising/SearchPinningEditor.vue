<script setup lang="ts">
import { countLabel } from '@/merchandising/countLabel'
import { movedTo } from '@/merchandising/pinHealth'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { limitSentence } from '@/plg/merchandising'
import { useMerchLinks } from '@/composables/useMerchLinks'
import MpAlert from '@/components/MpAlert.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'
import MerchProductCard from '@/components/merchandising/MerchProductCard.vue'
import { useToast } from '@/composables/useToast'
import { useCommerceStore } from '@/stores/useCommerce'
import { catalogFor } from '@/storefront/catalog'
import { meaningWords, searchStore } from '@/storefront/search'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { usePinHealth } from '@/composables/usePinHealth'
import MerchPinHistory from '@/components/merchandising/MerchPinHistory.vue'
import MerchPinIssues from '@/components/merchandising/MerchPinIssues.vue'
import {
  useMerchandisingStore,
  MERCH_SORT_OPTIONS,
  sortMerchProducts,
  type MerchSortKey,
} from '@/stores/useMerchandising'

// Search-query pin editor (Findify "Search ▸ Pinning ▸ create"): the query's
// live results are merchandised by pinning products to ranked top positions.
// Same two-pane pattern as the collection PinningEditor, keyed by query.
const route = useRoute()
const links = useMerchLinks()
const router = useRouter()
const store = useMerchandisingStore()
const toast = useToast()

// Channel-scoped routes — this editor only mounts inside the merchandising shell.
const listRoute = computed(() => (links.to('MerchandisingChannelSearchDefaults', {}, { tab: 'pinning' })))

/* ── Mode: edit existing pin or create a new one ──────────────── */
const pinId = computed(() => String(route.params.pinId))
const isNew = computed(() => pinId.value === 'new')
const pin = computed(() => (isNew.value ? null : store.getSearchPin(pinId.value)))
const notFound = computed(() => !isNew.value && !pin.value)

/* ── Editable state (committed to the store on Save) ──────────── */
const query = ref<string>(pin.value?.query ?? (typeof route.query.q === 'string' ? route.query.q : ''))
const pinnedIds = ref<string[]>([...(pin.value?.pinnedProductIds ?? [])])
const savedSnapshot = ref(JSON.stringify({ q: query.value, p: pinnedIds.value }))

const dirty = computed(() => JSON.stringify({ q: query.value, p: pinnedIds.value }) !== savedSnapshot.value)
// Search uses one pin for a query, whatever its capitals or small words: a second for the same one would never be read.
const meant = (text: string) => meaningWords(text).join(' ')
const existing = computed(() => (query.value.trim() && (isNew.value || meant(query.value) !== meant(pin.value?.query ?? ''))
  ? store.searchPinList.find((p) => p.id !== pinId.value && meant(p.query) === meant(query.value))
  : undefined))
const canSave = computed(() => dirty.value && !!query.value.trim() && !existing.value)

// Its link goes to the pins that are there. A new form with nothing pinned yet need not ask on the way.
const nothingToLose = computed(() => isNew.value && existing.value && !pinnedIds.value.length)

// Sidebar links and the header Back used to drop unsaved pin edits without a word.
const { confirmLeave, allowNextLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } =
  // Gone since (deleted in another tab): nothing left to lose, and the question is not on that page.
  useDirtyLeaveGuard(computed(() => dirty.value && !notFound.value && !nothingToLose.value), { title: 'Discard this pin?', message: 'Your pin changes are not saved. Leaving now discards them.' })

/* ── Product panes ────────────────────────────────────────────── */
// The unpinned pane mocks the query's search results: products matching the
// query term (all products when the query matches nothing, so the pane stays
// usable while the merchant is still typing).
const resultsFilter = ref('')
const sortKey = ref<MerchSortKey>('popularity')

const pinnedProducts = computed(() =>
  pinnedIds.value
    .map((id) => store.merchProductList.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => !!p),
)

const hits = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return store.merchProductList
  // A store with its own products shows what its shoppers get for the query, before any pin.
  return store.ownData
    ? searchStore(q, catalogFor(useCommerceStore().products, store.activeChannelId), { ...store.searchRulesFor(store.activeChannelId), pins: [] })
        .products.flatMap((found) => store.merchProductList.find((p) => p.id === String(found.id)) ?? [])
    // A sample store has no storefront search: a product is found by its name, category or tags, "lights" finding "light".
    : store.merchProductList.filter((p) => {
        const text = [p.title, p.category, ...p.tags].join(' ').toLowerCase()
        return q.split(/\s+/).every((word) => text.includes(word.replace(/s$/, '')))
      })
})
/** All products when the query finds nothing, so that there is something to pin. */
const queryMatches = computed(() => (hits.value.length ? hits.value : store.merchProductList))

const unpinnedProducts = computed(() => {
  const f = resultsFilter.value.trim().toLowerCase()
  // For such a store the filter box reaches every product, so one the query does not find can still be pinned.
  const pool = f && store.ownData ? store.merchProductList : queryMatches.value
  const rows = pool.filter((p) =>
    !pinnedIds.value.includes(p.id) && (!f || p.title.toLowerCase().includes(f)),
  )
  // Its results keep the order shoppers see until the merchant picks another sort.
  return store.ownData && !f && sortKey.value === 'popularity' ? rows : sortMerchProducts(rows, sortKey.value)
})

/** Saved in another tab: the editor takes it over, and keeps what is being changed here. */
watch(() => pin.value && { q: pin.value.query, p: pin.value.pinnedProductIds }, (kept) => {
  if (!kept) return
  const saved = JSON.parse(savedSnapshot.value) as { q: string; p: string[] }
  if (saved.q === query.value) query.value = kept.q
  if (saved.p.join() === pinnedIds.value.join()) pinnedIds.value = [...kept.p]
  savedSnapshot.value = JSON.stringify(kept)
})

/* ── Pins that no longer work, and earlier saves ─────────────── */
const { pinnedCount, toCheck, replace, unpinIssue, historyOpen, history, restore, nameOf, showsHistory } = usePinHealth({ pinnedIds, rule: () => pin.value, issueOf: (id) => store.pinIssue(id), candidates: () => hits.value.filter((p) => !store.pinIssue(p.id)), onGone: deselect })

/* ── Pin / unpin / select ─────────────────────────────────────── */
const selectedIds = ref<string[]>([])
function deselect(id: string) {
  selectedIds.value = selectedIds.value.filter((s) => s !== id)
}

function pinProduct(id: string) {
  if (!pinnedIds.value.includes(id)) pinnedIds.value.push(id)
  selectedIds.value = selectedIds.value.filter((s) => s !== id)
}

function unpin(id: string) {
  pinnedIds.value = pinnedIds.value.filter((p) => p !== id)
  selectedIds.value = selectedIds.value.filter((s) => s !== id)
}

function toggleSelect(id: string) {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((s) => s !== id)
    : [...selectedIds.value, id]
}

const selectedPinnedCount = computed(() => selectedIds.value.filter((id) => pinnedIds.value.includes(id)).length)
const selectedUnpinnedCount = computed(() => selectedIds.value.length - selectedPinnedCount.value)

function bulkPin() {
  selectedIds.value.forEach((id) => { if (!pinnedIds.value.includes(id)) pinnedIds.value.push(id) })
  selectedIds.value = []
}

function bulkUnpin() {
  pinnedIds.value = pinnedIds.value.filter((id) => !selectedIds.value.includes(id))
  selectedIds.value = []
}

/* ── Drag-to-reorder (pinned pane, native HTML5 DnD) ──────────── */
const dragIndex = ref<number | null>(null)
const dragOverIndex = ref<number | null>(null)

function onDragStart(index: number, event: DragEvent) {
  dragIndex.value = index
  event.dataTransfer?.setData('text/plain', String(index))
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}

function onDragOver(index: number, event: DragEvent) {
  event.preventDefault()
  dragOverIndex.value = index
}

function onDrop(index: number) {
  if (dragIndex.value === null || dragIndex.value === index) { resetDrag(); return }
  pinnedIds.value = movedTo(pinnedIds.value, pinnedProducts.value[dragIndex.value]!.id, pinnedProducts.value[index]!.id)
  resetDrag()
}

function resetDrag() {
  dragIndex.value = null
  dragOverIndex.value = null
}

/* ── Move by menu (the order without a mouse) ─────────────────── */
const announcement = ref('')
function move(id: string, by: -1 | 1) {
  // By the pins on screen: one whose product is gone keeps its place.
  const shown = pinnedProducts.value.map((p) => p.id)
  const at = shown.indexOf(id) + by
  if (shown[at]) pinnedIds.value = movedTo(pinnedIds.value, id, shown[at])
  announcement.value = `${pinnedProducts.value.find((p) => p.id === id)?.title} moved to position ${pinnedProducts.value.findIndex((p) => p.id === id) + 1} of ${shown.length}`
}

/* ── Save / delete ────────────────────────────────────────────── */
const confirmDelete = ref(false)

function save() {
  if (!canSave.value) return
  const payload = { query: query.value.trim(), pinnedProductIds: [...pinnedIds.value] }
  const created = isNew.value ? store.createSearchPin(payload) : undefined
  if (isNew.value && !created) {
    toast.error(limitSentence('search_pins'))
    return
  }
  savedSnapshot.value = JSON.stringify({ q: query.value, p: pinnedIds.value })
  if (created) {
    router.replace(links.to('MerchandisingChannelSearchPinEdit', { pinId: created.id }))
  } else if (pin.value) {
    store.saveSearchPin(pin.value.id, payload)
  }
  toast.success('Pin saved')
}

function performDelete() {
  allowNextLeave()
  if (pin.value) store.deleteSearchPin(pin.value.id)
  router.push(listRoute.value)
}
</script>

<template>
  <div v-if="!notFound" class="h-100 d-flex flex-column gap-4">
    <MpPageHeader
      :title="query.trim() ? `Pins for “${query.trim()}”` : 'New pin'"
      :subtitle="`${pinnedCount(pinnedProducts.length)} pinned · ${countLabel(queryMatches.length, 'result')}`"
      :back-to="listRoute"
    >
      <template #actions>
        <v-btn v-if="showsHistory && !isNew" variant="text" class="text-none" prepend-icon="history" @click="historyOpen = true">History</v-btn>
        <v-btn
          v-if="!isNew"
          variant="flat"
          color="surface"
          class="text-none"
          prepend-icon="trash-2"
          @click="confirmDelete = true"
        >
          Delete
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          class="text-none"
          prepend-icon="check"
          :disabled="!canSave"
          @click="save"
        >
          Save
        </v-btn>
      </template>
    </MpPageHeader>

    <!-- Controls: a workspace toolbar, not a form — compact density and
         `hide-details` are deliberate so the row stays one control tall. -->
    <div class="d-flex align-center gap-3 flex-wrap">
      <v-text-field
        v-model="query"
        aria-label="Search query"
        placeholder="e.g. sale"
        prepend-inner-icon="search"
        hide-details
        class="spin-query"
      />
      <v-spacer class="spin-spacer" />
      <v-text-field
        v-model="resultsFilter"
        :placeholder="store.ownData ? 'Find any product to pin…' : 'Filter results…'"
        aria-label="Filter unpinned results"
        prepend-inner-icon="list-filter"
        hide-details
        clearable
        class="spin-filter"
      />
      <v-select
        v-model="sortKey"
        :items="[...MERCH_SORT_OPTIONS]"
        aria-label="Sort unpinned results"
        hide-details
        class="spin-sort"
      />
    </div>

    <p class="d-sr-only" role="status">{{ announcement }}</p>

    <MpAlert v-if="existing" tone="warning" title="This search already has a pin">
      Each search has one set of pins.
      <router-link class="mp-link" :to="links.to('MerchandisingChannelSearchPinEdit', { pinId: existing.id })">Edit the pins for “{{ existing.query }}”</router-link>
      instead.
    </MpAlert>

    <MerchPinIssues v-if="toCheck.length" :pins="toCheck" @replace="replace" @unpin="unpinIssue" />
    <MerchPinHistory v-model="historyOpen" :history="history" :name-of="nameOf" @restore="restore" />

    <!-- Two-pane grid -->
    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex overflow-hidden spin-workspace">
      <!-- Pinned pane -->
      <section class="spin-pane spin-pane--pinned d-flex flex-column">
        <div class="px-4 py-3 d-flex align-center justify-space-between ga-3">
          <span class="text-subtitle-2 font-weight-bold text-no-wrap">Pinned ({{ pinnedCount(pinnedProducts.length) }})</span>
          <span class="text-caption text-medium-emphasis">Drag, or use a product's menu, to reorder</span>
        </div>
        <v-divider />
        <div class="pa-4 flex-grow-1 overflow-y-auto">
          <div v-if="pinnedProducts.length === 0" class="spin-empty text-center pa-8">
            <v-icon size="28" class="text-medium-emphasis mb-2">pin</v-icon>
            <div class="text-body-2 text-medium-emphasis">
              No pinned products yet. Pin results from the right to fix them at the top of this query.
            </div>
          </div>
          <div v-else class="spin-grid">
            <div
              v-for="(product, index) in pinnedProducts"
              :key="product.id"
              class="spin-draggable"
              :class="{
                'spin-draggable--dragging': dragIndex === index,
                'spin-draggable--over': dragOverIndex === index && dragIndex !== index,
              }"
              draggable="true"
              @dragstart="onDragStart(index, $event)"
              @dragover="onDragOver(index, $event)"
              @drop.prevent="onDrop(index)"
              @dragend="resetDrag"
            >
              <MerchProductCard
                :product="product"
                pinned
                :rank="index + 1"
                :pinned-total="pinnedProducts.length"
                :selected="selectedIds.includes(product.id)"
                @toggle-pin="unpin(product.id)"
                @move="(by) => move(product.id, by)"
                @toggle-select="toggleSelect(product.id)"
              />
            </div>
          </div>
        </div>
      </section>

      <v-divider vertical class="spin-divider" />

      <!-- Results pane -->
      <section class="spin-pane flex-grow-1 d-flex flex-column">
        <div class="px-4 py-3 d-flex align-center justify-space-between">
          <span class="text-subtitle-2 font-weight-bold">Results{{ query.trim() ? ` for “${query.trim()}”` : '' }}</span>
          <span class="text-caption text-medium-emphasis">{{ countLabel(unpinnedProducts.length, 'product') }}</span>
        </div>
        <v-divider />
        <div class="pa-4 flex-grow-1 overflow-y-auto">
          <MpEmptyState
            v-if="unpinnedProducts.length === 0"
            icon="scan-search"
            title="No results match"
            description="Try a different filter term."
            class="py-8"
          />
          <div v-else class="spin-grid">
            <MerchProductCard
              v-for="product in unpinnedProducts"
              :key="product.id"
              :product="product"
              :selected="selectedIds.includes(product.id)"
              @toggle-pin="pinProduct(product.id)"
              @toggle-select="toggleSelect(product.id)"
            />
          </div>
        </div>
      </section>
    </v-card>

    <MpFloatingBulkBar :count="selectedIds.length" @clear="selectedIds = []">
      <v-btn
        v-if="selectedUnpinnedCount > 0"
        variant="flat"
        color="surface"
        size="small"
        class="text-none"
        prepend-icon="pin"
        rounded="lg"
        @click="bulkPin"
      >
        Pin selected
      </v-btn>
      <v-btn
        v-if="selectedPinnedCount > 0"
        variant="flat"
        color="surface"
        size="small"
        class="text-none"
        prepend-icon="pin-off"
        rounded="lg"
        @click="bulkUnpin"
      >
        Unpin selected
      </v-btn>
    </MpFloatingBulkBar>

    <MpConfirmDialog
      v-model="confirmDelete"
      title="Delete this pin?"
      :message="`Pinned products for “${query.trim()}” will no longer be fixed to the top of search results.`"
      confirm-label="Delete pin"
      danger
      @confirm="performDelete"
    />

    <MpConfirmDialog
      v-model="confirmLeave"
      danger
      :title="leaveTitle"
      :message="leaveMessage"
      :confirm-label="leaveConfirmLabel"
      @confirm="discardAndLeave"
    />

  </div>

  <div v-else class="pa-10">
    <MpErrorState
      emphasis="prominent"
      illustration="not-found"
      title="Pin not found"
      description="This pin may have been deleted, or the link is incorrect."
      action-label="Back to Pinning"
      action-icon="arrow-left"
      @action="router.push(listRoute)"
    />
  </div>
</template>

<style scoped>
.spin-query {
  width: var(--mp-component-toolbar-searchWidth);
  flex: 0 0 auto;
}

.spin-filter {
  width: 240px;
  flex: 0 0 auto;
}

.spin-sort {
  width: 210px;
  flex: 0 0 auto;
}

.spin-workspace {
  min-height: 480px;
}

.spin-pane {
  min-width: 0;
  flex: 1 1 50%;
}

.spin-divider {
  opacity: 0.6;
  border-style: dashed;
}

.spin-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 12px;
}

.spin-draggable {
  cursor: grab;
}

.spin-draggable:active {
  cursor: grabbing;
}

.spin-draggable--dragging {
  opacity: 0.4;
}

.spin-draggable--over {
  outline: 2px dashed rgb(var(--v-theme-primary));
  outline-offset: 2px;
  border-radius: 12px;
}

.spin-empty {
  border: 1px dashed rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 12px;
}

/* The store rail takes its share of the window: the two panes stack until lg, and the controls share
   their line. */
@media (max-width: 1279.98px) {
  .spin-workspace {
    flex-direction: column;
  }

  .spin-divider {
    display: none;
  }

  .spin-pane--pinned {
    border-bottom: 1px dashed rgba(var(--v-border-color), var(--v-border-opacity));
  }

  .spin-spacer {
    display: none;
  }

  .spin-query,
  .spin-filter,
  .spin-sort {
    flex: 1 1 calc(2 * var(--mp-space-80));
  }
}
</style>
