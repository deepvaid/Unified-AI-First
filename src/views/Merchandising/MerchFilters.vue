<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { useToast } from '@/composables/useToast'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import {
  FILTER_DISPLAY_LABELS, createFilterError, displaysFor, filterLabelFromName, filterNameFromPrefix, filterValues,
  type FilterDisplay, type FilterGroup,
} from '@/merchandising/filters'
import MerchNotUsedNote from './MerchNotUsedNote.vue'

// Settings › Primary setup › Filtering in Findify: the filters a store's search results and smart
// collections offer. The groups and their counts come from the store's products
// (src/merchandising/filters.ts); what is set here is kept with the store's other merchandising.

const store = useMerchandisingStore()
const toast = useToast()
const search = ref('')

const headers = [
  { title: 'Filter group', key: 'label', sortable: false },
  { title: 'Display', key: 'display', sortable: false, width: 170, hideBelow: 'sm' as const },
  { title: 'Products', key: 'products', sortable: false, align: 'end' as const, width: 110, hideBelow: 'sm' as const },
  { title: 'Values', key: 'values', sortable: false, align: 'end' as const, width: 100, hideBelow: 'sm' as const },
  { title: 'Status', key: 'enabled', sortable: false, width: 140 },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 64 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

const groups = computed(() => store.filterGroupList)
const shownGroups = computed(() => {
  const text = search.value.trim().toLowerCase()
  return groups.value.filter((g) => !text || g.label.toLowerCase().includes(text) || g.internalName.toLowerCase().includes(text))
})
const isFirst = (g: FilterGroup) => groups.value[0]?.id === g.id
const isLast = (g: FilterGroup) => groups.value[groups.value.length - 1]?.id === g.id

function toggle(g: FilterGroup) {
  store.toggleFilter(g.id)
}

/* ── Edit drawer ───────────────────────────────────────────────── */
const editDrawer = ref(false)
const editTarget = ref<FilterGroup | null>(null)
const editDraft = ref<{ label: string; display: FilterDisplay; searchable: boolean; enabled: boolean }>({
  label: '', display: 'checkbox', searchable: false, enabled: true,
})
const displayItems = computed(() =>
  editTarget.value ? displaysFor(editTarget.value.source).map((d) => ({ title: FILTER_DISPLAY_LABELS[d], value: d })) : [],
)

function openEdit(g: FilterGroup) {
  editTarget.value = g
  editDraft.value = { label: g.label, display: g.display, searchable: g.searchable, enabled: g.enabled }
  editDrawer.value = true
}

function saveEdit() {
  if (!editTarget.value || editDraft.value.label.trim() === '') return
  store.saveFilter(editTarget.value.id, { ...editDraft.value, label: editDraft.value.label.trim() })
  editDrawer.value = false
  toast.success('Filter saved')
}

/* ── Create drawer: a filter read from a tag prefix ───────────── */
const createDrawer = ref(false)
const createDraft = ref({ tagPrefix: '', internalName: '' })
const nameEdited = ref(false)

watch(() => createDraft.value.tagPrefix, (prefix) => {
  if (!nameEdited.value) createDraft.value.internalName = filterNameFromPrefix(prefix)
})

const createError = computed(() => createFilterError(createDraft.value, groups.value.map((g) => g.internalName)))
const prefixMatch = computed(() => {
  const prefix = createDraft.value.tagPrefix.trim()
  if (!prefix) return null
  const values = filterValues(store.merchProductList, 'tag-prefix', prefix)
  const products = store.merchProductList.filter((p) => p.tags.some((t) => t.toLowerCase().startsWith(prefix.toLowerCase()))).length
  return { products, values: values.size }
})

function openCreate() {
  createDraft.value = { tagPrefix: '', internalName: '' }
  nameEdited.value = false
  createDrawer.value = true
}

function saveCreate() {
  if (createError.value) return
  const internalName = createDraft.value.internalName
  store.createFilter({ tagPrefix: createDraft.value.tagPrefix.trim(), internalName, label: filterLabelFromName(internalName) })
  createDrawer.value = false
  toast.success(`Filter “${filterLabelFromName(internalName)}” created`)
}

/* ── Delete ────────────────────────────────────────────────────── */
const pendingDelete = ref<FilterGroup | null>(null)

function doDelete() {
  if (!pendingDelete.value) return
  store.deleteFilter(pendingDelete.value.id)
  toast.info('Filter deleted')
  pendingDelete.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Filters"
      :subtitle="`The filters shoppers use in search results and smart collections on ${store.activeStore.domain}: turn them on or off, rename and reorder them`"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="plus" @click="openCreate">
          Create filter
        </v-btn>
      </template>
    </MpPageHeader>

    <MerchNotUsedNote what="these filter settings" />

    <v-card flat border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:search="search"
        title="All filters"
        search-placeholder="Search filters…"
        :total-count="shownGroups.length"
      />

      <v-data-table
        :headers="visibleHeaders"
        :items="shownGroups"
        item-value="id"
        hover
        density="comfortable"
        :items-per-page="-1"
        hide-default-footer
        fixed-header
        class="flex-grow-1"
      >
        <template #item.label="{ item }">
          <div class="d-flex flex-column py-2">
            <span class="font-weight-medium text-body-2" :class="{ 'text-break': !isVisible('display') }">{{ item.label }}</span>
            <span class="text-caption text-medium-emphasis font-italic" :class="{ 'text-break': !isVisible('display') }">{{ item.internalName }}</span>
            <!-- What has no room for its own column is said here. -->
            <span v-if="!isVisible('display')" class="text-caption text-medium-emphasis">{{ FILTER_DISPLAY_LABELS[item.display] }}</span>
            <span v-if="!isVisible('products')" class="text-caption text-medium-emphasis">{{ item.products.toLocaleString() }} {{ item.products === 1 ? 'product' : 'products' }} · {{ item.values === null ? 'Range' : `${item.values.toLocaleString()} ${item.values === 1 ? 'value' : 'values'}` }}</span>
          </div>
        </template>

        <template #item.display="{ item }">
          <span class="text-body-2">{{ FILTER_DISPLAY_LABELS[item.display] }}</span>
        </template>

        <template #item.products="{ item }">
          <span class="text-body-2">{{ item.products.toLocaleString() }}</span>
        </template>

        <template #item.values="{ item }">
          <span v-if="item.values !== null" class="text-body-2">{{ item.values.toLocaleString() }}</span>
          <span v-else class="text-body-2 text-medium-emphasis">Range</span>
        </template>

        <!-- Row switch: `hide-details` is deliberate so a table row stays one line tall. -->
        <template #item.enabled="{ item }">
          <div class="d-flex align-center flex-wrap flex-sm-nowrap gap-2">
            <v-switch
              :model-value="item.enabled"
              color="success"
              density="compact"
              hide-details
              :aria-label="`Show the ${item.label} filter`"
              @update:model-value="toggle(item)"
            />
            <span
              class="text-caption font-weight-medium"
              :class="item.enabled ? 'text-success' : 'text-medium-emphasis'"
            >
              {{ item.enabled ? 'Shown' : 'Hidden' }}
            </span>
          </div>
        </template>

        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Filter actions" :item-label="item.label">
            <MpMenuItem icon="pencil" title="Edit filter" @click="openEdit(item)" />
            <MpMenuItem icon="arrow-up" title="Move up" :disabled="isFirst(item) || !!search" @click="store.moveFilterBy(item.id, -1)" />
            <MpMenuItem icon="arrow-down" title="Move down" :disabled="isLast(item) || !!search" @click="store.moveFilterBy(item.id, 1)" />
            <template v-if="item.custom">
              <v-divider class="my-1" />
              <MpMenuItem icon="trash-2" title="Delete" danger @click="pendingDelete = item" />
            </template>
          </MpRowActionsMenu>
        </template>

        <template #no-data>
          <MpEmptyState
            :emphasis="search ? 'default' : 'prominent'"
            illustration="empty-generic"
            icon="list-filter"
            :title="search ? 'No filters match your search' : 'No filters yet'"
            :description="search ? 'Try a different name.' : `Filters appear here once this store's products have categories, brands, colours, sizes or prices.`"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Edit filter -->
    <MpDrawerWrapper v-model="editDrawer" title="Edit filter" :subtitle="editTarget?.label">
      <MpFormGrid>
        <v-text-field
          v-model="editDraft.label"
          label="Name *"
          hint="What shoppers see above the filter"
          persistent-hint
          :error-messages="editDraft.label.trim() === '' ? ['Enter a name'] : []"
        />
        <v-text-field
          :model-value="editTarget?.internalName"
          label="Internal name"
          readonly
          class="mp-field-readonly"
        />
        <v-select v-model="editDraft.display" label="Display" :items="displayItems" />
        <v-switch
          v-model="editDraft.searchable"
          :label="editDraft.searchable ? 'Shoppers can search its values' : 'Values are not searchable'"
          hide-details
        />
        <v-switch
          v-model="editDraft.enabled"
          :label="editDraft.enabled ? 'Shown to shoppers' : 'Hidden from shoppers'"
          hide-details
        />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="editDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="editDraft.label.trim() === ''" @click="saveEdit">
          Save
        </v-btn>
      </template>
    </MpDrawerWrapper>

    <!-- Create filter -->
    <MpDrawerWrapper
      v-model="createDrawer"
      title="Create filter"
      subtitle="A filter from product tags that share a prefix"
    >
      <MpFormGrid>
        <v-text-field
          v-model="createDraft.tagPrefix"
          label="Tag prefix *"
          placeholder="e.g. fabric_"
          hint="Tags that start with this become the filter's values: fabric_Silk → Silk"
          persistent-hint
        />
        <v-text-field
          v-model="createDraft.internalName"
          label="Converted name *"
          placeholder="e.g. fabric"
          hint="The filter's name in search results. Lowercase letters, numbers and underscores."
          persistent-hint
          @update:model-value="nameEdited = true"
        />
        <p v-if="prefixMatch" class="text-body-2 text-medium-emphasis mb-0">
          {{ prefixMatch.products.toLocaleString() }} {{ prefixMatch.products === 1 ? 'product has' : 'products have' }}
          this prefix · {{ prefixMatch.values }} {{ prefixMatch.values === 1 ? 'value' : 'values' }}
        </p>
      </MpFormGrid>
      <template #footerStart>
        <span v-if="createError" class="text-caption text-medium-emphasis">{{ createError }}</span>
      </template>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="createDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!!createError" @click="saveCreate">
          Save filter
        </v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      :model-value="!!pendingDelete"
      title="Delete filter?"
      :message="`“${pendingDelete?.label ?? ''}” will no longer be offered to shoppers. The product tags stay as they are.`"
      confirm-label="Delete"
      danger
      @update:model-value="(open: boolean) => { if (!open) pendingDelete = null }"
      @confirm="doDelete"
    />
  </div>
</template>
