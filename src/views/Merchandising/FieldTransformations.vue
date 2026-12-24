<script setup lang="ts">
import { computed, ref } from 'vue'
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
import MerchNotUsedNote from './MerchNotUsedNote.vue'
import { useMerchandisingStore, type FieldTransformation } from '@/stores/useMerchandising'

const store = useMerchandisingStore()
const toast = useToast()
const search = ref('')

const headers = [
  { title: 'Status', key: 'status', sortable: false, width: 140 },
  { title: 'Name', key: 'name', sortable: true },
  { title: 'Input field', key: 'inputField', sortable: false, width: 180, hideBelow: 'md' as const },
  { title: 'Output field', key: 'outputField', sortable: false, width: 200, hideBelow: 'md' as const },
  { title: 'Rule type', key: 'ruleType', sortable: false, width: 200, hideBelow: 'md' as const },
  { title: 'Translations', key: 'translations', sortable: false, width: 180, hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 64 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

const ruleTypeLabel: Record<FieldTransformation['ruleType'], string> = {
  field_manipulation: 'Field Manipulation',
  value_transformation: 'Value Transformation',
}

const ruleTypeOptions = [
  { title: 'Field Manipulation', value: 'field_manipulation' },
  { title: 'Value Transformation', value: 'value_transformation' },
]

function onToggle(item: FieldTransformation) {
  store.toggleFieldStatus(item.id)
}

// Searched here, not through the table's `search`, so the toolbar's record count follows it.
const filteredRules = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return store.fieldList
  return store.fieldList.filter((r) => [r.name, r.inputField, r.outputField ?? ''].some((v) => v.toLowerCase().includes(term)))
})

function duplicate(item: FieldTransformation) {
  const copy = store.duplicateField(item.id)
  if (copy) toast.info(`Rule duplicated as “${copy.name}”`)
}

/* ── Edit drawer ───────────────────────────────────────────────── */
const editDrawer = ref(false)
const editTarget = ref<FieldTransformation | null>(null)
const editDraft = ref({
  name: '',
  inputField: '',
  outputField: '',
  ruleType: 'field_manipulation' as FieldTransformation['ruleType'],
  translations: [] as string[],
})
const editTranslationInput = ref('')

function openCreate() {
  editTarget.value = null
  editDraft.value = { name: '', inputField: '', outputField: '', ruleType: 'field_manipulation', translations: [] }
  editTranslationInput.value = ''
  editDrawer.value = true
}

function openEdit(item: FieldTransformation) {
  editTarget.value = item
  editDraft.value = {
    name: item.name,
    inputField: item.inputField,
    outputField: item.outputField ?? '',
    ruleType: item.ruleType,
    translations: [...item.translations],
  }
  editTranslationInput.value = ''
  editDrawer.value = true
}

function addEditTranslation() {
  const trimmed = editTranslationInput.value.trim().toUpperCase()
  if (!trimmed || editDraft.value.translations.includes(trimmed)) {
    editTranslationInput.value = ''
    return
  }
  editDraft.value.translations.push(trimmed)
  editTranslationInput.value = ''
}

function removeEditTranslation(lang: string) {
  editDraft.value.translations = editDraft.value.translations.filter((l) => l !== lang)
}

function submitEdit() {
  const name = editDraft.value.name.trim()
  const inputField = editDraft.value.inputField.trim()
  if (!name || !inputField) return
  const payload = {
    name,
    inputField,
    outputField: editDraft.value.outputField.trim() || null,
    ruleType: editDraft.value.ruleType,
    translations: editDraft.value.translations,
  }
  if (editTarget.value) store.saveField(editTarget.value.id, payload)
  else store.createField(payload)
  editDrawer.value = false
  toast.info(`Rule “${name}” ${editTarget.value ? 'updated' : 'created'}`)
}

/* ── Delete confirm ────────────────────────────────────────────── */
const confirmDeleteOpen = ref(false)
const pendingDelete = ref<FieldTransformation | null>(null)

function askDelete(item: FieldTransformation) {
  pendingDelete.value = item
  confirmDeleteOpen.value = true
}

function doDelete() {
  if (pendingDelete.value) {
    store.deleteField(pendingDelete.value.id)
    toast.info(`Rule “${pendingDelete.value.name}” deleted`)
  }
  pendingDelete.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Field Transformations"
      :subtitle="`Rewrite product attributes before indexing for ${store.activeStore.domain}`"
    >
      <template #actions>
        <v-btn
          color="primary"
          variant="flat"
          class="text-none"
          prepend-icon="plus"
          @click="openCreate"
        >
          Create new rule
        </v-btn>
      </template>
    </MpPageHeader>

    <MerchNotUsedNote what="field transformations" />

    <v-card flat border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:search="search"
        title="Rules"
        search-placeholder="Search rules…"
        :total-count="filteredRules.length"
      />

      <v-data-table
        :headers="visibleHeaders"
        :items="filteredRules"
        item-value="id"
        hover
        density="comfortable"
        :items-per-page="20"
        fixed-header
        class="flex-grow-1"
      >
        <!-- Row switch: `hide-details` is deliberate so a table row stays one line tall. -->
        <template #item.status="{ item }">
          <div class="d-flex align-center flex-wrap flex-sm-nowrap gap-2">
            <v-switch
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
              {{ item.status === 'active' ? 'Active' : 'Inactive' }}
            </span>
          </div>
        </template>

        <template #item.name="{ item }">
          <span class="font-weight-medium text-body-2" :class="{ 'text-break': !isVisible('ruleType') }">{{ item.name }}</span>
          <!-- What has no room for its own column is said here. -->
          <div v-if="!isVisible('ruleType')" class="text-caption text-medium-emphasis">
            <div>{{ ruleTypeLabel[item.ruleType] }}</div>
            <div class="text-break">{{ item.inputField }}<template v-if="item.outputField"> to {{ item.outputField }}</template></div>
            <div v-if="item.translations.length">Translations: {{ item.translations.join(', ') }}</div>
          </div>
        </template>

        <template #item.inputField="{ item }">
          <span class="text-body-2">{{ item.inputField }}</span>
        </template>

        <template #item.outputField="{ item }">
          <span v-if="item.outputField" class="text-body-2">{{ item.outputField }}</span>
          <span v-else class="text-body-2 text-medium-emphasis">—</span>
        </template>

        <template #item.ruleType="{ item }">
          <v-chip size="x-small" variant="tonal" color="primary" class="font-weight-medium">
            {{ ruleTypeLabel[item.ruleType] }}
          </v-chip>
        </template>

        <template #item.translations="{ item }">
          <div class="d-flex flex-wrap gap-1">
            <v-chip
              v-for="lang in item.translations"
              :key="lang"
              size="x-small"
              variant="tonal"
              color="info"
              class="font-weight-bold"
            >
              {{ lang }}
            </v-chip>
          </div>
        </template>

        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Rule actions" :item-label="item.name">
            <MpMenuItem icon="pencil" title="Edit rule" @click="openEdit(item)" />
            <MpMenuItem icon="copy" title="Duplicate" @click="duplicate(item)" />
            <MpMenuItem
              :icon="item.status === 'active' ? 'circle-pause' : 'circle-play'"
              :title="item.status === 'active' ? 'Disable' : 'Enable'"
              @click="onToggle(item)"
            />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="askDelete(item)" />
          </MpRowActionsMenu>
        </template>

        <template #no-data>
          <MpEmptyState
            :emphasis="search ? 'default' : 'prominent'"
            illustration="empty-generic"
            icon="wand-sparkles"
            :title="search ? 'No rules match your search' : 'No field transformation rules yet'"
            :description="search ? 'Try a different search term.' : 'Add a rule to normalize, rename, or translate product fields before they enter the search index.'"
            :action-label="search ? 'Clear search' : 'Create new rule'"
            :action-icon="search ? 'x' : 'plus'"
            @action="search ? (search = '') : openCreate()"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Edit rule drawer -->
    <MpDrawerWrapper v-model="editDrawer" :title="editTarget ? 'Edit rule' : 'Create new rule'" subtitle="How a product field is rewritten before search reads it">
      <MpFormGrid>
        <v-text-field v-model="editDraft.name" label="Rule name *" autofocus />
        <v-text-field v-model="editDraft.inputField" label="Input field *" />
        <v-text-field
          v-model="editDraft.outputField"
          label="Output field"
          hint="Leave blank to transform in place"
          persistent-hint
        />
        <v-select v-model="editDraft.ruleType" label="Rule type" :items="ruleTypeOptions" />
        <v-text-field
          v-model="editTranslationInput"
          label="Translations"
          hint="Type a language code, then press Enter"
          persistent-hint
          @keydown.enter.prevent="addEditTranslation"
        />
        <div v-if="editDraft.translations.length > 0" class="d-flex flex-wrap gap-1">
          <v-chip
            v-for="lang in editDraft.translations"
            :key="lang"
            size="small"
            variant="tonal"
            color="info"
            closable
            @click:close="removeEditTranslation(lang)"
          >
            {{ lang }}
          </v-chip>
        </div>
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="editDrawer = false">Cancel</v-btn>
        <v-btn
          color="primary"
          variant="flat"
          class="text-none"
          :disabled="!editDraft.name.trim() || !editDraft.inputField.trim()"
          @click="submitEdit"
        >
          {{ editTarget ? 'Save changes' : 'Create rule' }}
        </v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      v-model="confirmDeleteOpen"
      title="Delete rule?"
      :message="`“${pendingDelete?.name}” will be permanently deleted. This cannot be undone.`"
      confirm-label="Delete"
      danger
      @confirm="doDelete"
    />

  </div>
</template>
