<script setup lang="ts">
// The collection editor — live …/smart-collections/collections/create and …/edit/:id
// (docs/current-app/specs/merchandising-unified.md, "Collections"). Live's parts: Page URL, Query,
// Sort Products, Additional Settings (Collections Notes and the filter-groups checkbox), Add
// condition with its table, and the preview with its Products count, Filters and Reset. The layout
// is the Figma's (the form and conditions on the left, the preview beside them) and the merchandising
// rule editor's: a condition is edited in a form above the table and closed with Done, and the
// preview's products are the design system's cards. Saving keeps the collection for the visit.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import CurPage from '../../../../../../kit/CurPage.vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import { SAMPLE_TODAY } from '../../../../../../kit/seed'
import MerchProductCard from '@/components/merchandising/MerchProductCard.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useToast } from '@/composables/useToast'
import { CONDITION_FIELDS, fieldValues, newId, useMerchPage, type ConditionField } from '../../../merch'
import {
  COLLECTION_ACTIONS, COLLECTION_SORTS, blankCondition, collectionProducts, filterGroups, nameOf, useStoreCollections, valuesOf,
  type CollectionCondition, type CollectionSort,
} from './data'

const props = defineProps<{
  /** The collection being edited; none when one is being created. */
  collectionId?: string
}>()

const { store, merch, at, trail } = useMerchPage()
const router = useRouter()
const { success } = useToast()
const state = useStoreCollections(store, merch)
const listAt = at('smart-collections/collections')

const collection = state.rows.find((row) => row.id === props.collectionId)
const missing = !!props.collectionId && !collection

const url = ref(collection?.url ?? '')
const query = ref(collection?.query ?? '')
const sort = ref<CollectionSort>(collection?.sort ?? 'Popularity')
const notes = ref(collection?.notes ?? '')
const showFilterGroups = ref(collection?.showFilterGroups ?? false)
const conditions = ref<CollectionCondition[]>((collection?.conditions ?? []).map((c) => ({ ...c, values: [...c.values] })))
const snapshot = () => JSON.stringify([url.value, query.value, sort.value, notes.value, showFilterGroups.value, conditions.value])
const saved = snapshot()
const dirty = computed(() => snapshot() !== saved)

// Lists for the selects, as plain arrays.
const ACTIONS: string[] = [...COLLECTION_ACTIONS]
const SORTS: string[] = [...COLLECTION_SORTS]
const FIELDS: string[] = [...CONDITION_FIELDS]

// One condition is edited at a time, in a form above the table, and closed with Done.
const editing = ref<string | null>(null)
const checked = ref(false)
function add() {
  const condition = blankCondition()
  conditions.value.push(condition)
  edit(condition.id)
}
function edit(id: string) {
  editing.value = id
  checked.value = false
}
function done(condition: CollectionCondition) {
  checked.value = true
  if (condition.field && condition.values.length) editing.value = null
}
function drop(id: string) {
  conditions.value = conditions.value.filter((c) => c.id !== id)
  if (editing.value === id) editing.value = null
}
const setField = (condition: CollectionCondition, field: string) => Object.assign(condition, { field, values: [] })
const current = computed(() => conditions.value.find((c) => c.id === editing.value))

const headers = [
  { title: 'Action', key: 'action', sortable: false },
  { title: 'Field', key: 'field', sortable: false },
  { title: 'Include values', key: 'values', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

// Preview: the products the collection holds, and the filters a shopper could narrow them by.
const wide = ref(false)
const products = computed(() => collectionProducts(merch, { query: query.value, sort: sort.value, conditions: conditions.value }))
const groups = computed(() => filterGroups(products.value).filter((group) => group.values.length > 1))
const filtersOpen = ref(false)
const picked = ref<Record<ConditionField, string[]>>({ Brand: [], Category: [], Collection: [] })
const pickedCount = computed(() => FIELDS.reduce((total, field) => total + picked.value[field as ConditionField].length, 0))
const reset = () => { picked.value = { Brand: [], Category: [], Collection: [] } }
const preview = computed(() => products.value.filter((product) =>
  CONDITION_FIELDS.every((field) => !picked.value[field].length || valuesOf(product, field).some((value) => picked.value[field].includes(value))),
))

const canSave = computed(() => dirty.value && !!url.value.trim() && !editing.value)
function save() {
  const page = url.value.trim()
  const values = { url: page, query: query.value.trim(), sort: sort.value, notes: notes.value.trim(), showFilterGroups: showFilterGroups.value, conditions: conditions.value, updated: SAMPLE_TODAY }
  if (collection) Object.assign(collection, values, { name: page === collection.url ? collection.name : nameOf(page) })
  else state.rows.unshift({ id: newId('collection'), name: nameOf(page), active: true, filtersType: 'Manual', ...values })
  success(collection ? 'Collection successfully updated' : 'Collection successfully created')
  router.push(listAt)
}
</script>

<template>
  <MpErrorState v-if="missing" icon="layout-grid" title="Not Found" description="The page you are trying to access doesn’t exist or has been moved." action-label="Collections" @action="router.push(listAt)" />
  <CurPage
    v-else
    :title="collection ? collection.name : 'New collection'"
    :breadcrumb="trail('Smart Collections', ['Collections', listAt], collection ? 'Edit Collection' : 'Create Collection')"
  >
    <template #actions>
      <v-btn variant="text" :to="listAt">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!canSave" @click="save">Save</v-btn>
    </template>

    <v-row>
      <v-col v-show="!wide" cols="12" lg="7" class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpFormGrid>
            <v-text-field v-model="url" label="Page URL *" placeholder="collections/summer-sale" prepend-inner-icon="link" />
            <v-text-field v-model="query" label="Query" placeholder="Enter a search term to add products" />
            <v-select v-model="sort" :items="SORTS" label="Sort Products" />
            <MpFormSection title="Additional Settings" />
            <v-textarea v-model="notes" label="Collections Notes" placeholder="Store internal information about your widget here" rows="3" />
            <v-checkbox v-model="showFilterGroups" label="Show the filter groups used to create this Smart Collection" />
          </MpFormGrid>
        </v-card>

        <!-- The condition being edited: its row's parts as a form, closed with Done. -->
        <v-card v-if="current" flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <MpFormGrid :cols="2">
            <v-select v-model="current.action" :items="ACTIONS" label="Action" />
            <v-select
              :model-value="current.field || null"
              :items="FIELDS"
              label="Field"
              :error-messages="checked && !current.field ? 'Field is required' : ''"
              @update:model-value="(field: string) => setField(current!, field)"
            />
            <v-select
              v-model="current.values"
              :items="fieldValues(merch, current.field)"
              label="Include values"
              multiple
              chips
              closable-chips
              class="mp-form-grid__full"
              :disabled="!current.field"
              :error-messages="checked && !current.values.length ? 'Value is required' : ''"
            />
          </MpFormGrid>
          <div class="d-flex justify-end ga-2">
            <v-btn variant="text" @click="drop(current.id)">Delete</v-btn>
            <v-btn color="primary" variant="flat" @click="done(current)">Done</v-btn>
          </div>
        </v-card>

        <CurTable title="Conditions" :headers="headers" :items="conditions" :items-per-page="-1" hide-default-footer empty-icon="sliders-horizontal">
          <template #actions>
            <v-btn variant="outlined" prepend-icon="plus" :disabled="!!editing" @click="add">Add condition</v-btn>
          </template>
          <template #item.action="{ item }"><MpStatusChip :status="item.action" size="sm" /></template>
          <template #item.field="{ item }">{{ item.field || '—' }}</template>
          <template #item.values="{ item }">{{ item.values.length }} values selected</template>
          <template #item.actions="{ item }">
            <div class="d-flex align-center justify-end ga-1">
              <v-btn icon="pencil" variant="text" size="small" aria-label="Edit condition" :disabled="!!editing" @click="edit(item.id)" />
              <v-btn icon="trash-2" variant="text" size="small" aria-label="Delete condition" @click="drop(item.id)" />
            </div>
          </template>
        </CurTable>
      </v-col>

      <v-col cols="12" :lg="wide ? 12 : 5">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4 h-100">
          <MpSectionHeader title="Preview">
            <template #actions>
              <v-btn :icon="wide ? 'minimize-2' : 'maximize-2'" variant="text" size="small" :aria-label="wide ? 'Collapse preview' : 'Expand preview'" @click="wide = !wide" />
            </template>
          </MpSectionHeader>
          <div class="d-flex align-center flex-wrap ga-2">
            <div class="mp-meta-label text-medium-emphasis">{{ preview.length }} Products</div>
            <v-spacer />
            <MpFilterButton label="Filters" :count="pickedCount" :aria-expanded="filtersOpen" :disabled="!groups.length" @click="filtersOpen = !filtersOpen" />
            <v-btn variant="text" :disabled="!pickedCount" @click="reset">Reset</v-btn>
          </div>
          <MpFormGrid v-if="filtersOpen && groups.length">
            <v-select v-for="group in groups" :key="group.field" v-model="picked[group.field]" :items="group.values" :label="group.field" multiple chips closable-chips />
          </MpFormGrid>
          <div v-if="preview.length" class="preview-grid">
            <MerchProductCard v-for="product in preview" :key="product.id" :product="product" :interactive="false" />
          </div>
          <MpEmptyState
            v-else
            icon="search-x"
            title="No Results Found For Preview"
            description="We couldn’t find any results matching the selected collection. Try creating or removing conditions to find similar results."
            :heading-level="3"
          />
        </v-card>
      </v-col>
    </v-row>
  </CurPage>
</template>

<style scoped>
.preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-toolbar-titleMinWidth), 1fr));
  gap: var(--mp-space-12);
}
</style>
