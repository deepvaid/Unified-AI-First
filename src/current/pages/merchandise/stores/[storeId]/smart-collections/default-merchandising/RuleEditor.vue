<script setup lang="ts">
// The merchandising rule editor — live …/default-merchandising/merch-rule/create and
// merch-rule/:ruleId/edit (docs/current-app/specs/merchandising-unified.md). Live's parts: Rule Name,
// Cancel and Save, Select Collections with its ⓘ, Advanced Settings (Popularity Weight), Add
// Condition, the conditions table and the Preview panel. Live's store has no collections, so how a
// condition looks while it is edited was not seen: it is a form above the table (Action, strength,
// Field, Values, Done), and the preview's product cards are the design system's; the wording is the app's own. The trail's last level is
// the page's title (live's page has none). Saving keeps the rule for the visit.
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import CurPage from '../../../../../../kit/CurPage.vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import MerchProductCard from '@/components/merchandising/MerchProductCard.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpExpandableList from '@/components/MpExpandableList.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useToast } from '@/composables/useToast'
import InfoTip from '../../../InfoTip.vue'
import {
  CONDITION_ACTIONS, CONDITION_FIELDS, PROMOTE_LEVELS, blankCondition, collectionName, fieldValues, newId, previewProducts, useMerchPage,
  type Condition,
} from '../../../merch'

const props = defineProps<{
  /** The rule being edited; none when a rule is being created. */
  ruleId?: string
}>()

const { merch, trail, rulesAt } = useMerchPage()
const router = useRouter()
const { success } = useToast()

const rule = merch.rules.find((r) => r.id === props.ruleId)
const missing = !!props.ruleId && !rule

const name = ref(rule?.name ?? '')
const collectionIds = ref<string[]>([...(rule?.collectionIds ?? [])])
const weight = ref(rule?.weight ?? 2)
const conditions = ref<Condition[]>((rule?.conditions ?? []).map((c) => ({ ...c, values: [...c.values] })))
const state = () => JSON.stringify([name.value, collectionIds.value, weight.value, conditions.value])
const saved = state()
const dirty = computed(() => state() !== saved)

// Lists for the selects, as plain arrays.
const ACTIONS: string[] = [...CONDITION_ACTIONS]
const LEVELS: string[] = [...PROMOTE_LEVELS]
const FIELDS: string[] = [...CONDITION_FIELDS]
const WEIGHTS: Record<number, string> = { 0: '0', 1: '0.5x', 2: '1x', 3: '50x', 4: '100x' }

/** A collection has one merchandising rule: one that has another's is not offered. */
const collections = computed(() => merch.collections.map((c) => ({
  title: c.name,
  value: c.id,
  props: { disabled: merch.rules.some((r) => r.id !== rule?.id && r.collectionIds.includes(c.id)) },
})))

const advanced = ref(false)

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
function done(condition: Condition) {
  checked.value = true
  if (condition.field && condition.values.length) editing.value = null
}
function drop(id: string) {
  conditions.value = conditions.value.filter((c) => c.id !== id)
  if (editing.value === id) editing.value = null
}
const setField = (condition: Condition, field: string) => Object.assign(condition, { field, values: [] })
const current = computed(() => conditions.value.find((c) => c.id === editing.value))
const actionText = (c: Condition) => (c.action === 'Promote' ? `Promote · ${c.level}` : c.action)

const headers = [
  { title: 'Action', key: 'action', sortable: false },
  { title: 'Field', key: 'field', sortable: false },
  { title: 'Values', key: 'values', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

// Preview: one of the rule's collections, as the conditions leave it.
const previewId = ref<string | null>(null)
const wide = ref(false)
watch(collectionIds, (ids) => { if (previewId.value && !ids.includes(previewId.value)) previewId.value = null })
const previewChoices = computed(() => collectionIds.value.map((id) => ({ title: collectionName(merch, id), value: id })))
const preview = computed(() => (previewId.value ? previewProducts(merch, previewId.value, conditions.value) : []))

const canSave = computed(() => dirty.value && !!name.value.trim() && collectionIds.value.length > 0 && conditions.value.length > 0 && !editing.value)
const leaving = ref(false)
const cancel = () => (dirty.value ? (leaving.value = true) : router.push(rulesAt))
function save() {
  const values = { name: name.value.trim(), collectionIds: [...collectionIds.value], weight: weight.value, conditions: conditions.value }
  if (rule) Object.assign(rule, values)
  else merch.rules.push({ id: newId('rule'), active: true, ...values })
  success(rule ? 'Merchandising rule successfully updated' : 'Merchandising rule successfully created')
  router.push(`${rulesAt}?tab=merchandising`)
}
</script>

<template>
  <MpErrorState v-if="missing" icon="sliders-horizontal" title="Not Found" description="The page you are trying to access doesn’t exist or has been moved." action-label="Default Merchandising" @action="router.push(rulesAt)" />
  <CurPage
    v-else
    :title="rule ? 'Edit Merchandising Rule' : 'Create Merchandising Rule'"
    :breadcrumb="trail('Smart Collections', ['Default Merchandising', `${rulesAt}?tab=merchandising`], rule ? 'Edit Merchandising Rule' : 'Create Merchandising Rule')"
  >
    <template #actions>
      <v-btn variant="text" @click="cancel">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!canSave" @click="save">Save</v-btn>
    </template>

    <v-row>
      <v-col v-show="!wide" cols="12" lg="7" class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <MpFormGrid>
            <v-text-field v-model="name" label="Rule Name *" />
            <v-select v-model="collectionIds" :items="collections" label="Select Collections *" multiple chips closable-chips>
              <template #append-inner><InfoTip text="Some collections are unavailable because rules are already applied to them." about="Select Collections" /></template>
            </v-select>
          </MpFormGrid>
          <div class="d-flex align-center justify-end ga-2">
            <v-tooltip text="Advanced Settings" location="top">
              <template #activator="{ props: tip }">
                <v-btn v-bind="tip" icon="settings" variant="text" aria-label="Advanced Settings" :aria-expanded="advanced" @click="advanced = !advanced" />
              </template>
            </v-tooltip>
            <v-btn variant="outlined" prepend-icon="plus" :disabled="!collectionIds.length || !!editing" @click="add">Add Condition</v-btn>
          </div>
        </v-card>

        <v-card v-if="advanced" flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-3">
          <MpSectionHeader title="Popularity Weight" />
          <p class="text-body-2 text-medium-emphasis">At 0 the popularity boost is disabled. Adjust the value to boost the popularity score to meet your desired outcome.</p>
          <v-slider v-model="weight" :min="0" :max="4" :step="1" :ticks="WEIGHTS" show-ticks="always" color="primary" aria-label="Popularity Weight" hide-details class="mb-6" />
        </v-card>

        <!-- The condition being edited: its row's parts as a form, closed with Done. -->
        <v-card v-if="current" flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <MpFormGrid :cols="2">
            <v-select v-model="current.action" :items="ACTIONS" label="Action" />
            <v-select v-if="current.action === 'Promote'" v-model="current.level" :items="LEVELS" label="Promote strength">
              <template #append-inner>
                <InfoTip text="Caution: There is a performance risk to implementing too many 'Promote' conditions. We recommend up to 5 Promote Rules. Limit: 9 rules." about="Promote" />
              </template>
            </v-select>
            <v-select
              :model-value="current.field || null"
              :items="FIELDS"
              label="Field"
              :class="{ 'mp-form-grid__full': current.action !== 'Promote' }"
              :error-messages="checked && !current.field ? 'Field is required' : ''"
              @update:model-value="(field: string) => setField(current!, field)"
            />
            <v-select
              v-model="current.values"
              :items="fieldValues(merch, current.field)"
              label="Values"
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

        <CurTable
          :headers="headers"
          :items="conditions"
          :items-per-page="-1"
          hide-default-footer
          empty-icon="sliders-horizontal"
          empty-text="No conditions have been added yet"
          empty-description="Click &quot;Add Condition&quot; to create your first merchandising rule."
        >
          <template #item.action="{ item }"><MpStatusChip :status="actionText(item)" size="sm" /></template>
          <template #item.field="{ item }">{{ item.field || '—' }}</template>
          <template #item.values="{ item }"><MpExpandableList :items="item.values" empty-text="—" /></template>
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
          <!-- Named by its placeholder, as live's is; no message line. -->
          <v-select v-model="previewId" :items="previewChoices" class="flex-grow-0" placeholder="Select Collection" aria-label="Select Collection" hide-details no-data-text="No data available" />
          <template v-if="previewId && preview.length">
            <div class="mp-meta-label text-medium-emphasis">{{ preview.length }} Products</div>
            <div class="preview-grid">
              <MerchProductCard v-for="product in preview" :key="product.id" :product="product" :interactive="false" />
            </div>
          </template>
          <MpEmptyState
            v-else-if="previewId"
            icon="search-x"
            title="No Results Found For Preview"
            description="We couldn’t find any results matching the selected collection. Try creating or removing conditions to find similar results."
            :heading-level="3"
          />
          <MpEmptyState v-else icon="image" title="Preview will appear when fields are selected." :heading-level="3" />
        </v-card>
      </v-col>
    </v-row>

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

<style scoped>
.preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-toolbar-titleMinWidth), 1fr));
  gap: var(--mp-space-12);
}
</style>
