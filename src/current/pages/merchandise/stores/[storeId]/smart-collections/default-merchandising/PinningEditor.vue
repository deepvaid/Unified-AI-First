<script setup lang="ts">
// The pinning rule editor — live …/default-merchandising/pinning/create and pinning/:ruleId/edit
// (docs/current-app/specs/merchandising-unified.md). Live's page: "Choose Collection", Cancel and
// Save, the collection select with its ⓘ, the search and sort of the unpinned products, and the
// Pinned and Unpinned columns. Live's store has no products, so the product card is the design
// system's (pin button, position, "Qty: n"); a product is pinned from its pin button or by dragging
// it across, and pinned products are put in order by dragging. Saving keeps the rule for the visit.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import CurPage from '../../../../../../kit/CurPage.vue'
import MerchProductCard from '@/components/merchandising/MerchProductCard.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import { useToast } from '@/composables/useToast'
import InfoTip from '../../../InfoTip.vue'
import { PRODUCT_SORTS, collectionName, newId, productsOf, sortProducts, useMerchPage, type ProductSort } from '../../../merch'

const props = defineProps<{
  /** The rule being edited; none when a rule is being created. */
  ruleId?: string
}>()

const { merch, trail, rulesAt } = useMerchPage()
const router = useRouter()
const { success } = useToast()

const rule = merch.pinning.find((r) => r.id === props.ruleId)
const missing = !!props.ruleId && !rule

const collectionId = ref(rule?.collectionId ?? '')
const pinnedIds = ref<string[]>([...(rule?.pinned ?? [])])
const saved = JSON.stringify([collectionId.value, pinnedIds.value])
const dirty = computed(() => JSON.stringify([collectionId.value, pinnedIds.value]) !== saved)
const canSave = computed(() => dirty.value && !!collectionId.value && pinnedIds.value.length > 0)

/** A collection has one pinning rule: one that has another's is not offered. */
const collections = computed(() => merch.collections.map((c) => ({
  title: c.name,
  value: c.id,
  props: { disabled: merch.pinning.some((r) => r.collectionId === c.id && r.id !== rule?.id) },
})))
function choose(id: string) {
  collectionId.value = id
  pinnedIds.value = []
}

const search = ref('')
const sort = ref<ProductSort>('popularity')
const inCollection = computed(() => productsOf(merch, collectionId.value))
const pinned = computed(() => pinnedIds.value.flatMap((id) => inCollection.value.find((p) => p.id === id) ?? []))
const unpinned = computed(() => {
  const text = search.value.trim().toLowerCase()
  return sortProducts(inCollection.value.filter((p) => !pinnedIds.value.includes(p.id) && (!text || p.title.toLowerCase().includes(text))), sort.value)
})

const pin = (id: string) => { if (!pinnedIds.value.includes(id)) pinnedIds.value.push(id) }
const unpin = (id: string) => { pinnedIds.value = pinnedIds.value.filter((p) => p !== id) }

// Dragging: an unpinned product onto the Pinned column pins it; a pinned one onto another moves it there.
const dragged = ref<string | null>(null)
const over = ref<string | null>(null)
function dropOn(target: string | null) {
  const id = dragged.value
  dragged.value = over.value = null
  if (!id || id === target) return
  const next = pinnedIds.value.filter((p) => p !== id)
  next.splice(target ? next.indexOf(target) : next.length, 0, id)
  pinnedIds.value = next
}

const leaving = ref(false)
const cancel = () => (dirty.value ? (leaving.value = true) : router.push(rulesAt))
function save() {
  if (rule) Object.assign(rule, { collectionId: collectionId.value, pinned: [...pinnedIds.value] })
  else merch.pinning.push({ id: newId('pin'), collectionId: collectionId.value, pinned: [...pinnedIds.value] })
  success(rule ? 'Pinning rule successfully updated' : 'Pinning rule successfully created')
  router.push(rulesAt)
}
</script>

<template>
  <MpErrorState v-if="missing" icon="pin-off" title="Not Found" description="The page you are trying to access doesn’t exist or has been moved." action-label="Default Merchandising" @action="router.push(rulesAt)" />
  <CurPage
    v-else
    :title="rule ? collectionName(merch, rule.collectionId) : 'Choose Collection'"
    :breadcrumb="trail('Smart Collections', ['Default Merchandising', rulesAt], rule ? 'Edit Pinning Rule' : 'Create Pinning Rule')"
  >
    <template #actions>
      <v-btn variant="text" @click="cancel">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!canSave" @click="save">Save</v-btn>
    </template>

    <div class="d-flex align-center flex-wrap ga-3">
      <!-- A workspace row, not a form: each control is named by its placeholder, with no message line. -->
      <v-select
        :model-value="collectionId || null"
        :items="collections"
        class="pin-control"
        placeholder="Select Collection"
        aria-label="Select Collection"
        hide-details
        :disabled="!!rule"
        @update:model-value="choose"
      >
        <template #append-inner><InfoTip text="Some collections are unavailable because rules are already applied to them." about="Select Collection" /></template>
      </v-select>
      <v-spacer />
      <v-text-field v-model="search" class="pin-control" placeholder="Search unpinned products" aria-label="Search unpinned products" prepend-inner-icon="search" hide-details clearable :disabled="!collectionId" />
      <v-menu>
        <template #activator="{ props: menu }">
          <v-btn v-bind="menu" icon="arrow-down-wide-narrow" variant="outlined" aria-label="Sort unpinned products" :disabled="!collectionId" />
        </template>
        <v-list role="menu" aria-label="Sort unpinned products">
          <MpMenuItem v-for="choice in PRODUCT_SORTS" :key="choice.value" :title="choice.title" :active="sort === choice.value" @click="sort = choice.value" />
        </v-list>
      </v-menu>
    </div>

    <MpAlert v-if="collectionId && !pinned.length" tone="info" live="off">
      Rule cannot be saved without pinned products. Click the pin icon or drag and drop from the second column to pin products.
    </MpAlert>

    <v-card flat border rounded="lg" class="pin-board">
      <section class="pin-pane" :class="{ 'pin-pane--over': over === 'pane' }" aria-label="Pinned" @dragover.prevent="over = 'pane'" @dragleave="over = null" @drop.prevent="dropOn(null)">
        <h2 class="mp-meta-label text-medium-emphasis">Pinned</h2>
        <div v-if="pinned.length" class="pin-grid">
          <div
            v-for="(product, index) in pinned"
            :key="product.id"
            class="pin-drag"
            :class="{ 'pin-drag--over': over === product.id }"
            draggable="true"
            @dragstart="dragged = product.id"
            @dragover.prevent.stop="over = product.id"
            @drop.prevent.stop="dropOn(product.id)"
            @dragend="dragged = over = null"
          >
            <MerchProductCard :product="product" pinned :rank="index + 1" :selectable="false" @toggle-pin="unpin(product.id)" />
          </div>
        </div>
        <MpEmptyState v-else icon="pin" title="Drop products here to pin" :heading-level="3" />
      </section>

      <section class="pin-pane pin-pane--end" aria-label="Unpinned">
        <h2 class="mp-meta-label text-medium-emphasis">Unpinned</h2>
        <div v-if="unpinned.length" class="pin-grid">
          <div v-for="product in unpinned" :key="product.id" class="pin-drag" draggable="true" @dragstart="dragged = product.id" @dragend="dragged = over = null">
            <MerchProductCard :product="product" :selectable="false" @toggle-pin="pin(product.id)" />
          </div>
        </div>
        <MpEmptyState v-else-if="!collectionId" icon="pin" title="Select collection to start pinning products" :heading-level="3" />
        <MpEmptyState v-else-if="search.trim()" icon="search" title="No products match your search" :heading-level="3" />
        <MpEmptyState v-else icon="check" title="All products pinned" :heading-level="3" />
      </section>
    </v-card>

    <MpConfirmDialog
      v-model="leaving"
      title="Confirm Cancellation"
      message="Are you sure you want to cancel? All unsaved changes will be lost."
      confirm-label="Cancel Anyway"
      cancel-label="Keep Editing"
      danger
      @confirm="router.push(rulesAt)"
    />
  </CurPage>
</template>

<style scoped lang="scss">
.pin-control {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
  min-width: var(--mp-component-toolbar-searchMinWidth);
}

.pin-board {
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: var(--mp-component-state-minHeightProminent);
}

.pin-pane {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  min-width: 0;
  padding: var(--mp-component-card-padding);
}

.pin-pane--end {
  border-inline-start: 1px dashed var(--border-default);
}

.pin-pane--over {
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.pin-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-toolbar-titleMinWidth), 1fr));
  gap: var(--mp-space-12);
}

.pin-drag {
  cursor: grab;
  border-radius: var(--mp-radius-12);
}

.pin-drag--over {
  outline: 2px dashed var(--accent-default);
  outline-offset: 2px;
}

@media (max-width: $mp-layout-tableColumnsLg) {
  .pin-board {
    grid-template-columns: 1fr;
  }

  .pin-pane--end {
    border-inline-start: 0;
    border-top: 1px dashed var(--border-default);
  }
}
</style>
