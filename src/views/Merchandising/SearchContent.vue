<script setup lang="ts">
import { computed, ref } from 'vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpExpandableList from '@/components/MpExpandableList.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useToast } from '@/composables/useToast'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import {
  CONTENT_CONNECTIONS, connectionOf, defaultFields, searchableFields, unusedConnections,
  type ContentField, type ContentKind, type ContentSource,
} from '@/merchandising/contentSearch'
import MerchNotUsedNote from './MerchNotUsedNote.vue'
import SearchContentFields from './SearchContentFields.vue'
import SearchContentPreview from './SearchContentPreview.vue'
import { matchingRows } from '@/utils/matchingCount'

const store = useMerchandisingStore()
const toast = useToast()
const search = ref('')

const headers = [
  { title: 'Status', key: 'status', sortable: false, width: 180 },
  { title: 'Content source', key: 'name', sortable: true },
  { title: 'Indexed items', key: 'itemCount', sortable: true, width: 150, hideBelow: 'md' as const },
  { title: 'Searchable fields', key: 'searchable', sortable: false, hideBelow: 'md' as const },
  { title: 'Last sync', key: 'lastSync', sortable: false, width: 220, hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 64 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

const rows = computed(() =>
  store.contentSourceList.map((source) => {
    const { label, description, icon } = connectionOf(source.kind)
    return { source, id: source.id, name: label, description, icon, itemCount: source.items.length, searchable: searchableFields(source.fields, 'search') }
  }),
)
type Row = (typeof rows.value)[number]
const shownRows = computed(() => matchingRows(rows.value, headers, search.value))

const itemsLabel = (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`

/* — Add / edit drawer — */
// A content source is a connection and its field configuration, as in the Figma's "Create new
// content": the fields show once a connection is chosen. A connection is added once.
const drawer = ref(false)
const editing = ref<ContentSource | null>(null)
const form = ref<{ kind: ContentKind | null; fields: ContentField[] }>({ kind: null, fields: [] })

const connectionOptions = computed(() =>
  (editing.value ? CONTENT_CONNECTIONS.filter((c) => c.kind === editing.value!.kind) : unusedConnections(store.contentSourceList))
    .map((c) => ({ title: c.label, value: c.kind, props: { prependIcon: c.icon, subtitle: c.description } })),
)

function openCreate() {
  editing.value = null
  form.value = { kind: null, fields: defaultFields() }
  drawer.value = true
}

function openEdit(source: ContentSource) {
  editing.value = source
  form.value = { kind: source.kind, fields: source.fields.map((field) => ({ ...field })) }
  drawer.value = true
}

function save() {
  if (!form.value.kind) return
  if (editing.value) {
    store.saveContentFields(editing.value.id, form.value.fields)
    toast.info('Field configuration saved')
  } else {
    store.createContentSource({ kind: form.value.kind, fields: form.value.fields })
    toast.info(`${connectionOf(form.value.kind).label} added`)
  }
  drawer.value = false
}

/* — Items and query preview — */
const previewOpen = ref(false)
const previewId = ref<string | null>(null)
// Read from the list, so the preview follows a change to the fields.
const previewSource = computed(() => store.contentSourceList.find((s) => s.id === previewId.value) ?? null)

function openPreview(source: ContentSource) {
  previewId.value = source.id
  previewOpen.value = true
}

/* — Remove — */
const confirmRemove = ref(false)
const pendingRemove = ref<Row | null>(null)

function askRemove(row: Row) {
  pendingRemove.value = row
  confirmRemove.value = true
}

function doRemove() {
  if (!pendingRemove.value) return
  store.deleteContentSource(pendingRemove.value.id)
  toast.info(`${pendingRemove.value.name} removed`)
  pendingRemove.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Content"
      :subtitle="`Pages, articles and posts that search shows beside products on ${store.activeStore.domain}`"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="plus" @click="openCreate">
          Add content source
        </v-btn>
      </template>
    </MpPageHeader>

    <MerchNotUsedNote what="content sources" />

    <v-card flat border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:search="search"
        title="Content sources"
        search-placeholder="Search content sources…"
        :total-count="shownRows.length"
      />

      <v-data-table
        :headers="visibleHeaders"
        :items="shownRows"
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
          <div class="d-flex align-center flex-wrap flex-sm-nowrap gap-2">
            <!-- Table-cell switch: `hide-details` is deliberate, a cell has no message to show. -->
            <v-switch
              :model-value="item.source.enabled"
              color="success"
              density="compact"
              hide-details
              :aria-label="`Show ${item.name} in search`"
              @update:model-value="store.toggleContentSource(item.id)"
            />
            <MpStatusChip :status="item.source.enabled ? 'Enabled' : 'Disabled'" size="sm" />
          </div>
        </template>

        <template #item.name="{ item }">
          <div class="d-flex align-center ga-3 py-2">
            <v-icon size="20" class="text-medium-emphasis">{{ item.icon }}</v-icon>
            <div class="d-flex flex-column align-start">
              <button type="button" class="mp-link text-body-2 text-start" :class="{ 'text-break': !isVisible('itemCount') }" @click="openEdit(item.source)">{{ item.name }}</button>
              <span class="text-caption text-medium-emphasis">{{ item.description }}</span>
              <!-- What has no room for its own column is said here. -->
              <template v-if="!isVisible('itemCount')">
                <button v-if="item.itemCount > 0" type="button" class="mp-link text-caption text-start" @click="openPreview(item.source)">{{ itemsLabel(item.itemCount) }}</button>
                <span v-else class="text-caption text-medium-emphasis">No items yet</span>
              </template>
              <span v-if="!isVisible('searchable')" class="text-caption text-medium-emphasis">Searches {{ item.searchable.join(', ') || 'no fields' }}</span>
              <span v-if="!isVisible('lastSync')" class="text-caption text-medium-emphasis">{{ item.source.lastSync ? `Last sync ${item.source.lastSync}` : 'Waiting for the first sync' }}</span>
            </div>
          </div>
        </template>

        <template #item.itemCount="{ item }">
          <button v-if="item.itemCount > 0" type="button" class="mp-link text-body-2" @click="openPreview(item.source)">
            {{ itemsLabel(item.itemCount) }}
          </button>
          <span v-else class="text-body-2 text-medium-emphasis">No items yet</span>
        </template>

        <template #item.searchable="{ item }">
          <MpExpandableList :items="item.searchable" :visible="2" empty-text="None" />
        </template>

        <template #item.lastSync="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ item.source.lastSync || 'Waiting for the first sync' }}</span>
        </template>

        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Content source actions" :item-label="item.name">
            <MpMenuItem icon="pencil" title="Edit fields" @click="openEdit(item.source)" />
            <MpMenuItem icon="scan-search" title="Preview items" @click="openPreview(item.source)" />
            <MpMenuItem
              :icon="item.source.enabled ? 'circle-pause' : 'circle-play'"
              :title="item.source.enabled ? 'Disable' : 'Enable'"
              @click="store.toggleContentSource(item.id)"
            />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Remove" danger @click="askRemove(item)" />
          </MpRowActionsMenu>
        </template>

        <template #no-data>
          <MpEmptyState
            :emphasis="search ? 'default' : 'prominent'"
            illustration="empty-content"
            icon="file-text"
            :title="search ? 'No content sources match your search' : 'No content sources yet'"
            :description="search ? 'Try a different word.' : 'Add the store pages, the blog or another source, and search can show them beside products.'"
            :action-label="!search ? 'Add content source' : undefined"
            action-icon="plus"
            @action="openCreate"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpDrawerWrapper
      v-model="drawer"
      :title="editing ? `Edit ${connectionOf(editing.kind).label.toLowerCase()}` : 'Add content source'"
      :subtitle="editing ? 'Which fields search reads and returns' : 'Choose a connection, then say which of its fields search reads and returns'"
      size="lg"
    >
      <MpFormGrid>
        <v-select
          v-model="form.kind"
          label="Connection *"
          placeholder="Select a connection"
          :items="connectionOptions"
          no-data-text="Every connection is already a content source"
          :readonly="!!editing"
          :class="{ 'mp-field-readonly': !!editing }"
        />
      </MpFormGrid>

      <template v-if="form.kind">
        <MpFormSection
          title="Field configuration"
          description="A searchable field is matched against what a shopper types. A returnable field comes back with each result."
        />
        <SearchContentFields v-model="form.fields" />
      </template>

      <template #footer>
        <v-btn variant="text" class="text-none" @click="drawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!form.kind" @click="save">
          {{ editing ? 'Save changes' : 'Add content source' }}
        </v-btn>
      </template>
    </MpDrawerWrapper>

    <SearchContentPreview v-model="previewOpen" :source="previewSource" />

    <MpConfirmDialog
      v-model="confirmRemove"
      title="Remove content source?"
      :message="`Search will stop showing ${pendingRemove?.name ?? 'this content'} (${itemsLabel(pendingRemove?.itemCount ?? 0)}). You can add it again later.`"
      confirm-label="Remove"
      danger
      @confirm="doRemove"
    />
  </div>
</template>
