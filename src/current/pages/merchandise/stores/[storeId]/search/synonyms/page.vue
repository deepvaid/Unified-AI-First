<script setup lang="ts">
// Merchandising › Search › Synonyms — live …/search/synonyms
// (docs/current-app/specs/merchandising-unified.md › Synonyms). The notice, the search, Upload and
// Add New, then the table: a status switch, the type, the queries and what they lead to (a two-way
// row reads "Bidirectional"), and a row's Edit and Delete. Selecting rows shows the bulk switch
// ("Enable", "Mixed" when the chosen rows differ). Live's store has no synonyms: the rows are sample
// data from the store's own product words (data.ts), kept for the visit.
import { computed, ref } from 'vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpExpandableList from '@/components/MpExpandableList.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { useToast } from '@/composables/useToast'
import { useMerchPage } from '../../../merch'
import { newSynonymId, useStoreSynonyms, type Synonym } from './data'
import SynonymDrawer, { type SynonymDraft } from './SynonymDrawer.vue'
import UploadDialog from './UploadDialog.vue'

const { store, merch, trail } = useMerchPage()
const synonyms = useStoreSynonyms(store.key, merch)
const { success } = useToast()

// Clearing the field leaves it null.
const search = ref<string | null>('')
const rows = computed(() => {
  const text = (search.value ?? '').trim().toLowerCase()
  return synonyms.rows.filter((row) => !text || [...row.queries, ...row.leadsTo].some((word) => word.toLowerCase().includes(text)))
})

const HEADERS = [
  { title: 'Status', key: 'enabled', sortable: false },
  { title: 'Type', key: 'type', sortable: false },
  { title: 'Queries', key: 'queries', sortable: false },
  { title: 'Leads To', key: 'leadsTo', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const byId = (id: string) => synonyms.rows.find((row) => row.id === id)
function setEnabled(id: string, on: boolean | null) {
  const row = byId(id)
  if (!row) return
  row.enabled = !!on
  success('Synonym successfully updated')
}

// The bulk switch, for the rows that are ticked.
const selected = ref<string[]>([])
const chosen = computed(() => synonyms.rows.filter((row) => selected.value.includes(row.id)))
const allOn = computed(() => chosen.value.length > 0 && chosen.value.every((row) => row.enabled))
const mixed = computed(() => !allOn.value && chosen.value.some((row) => row.enabled))
function enableChosen(on: boolean | null) {
  for (const row of chosen.value) row.enabled = !!on
  success('Synonym successfully updated')
}

const uploading = ref(false)
const drawer = ref(false)
const editing = ref<Synonym | null>(null)
function edit(row: Synonym | null) {
  editing.value = row
  drawer.value = true
}
function save(draft: SynonymDraft) {
  const row = editing.value && byId(editing.value.id)
  if (row) Object.assign(row, draft)
  else synonyms.rows.unshift({ id: newSynonymId(), enabled: true, ...draft })
  success(row ? 'Synonym successfully updated' : 'Synonym successfully created')
}
function remove(id: string) {
  synonyms.rows = synonyms.rows.filter((row) => row.id !== id)
  selected.value = selected.value.filter((chosenId) => chosenId !== id)
  success('Synonym successfully removed')
}
</script>

<template>
  <CurPage title="Synonyms" :breadcrumb="trail('Search', 'Synonyms')">
    <template #actions>
      <!-- Named by its placeholder, as live's is; no message line. -->
      <v-text-field v-model="search" class="synonym-search" placeholder="Search synonym" aria-label="Search synonym" prepend-inner-icon="search" hide-details clearable />
      <v-btn variant="outlined" prepend-icon="upload" @click="uploading = true">Upload</v-btn>
      <v-btn color="primary" variant="flat" prepend-icon="plus" @click="edit(null)">Add New</v-btn>
    </template>

    <MpAlert tone="info" live="off">Changes to synonyms will take effect following the next product synchronization.</MpAlert>

    <CurTable v-model="selected" :headers="HEADERS" :items="rows" show-select>
      <template v-if="selected.length" #filters>
        <div class="d-flex align-center ga-4 text-body-2">
          <span class="font-weight-medium">{{ selected.length }} selected</span>
          <v-switch
            :model-value="allOn"
            :indeterminate="mixed"
            :label="mixed ? 'Mixed' : 'Enable'"
            color="primary"
            hide-details
            inset
            density="compact"
            @update:model-value="enableChosen"
          />
        </div>
      </template>
      <!-- Named select boxes. aria-checked is dropped: Vuetify's "mixed" is invalid on a native checkbox. -->
      <template #header.data-table-select="{ allSelected, selectAll, someSelected }">
        <v-checkbox-btn
          :model-value="allSelected"
          :indeterminate="someSelected && !allSelected"
          :aria-checked="undefined"
          aria-label="Select all synonyms"
          @update:model-value="selectAll(!allSelected)"
        />
      </template>
      <template #item.data-table-select="{ internalItem, isSelected, toggleSelect }">
        <v-checkbox-btn
          :model-value="isSelected(internalItem)"
          :aria-label="`Select ${internalItem.raw.queries.join(', ')}`"
          @update:model-value="toggleSelect(internalItem)"
        />
      </template>
      <template #item.enabled="{ item }">
        <v-switch
          :model-value="item.enabled"
          :label="item.enabled ? 'Enabled' : 'Disabled'"
          color="primary"
          hide-details
          inset
          density="compact"
          @update:model-value="(on: boolean | null) => setEnabled(item.id, on)"
        />
      </template>
      <template #item.type="{ item }">
        <v-chip size="small" variant="tonal">{{ item.type }}</v-chip>
      </template>
      <template #item.queries="{ item }">
        <MpExpandableList :items="item.queries" :visible="4" empty-text="—" />
      </template>
      <template #item.leadsTo="{ item }">
        <span v-if="item.type === 'Two way'" class="d-inline-flex align-center ga-1 text-medium-emphasis">
          <v-icon size="16">arrow-left-right</v-icon>Bidirectional
        </span>
        <MpExpandableList v-else :items="item.leadsTo" :visible="3" empty-text="—" />
      </template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Synonym actions" :itemLabel="item.queries[0] ?? item.type">
          <MpMenuItem title="Edit" icon="pencil" @click="edit(item)" />
          <v-divider class="my-1" />
          <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item.id)" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <SynonymDrawer v-model="drawer" :row="editing" @save="save" />
    <UploadDialog v-model="uploading" @uploaded="success('File is successfully uploaded')" />
  </CurPage>
</template>

<style scoped>
.synonym-search {
  width: var(--mp-component-toolbar-searchWidth);
}
</style>
