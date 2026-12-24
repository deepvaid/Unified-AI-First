<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { byDisplayDate } from '@/utils/displayDate'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MerchAddButton from '@/components/merchandising/MerchAddButton.vue'
import MerchLimitNote from '@/components/merchandising/MerchLimitNote.vue'
import { limitSentence } from '@/plg/merchandising'
import { useToast } from '@/composables/useToast'
import { useDrawerGuard } from '@/composables/useDrawerGuard'
import { synonymsFromRows } from '@/merchandising/synonymFile'
import { downloadCsv } from '@/utils/exportCsv'
import { parseCsv } from '@/utils/parseCsv'
import {
  useMerchandisingStore,
  SYNONYM_TYPE_LABELS,
  type Synonym,
  type SynonymType,
} from '@/stores/useMerchandising'
import { matchingRows, selectedWith } from '@/utils/matchingCount'

const store = useMerchandisingStore()
const toast = useToast()
const search = ref('')
// Status is the promoted filter: a multi-select pill in the toolbar rather
// than a single-value select, so several values can be compared at once.
const filterStatusQuickFilter = computed(() => ({
  key: 'status',
  label: 'Status',
  options: ([
              { title: 'All statuses', value: 'all' },
              { title: 'Enabled', value: 'active' },
              { title: 'Disabled', value: 'inactive' },
            ])
    .filter((o) => o.value !== 'all')
    .map((o) => ({ label: o.title, value: o.value })),
}))
const filterStatus = ref<string[]>([])
const filterType = ref<'all' | 'one_way' | 'two_way'>('all')
const selected = ref<string[]>([])

const headers = [
  { title: 'Status', key: 'status', sortable: false, width: 140 },
  { title: 'Type', key: 'type', sortable: false, width: 130, hideBelow: 'md' as const },
  { title: 'Queries', key: 'queries', sortable: false },
  { title: 'Leads To', key: 'leadsTo', sortable: false, hideBelow: 'md' as const },
  { title: 'Updated', key: 'updatedAt', sortable: true, sort: byDisplayDate, align: 'end' as const, width: 160, hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 64 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

const filteredSynonyms = computed(() => {
  let rows = store.synonymList
  if (filterStatus.value.length) rows = rows.filter((s) => filterStatus.value.includes(s.status))
  if (filterType.value !== 'all') rows = rows.filter((s) => s.type === filterType.value)
  return rows
})
const shownSynonyms = computed(() => matchingRows(filteredSynonyms.value, headers, search.value))
const withAllShown = computed(() => selectedWith(selected.value, shownSynonyms.value))

const statusLabels: Record<string, string> = { active: 'Enabled', inactive: 'Disabled' }
const activeFilterEntries = computed(() => {
  const entries: Array<{ key: string; label: string }> = []
  if (filterStatus.value.length) entries.push({ key: 'status', label: `Status: ${filterStatus.value.map((v) => statusLabels[v] ?? v).join(', ')}` })
  if (filterType.value !== 'all') entries.push({ key: 'type', label: `Type: ${SYNONYM_TYPE_LABELS[filterType.value]}` })
  return entries
})

const filtering = computed(() => Boolean(search.value) || activeFilterEntries.value.length > 0)

function removeFilter(key: string) {
  if (key === 'status') filterStatus.value = []
  if (key === 'type') filterType.value = 'all'
}

function clearFilters() {
  search.value = ''
  filterStatus.value = []
  filterType.value = 'all'
}

function onToggle(synonym: Synonym) {
  store.toggleSynonymStatus(synonym.id)
}

function bulkEnable() {
  store.bulkSetSynonymStatus(selected.value, 'active')
  toast.info(`${selected.value.length} synonym(s) enabled`)
  selected.value = []
}

function bulkDisable() {
  store.bulkSetSynonymStatus(selected.value, 'inactive')
  toast.info(`${selected.value.length} synonym(s) disabled`)
  selected.value = []
}

// Bulk delete confirms like the single Delete does. The count is captured when asked: `selected` is
// cleared on confirm, which would otherwise rewrite the dialog text while it animates out.
const confirmBulkOpen = ref(false)
const bulkCount = ref(0)
function askBulkDelete() {
  bulkCount.value = selected.value.length
  confirmBulkOpen.value = true
}

function bulkDelete() {
  const count = selected.value.length
  store.deleteSynonyms(selected.value)
  toast.info(`${count} synonym(s) deleted`)
  selected.value = []
}

function duplicate(item: Synonym) {
  const copy = store.duplicateSynonym(item.id)
  if (copy) toast.info('Synonym duplicated')
}

/* ── Edit drawer ───────────────────────────────────────────────── */
const editDrawer = ref(false)
const editTarget = ref<Synonym | null>(null)
const editType = ref<SynonymType>('one_way')
const editQueries = ref<string[]>([])
const editQueryInput = ref('')
const editLeadsTo = ref<string[]>([])
const editLeadsToInput = ref('')
const { dirty: editDirty, confirmDiscard, requestClose: requestEditClose, discard: discardEdit } = useDrawerGuard(
  editDrawer,
  () => [editType.value, editQueries.value, editLeadsTo.value, editQueryInput.value, editLeadsToInput.value],
)

function openEdit(item: Synonym) {
  editTarget.value = item
  editType.value = item.type
  editQueries.value = [...item.queries]
  editLeadsTo.value = [...item.leadsTo]
  editQueryInput.value = ''
  editLeadsToInput.value = ''
  editDrawer.value = true
}

function addEditQuery() {
  const trimmed = editQueryInput.value.trim()
  if (!trimmed || editQueries.value.includes(trimmed)) {
    editQueryInput.value = ''
    return
  }
  editQueries.value.push(trimmed)
  editQueryInput.value = ''
}

function removeEditQuery(q: string) {
  editQueries.value = editQueries.value.filter((x) => x !== q)
}

function addEditLeadsTo() {
  const trimmed = editLeadsToInput.value.trim()
  if (!trimmed || editLeadsTo.value.includes(trimmed)) {
    editLeadsToInput.value = ''
    return
  }
  editLeadsTo.value.push(trimmed)
  editLeadsToInput.value = ''
}

function removeEditLeadsTo(t: string) {
  editLeadsTo.value = editLeadsTo.value.filter((x) => x !== t)
}

// A one-way synonym that leads to nothing finds nothing; its field says so once saving is tried.
const editSubmitted = ref(false)
const leadsToMissing = computed(() => editType.value === 'one_way' && editLeadsTo.value.length === 0)
watch(editDrawer, (isOpen) => { if (isOpen) editSubmitted.value = false })

/** "Add new" uses the same drawer, with nothing in it and no synonym to update. */
function openCreate() {
  editTarget.value = null
  editType.value = 'one_way'
  editQueries.value = []
  editLeadsTo.value = []
  editQueryInput.value = ''
  editLeadsToInput.value = ''
  editDrawer.value = true
}

function submitEdit() {
  // A word typed but not yet turned into a chip still counts.
  addEditQuery()
  addEditLeadsTo()
  if (editQueries.value.length === 0) {
    toast.error('Add at least one query.')
    return
  }
  editSubmitted.value = true
  if (leadsToMissing.value) return
  const payload = {
    type: editType.value,
    queries: [...editQueries.value],
    leadsTo: editType.value === 'two_way' ? [] : [...editLeadsTo.value],
  }
  if (editTarget.value) store.saveSynonym(editTarget.value.id, payload)
  else if (!store.createSynonym(payload)) {
    toast.error(limitSentence('synonyms'))
    return
  }
  editDrawer.value = false
  toast.info(editTarget.value ? 'Synonym updated' : 'Synonym added')
}

/* ── Upload a file ─────────────────────────────────────────────── */
const uploadOpen = ref(false)
const uploadName = ref('')
const uploadFound = ref<ReturnType<typeof synonymsFromRows>>([])
const uploadInput = ref<HTMLInputElement | null>(null)

function openUpload() {
  uploadName.value = ''
  uploadFound.value = []
  uploadOpen.value = true
}
async function onUploadPick(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploadFound.value = synonymsFromRows(parseCsv(await file.text()))
  uploadName.value = file.name
  input.value = ''
}
function downloadSample() {
  downloadCsv('synonyms-sample', [{ queries: 'sofa; couch; settee', leadsTo: '' }, { queries: 'lid', leadsTo: 'helmet' }], [
    { title: 'Queries', value: 'queries' }, { title: 'Leads to', value: 'leadsTo' },
  ])
}
function submitUpload() {
  // As many as the store has room for, from the top of the file; the first ends up first in the list.
  const added = [...uploadFound.value].reverse().slice(-store.roomLeft('synonyms')).filter((found) => store.createSynonym(found)).length
  if (added < uploadFound.value.length) toast.warning(`${added} of ${uploadFound.value.length} synonyms added. ${limitSentence('synonyms')}`)
  else toast.info(`${added} synonym(s) added`)
  uploadOpen.value = false
}

/* ── Delete confirm ────────────────────────────────────────────── */
const confirmDeleteOpen = ref(false)
const pendingDelete = ref<Synonym | null>(null)

function askDelete(item: Synonym) {
  pendingDelete.value = item
  confirmDeleteOpen.value = true
}

function doDelete() {
  if (pendingDelete.value) {
    const { id } = pendingDelete.value
    store.deleteSynonyms([id])
    selected.value = selected.value.filter(s => s !== id)
    toast.info('Synonym deleted')
  }
  pendingDelete.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Synonyms"
      :subtitle="`Boost recall by mapping equivalent search terms for ${store.activeStore.domain}`"
    >
      <template #actions>
        <v-btn v-if="!store.ownData" variant="outlined" class="text-none" prepend-icon="upload" @click="openUpload">
          Upload
        </v-btn>
        <MerchAddButton limit="synonyms" label="Add new" @click="openCreate" />
      </template>
    </MpPageHeader>

    <MerchLimitNote limit="synonyms" />

    <v-card flat border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:quick-filter-value="filterStatus"
        :quick-filter="filterStatusQuickFilter"
        v-model:search="search"
        title="Synonyms"
        search-placeholder="Search synonym…"
        :total-count="shownSynonyms.length"
        :active-filters="activeFilterEntries"
        @remove-filter="removeFilter"
        @clear-filters="clearFilters"
      >
        <!-- Filter popover: `hide-details` is deliberate — these two selects can
             never carry a hint or an error, and the popover is a dense surface. -->
        <template #filter-content>
          <v-select
            v-model="filterType"
            label="Type"
            hide-details
            :items="[
              { title: 'All types', value: 'all' },
              { title: 'One way', value: 'one_way' },
              { title: 'Two way', value: 'two_way' },
            ]"
          />
        </template>
      </MpDataTableToolbar>

      <v-data-table
        v-model="selected"
        :headers="visibleHeaders"
        :items="shownSynonyms"
        :search="search"
        no-filter
        item-value="id"
        show-select
        hover
        density="comfortable"
        :items-per-page="20"
        fixed-header
        class="flex-grow-1"
      >
        <!-- Labelled select boxes (WCAG W-04). aria-checked is dropped: Vuetify's "mixed" is invalid on a native checkbox. -->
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
            :aria-label="`Select synonym ${internalItem.raw.queries.join(', ')}`"
            @update:model-value="toggleSelect(internalItem)"
          />
        </template>
        <template #item.status="{ item }">
          <div class="d-flex align-center flex-wrap flex-sm-nowrap gap-2">
            <v-switch
              class="flex-shrink-0"
              :model-value="item.status === 'active'"
              color="success"
              density="compact"
              hide-details
              :aria-label="`Toggle ${item.queries.join(', ')}`"
              @update:model-value="onToggle(item)"
            />
            <span
              class="text-caption font-weight-medium"
              :class="item.status === 'active' ? 'text-success' : 'text-medium-emphasis'"
            >
              {{ item.status === 'active' ? 'Enabled' : 'Disabled' }}
            </span>
          </div>
        </template>

        <template #item.type="{ item }">
          <v-chip
            size="x-small"
            variant="tonal"
            :color="item.type === 'two_way' ? 'primary' : 'success'"
            class="font-weight-medium"
          >
            {{ SYNONYM_TYPE_LABELS[item.type] }}
          </v-chip>
        </template>

        <template #item.queries="{ item }">
          <div class="d-flex flex-wrap gap-1">
            <v-chip
              v-for="q in item.queries"
              :key="q"
              size="x-small"
              variant="tonal"
              color="default"
              class="font-weight-medium"
              :class="{ 'h-auto text-wrap text-break': !isVisible('leadsTo') }"
            >
              {{ q }}
            </v-chip>
          </div>
          <!-- What has no room for its own column is said here. -->
          <div v-if="!isVisible('leadsTo')" class="text-caption text-medium-emphasis">{{ item.type === 'two_way' ? 'Bidirectional' : `Leads to ${item.leadsTo.join(', ')}` }}</div>
          <div v-if="!isVisible('updatedAt')" class="text-caption text-medium-emphasis">Updated {{ item.updatedAt }}</div>
        </template>

        <template #item.leadsTo="{ item }">
          <div v-if="item.type === 'two_way'" class="d-flex align-center gap-1 text-primary font-weight-medium">
            <v-icon size="16">arrow-left-right</v-icon>
            <span class="text-body-2">Bidirectional</span>
          </div>
          <div v-else class="d-flex flex-wrap gap-1">
            <v-chip
              v-for="t in item.leadsTo"
              :key="t"
              size="x-small"
              variant="tonal"
              color="default"
              class="font-weight-medium"
            >
              {{ t }}
            </v-chip>
          </div>
        </template>

        <template #item.updatedAt="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ item.updatedAt }}</span>
        </template>

        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Synonym actions" :item-label="item.queries.join(', ')">
            <MpMenuItem icon="pencil" title="Edit" @click="openEdit(item)" />
            <MpMenuItem icon="copy" title="Duplicate" :disabled="!store.roomFor('synonyms')" @click="duplicate(item)" />
            <MpMenuItem
              :icon="item.status === 'active' ? 'circle-pause' : 'circle-play'"
              :title="item.status === 'active' ? 'Disable' : 'Enable'"
              @click="onToggle(item)"
            />
            <v-divider class="my-1" />
            <MpMenuItem
              icon="trash-2"
              title="Delete"
              danger
              @click="askDelete(item)"
            />
          </MpRowActionsMenu>
        </template>

        <template #no-data>
          <MpEmptyState
            :emphasis="filtering ? 'default' : 'prominent'"
            illustration="empty-generic"
            icon="repeat"
            :title="filtering ? 'No synonyms match' : 'No synonyms yet'"
            :description="filtering ? 'Try a different keyword or clear filters.' : 'Add your first synonym to improve search recall.'"
            :action-label="!filtering ? 'Add new' : undefined"
            action-icon="plus"
            @action="openCreate"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpFloatingBulkBar
      :count="selected.length"
      :total="withAllShown.length"
      @clear="selected = []"
      @select-all="selected = withAllShown"
    >
      <v-btn variant="text" size="small" class="text-none" prepend-icon="circle-check" @click="bulkEnable">Enable</v-btn>
      <v-btn variant="text" size="small" class="text-none" prepend-icon="circle-pause" @click="bulkDisable">Disable</v-btn>
      <v-btn variant="text" size="small" class="text-none" prepend-icon="trash-2" @click="askBulkDelete">Delete</v-btn>
    </MpFloatingBulkBar>

    <!-- Edit synonym drawer -->
    <MpDrawerWrapper v-model="editDrawer" :title="editTarget ? 'Edit synonym' : 'Add synonym'" :subtitle="editTarget ? 'Update this synonym mapping' : 'Words shoppers type, and the words your products use'" :guarded="editDirty" @close="requestEditClose">
      <MpFormGrid>
        <v-select
          v-model="editType"
          label="Type"
          :items="[
            { title: 'One way', value: 'one_way' },
            { title: 'Two way', value: 'two_way' },
          ]"
        />

        <v-text-field
          v-model="editQueryInput"
          label="Queries *"
          hint="Type a query, then press Enter"
          persistent-hint
          @keydown.enter.prevent="addEditQuery"
        />
        <div v-if="editQueries.length > 0" class="d-flex flex-wrap gap-1">
          <v-chip
            v-for="q in editQueries"
            :key="q"
            size="small"
            variant="tonal"
            color="default"
            closable
            @click:close="removeEditQuery(q)"
          >
            {{ q }}
          </v-chip>
        </div>

        <template v-if="editType === 'one_way'">
          <v-text-field
            v-model="editLeadsToInput"
            label="Leads to *"
            hint="Type a term, then press Enter"
            persistent-hint
            :error-messages="editSubmitted && leadsToMissing ? ['Add at least one term the search should also find'] : []"
            @keydown.enter.prevent="addEditLeadsTo"
          />
          <div v-if="editLeadsTo.length > 0" class="d-flex flex-wrap gap-1">
            <v-chip
              v-for="t in editLeadsTo"
              :key="t"
              size="small"
              variant="tonal"
              color="default"
              closable
              @click:close="removeEditLeadsTo(t)"
            >
              {{ t }}
            </v-chip>
          </div>
        </template>
        <div v-else class="text-caption text-medium-emphasis">
          Two-way synonyms treat all queries above as equivalent to each other.
        </div>
      </MpFormGrid>

      <template #footer>
        <v-btn variant="text" class="text-none" @click="requestEditClose">Cancel</v-btn>
        <v-btn
          color="primary"
          variant="flat"
          class="text-none"
          :disabled="editQueries.length === 0 && !editQueryInput.trim()"
          @click="submitEdit"
        >
          {{ editTarget ? 'Save changes' : 'Add synonym' }}
        </v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      v-model="confirmDiscard"
      danger
      title="Discard synonym changes?"
      message="You have unsaved changes. Closing now will discard them."
      confirm-label="Discard changes"
      @confirm="discardEdit"
    />

    <MpConfirmDialog
      v-model="confirmBulkOpen"
      :title="`Delete ${bulkCount} synonym${bulkCount === 1 ? '' : 's'}?`"
      message="The selected synonym mappings will be permanently deleted. This cannot be undone."
      confirm-label="Delete"
      danger
      @confirm="bulkDelete"
    />

    <MpDialog v-model="uploadOpen" title="Upload synonyms" subtitle="A CSV file with the columns Queries and Leads to" size="sm">
      <p class="text-body-2 text-medium-emphasis mb-0">
        One synonym to a row, with a semicolon between words. Leave Leads to empty when the words all mean the same.
      </p>
      <div class="d-flex align-center flex-wrap ga-3">
        <input ref="uploadInput" type="file" accept=".csv" class="d-none" @change="onUploadPick">
        <v-btn variant="outlined" class="text-none" prepend-icon="upload" @click="uploadInput?.click()">Choose file</v-btn>
        <span class="text-body-2" role="status">{{ uploadName ? `${uploadName}: ${uploadFound.length} synonym(s) found` : 'No file chosen' }}</span>
      </div>
      <v-btn variant="text" size="small" class="text-none align-self-start" prepend-icon="download" @click="downloadSample">Download sample file</v-btn>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="uploadOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!uploadFound.length" @click="submitUpload">Add synonyms</v-btn>
      </template>
    </MpDialog>

    <MpConfirmDialog
      v-model="confirmDeleteOpen"
      title="Delete synonym?"
      message="This synonym mapping will be permanently deleted. This cannot be undone."
      confirm-label="Delete"
      danger
      @confirm="doDelete"
    />

  </div>
</template>

