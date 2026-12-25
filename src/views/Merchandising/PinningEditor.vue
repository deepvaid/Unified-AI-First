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
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'
import MerchProductCard from '@/components/merchandising/MerchProductCard.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { useToast } from '@/composables/useToast'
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
import MerchNotUsedNote from './MerchNotUsedNote.vue'

const route = useRoute()
const links = useMerchLinks()
const router = useRouter()
const store = useMerchandisingStore()
const toast = useToast()

// Channel-scoped routes — this editor only mounts inside the merchandising shell.
const listRoute = computed(() => (links.to('MerchandisingChannelDefaults')))

/* ── Mode: edit existing rule or create a new one ─────────────── */
const ruleId = computed(() => String(route.params.ruleId))
const isNew = computed(() => ruleId.value === 'new')
const rule = computed(() => (isNew.value ? null : store.getPinningRule(ruleId.value)))
const notFound = computed(() => !isNew.value && !rule.value)

/* ── Editable state (committed to the store on Save) ──────────── */
const collectionId = ref<string>(
  rule.value?.collectionId
  ?? (typeof route.query.collection === 'string' ? route.query.collection : ''),
)
const pinnedIds = ref<string[]>([...(rule.value?.pinnedProductIds ?? [])])
const savedSnapshot = ref(JSON.stringify({ c: collectionId.value, p: pinnedIds.value }))

const dirty = computed(() => JSON.stringify({ c: collectionId.value, p: pinnedIds.value }) !== savedSnapshot.value)
// A collection has one pinning rule: a second one would leave two lists for the same page.
const existing = computed(() => (isNew.value ? store.pinningRuleList.find((r) => r.collectionId === collectionId.value) : undefined))
const canSave = computed(() => dirty.value && !!collectionId.value && !existing.value)

// Its link goes to the pins that are there. A new form with nothing pinned yet need not ask on the way.
const nothingToLose = computed(() => existing.value && !pinnedIds.value.length)

// Sidebar links and the header Back used to drop unsaved pinning edits without a word.
const { confirmLeave, allowNextLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } =
  // Gone since (deleted in another tab): nothing left to lose, and the question is not on that page.
  useDirtyLeaveGuard(computed(() => dirty.value && !notFound.value && !nothingToLose.value), { title: 'Discard this pinning rule?', message: 'Your pinning changes are not saved. Leaving now discards them.' })

const collectionOptions = computed(() => store.collectionChoices([collectionId.value]))
const collectionName = computed(() => (collectionId.value ? store.collectionName(collectionId.value) : 'New pinning rule'))

/* ── Product panes ────────────────────────────────────────────── */
const search = ref('')
const sortKey = ref<MerchSortKey>('popularity')

const pinnedProducts = computed(() =>
  pinnedIds.value
    .map((id) => store.merchProductList.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => !!p),
)

const unpinnedProducts = computed(() => {
  const q = search.value.trim().toLowerCase()
  const rows = store.collectionProducts(collectionId.value).filter((p) =>
    !pinnedIds.value.includes(p.id) && (!q || p.title.toLowerCase().includes(q)),
  )
  return sortMerchProducts(rows, sortKey.value)
})

/** Saved in another tab: the editor takes it over, and keeps what is being changed here. */
watch(() => rule.value?.pinnedProductIds, (ids) => {
  if (!ids) return
  const saved = JSON.parse(savedSnapshot.value) as { p: string[] }
  if (saved.p.join() === ids.join()) return
  if (saved.p.join() === pinnedIds.value.join()) pinnedIds.value = [...ids]
  savedSnapshot.value = JSON.stringify({ ...saved, p: ids })
})

/* ── Pins that no longer work, and earlier saves ─────────────── */
const held = computed(() => store.idsHeldBy(collectionId.value))
const { pinnedCount, toCheck, replace, unpinIssue, historyOpen, history, restore, nameOf, showsHistory } = usePinHealth({ pinnedIds, rule: () => rule.value, issueOf: (id) => store.pinIssue(id, held.value), candidates: () => store.collectionProducts(collectionId.value), onGone: deselect })

/* ── Pin / unpin / select ─────────────────────────────────────── */
const selectedIds = ref<string[]>([])
function deselect(id: string) {
  selectedIds.value = selectedIds.value.filter((s) => s !== id)
}

function pin(id: string) {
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
  const created = isNew.value ? store.createPinningRule(collectionId.value) : undefined
  if (isNew.value && !created) {
    toast.error(limitSentence('collection_pins'))
    return
  }
  savedSnapshot.value = JSON.stringify({ c: collectionId.value, p: pinnedIds.value })
  if (created) {
    store.savePinningRule(created.id, { collectionId: collectionId.value, pinnedProductIds: pinnedIds.value })
    router.replace(links.to('MerchandisingChannelPinning', { ruleId: created.id }))
  } else if (rule.value) {
    store.savePinningRule(rule.value.id, { collectionId: collectionId.value, pinnedProductIds: pinnedIds.value })
  }
  toast.success('Pinning rule saved')
}

function performDelete() {
  allowNextLeave()
  if (rule.value) store.deletePinningRule(rule.value.id)
  confirmDelete.value = false
  router.push(listRoute.value)
}
</script>

<template>
  <div v-if="!notFound" class="h-100 d-flex flex-column gap-4">
    <MpPageHeader
      :title="collectionName"
      :subtitle="`${pinnedCount(pinnedProducts.length)} pinned · ${countLabel(store.collectionProducts(collectionId).length, 'product')}`"
      :back-to="listRoute"
    >
      <template #actions>
        <v-btn v-if="showsHistory && !isNew" variant="text" class="text-none" prepend-icon="history" @click="historyOpen = true">History</v-btn>
        <v-btn
          v-if="!isNew"
          variant="outlined"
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
      <v-select
        v-model="collectionId"
        :items="collectionOptions"
        aria-label="Collection"
        placeholder="Collection"
        hide-details
        :disabled="!isNew"
        class="pin-collection-select"
      />
      <v-spacer class="pin-spacer" />
      <v-text-field
        v-model="search"
        placeholder="Search unpinned products…"
        aria-label="Search unpinned products"
        prepend-inner-icon="search"
        hide-details
        clearable
        class="pin-search"
      />
      <v-select
        v-model="sortKey"
        :items="[...MERCH_SORT_OPTIONS]"
        aria-label="Sort unpinned products"
        hide-details
        class="pin-sort"
      />
    </div>

    <p class="d-sr-only" role="status">{{ announcement }}</p>

    <MerchNotUsedNote what="collection pins" />
    <MpAlert v-if="existing" tone="warning" title="This collection already has a pinning rule">
      Each collection has one pinning rule.
      <router-link class="mp-link" :to="links.to('MerchandisingChannelPinning', { ruleId: existing.id })">Edit the pins of {{ collectionName }}</router-link>
      instead.
    </MpAlert>

    <MerchPinIssues v-if="toCheck.length" :pins="toCheck" @replace="replace" @unpin="unpinIssue" />
    <MerchPinHistory v-model="historyOpen" :history="history" :name-of="nameOf" @restore="restore" />

    <!-- Two-pane grid -->
    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex overflow-hidden pin-workspace">
      <!-- Pinned pane -->
      <section class="pin-pane pin-pane--pinned d-flex flex-column">
        <div class="pin-pane__head px-4 py-3 d-flex align-center justify-space-between ga-3">
          <h2 class="mp-section-title text-no-wrap">Pinned ({{ pinnedCount(pinnedProducts.length) }})</h2>
          <span class="text-caption text-medium-emphasis">Drag, or use a product's menu, to reorder</span>
        </div>
        <v-divider />
        <div class="pin-pane__body pa-4 flex-grow-1 overflow-y-auto">
          <MpEmptyState
            v-if="pinnedProducts.length === 0"
            icon="pin"
            title="No pinned products yet"
            description="Pin products from the right to fix their position at the top of this collection."
          />
          <div v-else class="pin-grid">
            <div
              v-for="(product, index) in pinnedProducts"
              :key="product.id"
              class="pin-draggable"
              :class="{
                'pin-draggable--dragging': dragIndex === index,
                'pin-draggable--over': dragOverIndex === index && dragIndex !== index,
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

      <v-divider vertical class="pin-divider" />

      <!-- Unpinned pane -->
      <section class="pin-pane flex-grow-1 d-flex flex-column">
        <div class="pin-pane__head px-4 py-3 d-flex align-center justify-space-between">
          <h2 class="mp-section-title">Unpinned</h2>
          <span class="text-caption text-medium-emphasis">{{ countLabel(unpinnedProducts.length, 'product') }}</span>
        </div>
        <v-divider />
        <div class="pin-pane__body pa-4 flex-grow-1 overflow-y-auto">
          <MpEmptyState
            v-if="unpinnedProducts.length === 0"
            icon="scan-search"
            title="No products match"
            description="Try a different search term."
          />
          <div v-else class="pin-grid">
            <MerchProductCard
              v-for="product in unpinnedProducts"
              :key="product.id"
              :product="product"
              :selected="selectedIds.includes(product.id)"
              @toggle-pin="pin(product.id)"
              @toggle-select="toggleSelect(product.id)"
            />
          </div>
        </div>
      </section>
    </v-card>

    <MpFloatingBulkBar :count="selectedIds.length" @clear="selectedIds = []">
      <v-btn
        v-if="selectedUnpinnedCount > 0"
        variant="text"
        size="small"
        class="text-none"
        prepend-icon="pin"
        @click="bulkPin"
      >
        Pin selected
      </v-btn>
      <v-btn
        v-if="selectedPinnedCount > 0"
        variant="text"
        size="small"
        class="text-none"
        prepend-icon="pin-off"
        @click="bulkUnpin"
      >
        Unpin selected
      </v-btn>
    </MpFloatingBulkBar>

    <!-- Delete confirm -->
    <MpConfirmDialog
      :model-value="confirmDelete"
      title="Delete this pinning rule?"
      :message="`Pinned positions for “${collectionName}” will be removed. Products stay in the collection.`"
      confirm-label="Delete rule"
      danger
      @update:model-value="confirmDelete = false"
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

  <MpErrorState
    v-else
    emphasis="prominent"
    illustration="not-found"
    title="Pinning rule not found"
    description="This rule may have been deleted, or the link is incorrect."
    action-label="Back to Default Merchandising"
    action-icon="arrow-left"
    @action="router.push(listRoute)"
  />
</template>

<style scoped lang="scss">
/* Toolbar controls sit on the toolbar width ramp; the workspace fills the
   remaining frame height (the page root is h-100 inside the shell). */
.pin-collection-select,
.pin-search {
  width: var(--mp-component-toolbar-searchWidth);
  flex: 0 0 auto;
}

.pin-sort {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}

.pin-pane {
  min-width: 0;
  flex: 1 1 50%;
}

.pin-divider {
  opacity: 0.6;
  border-style: dashed;
}

.pin-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: var(--mp-space-12);
}

.pin-draggable {
  cursor: grab;
}

.pin-draggable:active {
  cursor: grabbing;
}

.pin-draggable--dragging {
  opacity: 0.4;
}

.pin-draggable--over {
  outline: 2px dashed var(--accent-default);
  outline-offset: 2px;
  border-radius: var(--mp-radius-12);
}

/* The store rail takes its share of the window: the two panes stack until lg, and the controls share
   their line. */
@media (max-width: 1279.98px) {
  .pin-workspace {
    flex-direction: column;
  }

  .pin-divider {
    display: none;
  }

  .pin-pane--pinned {
    border-bottom: 1px dashed var(--border-subtle);
  }

  .pin-spacer {
    display: none;
  }

  .pin-collection-select,
  .pin-search,
  .pin-sort {
    flex: 1 1 calc(2 * var(--mp-space-80));
  }
}
</style>
