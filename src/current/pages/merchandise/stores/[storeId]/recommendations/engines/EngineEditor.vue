<script setup lang="ts">
// The recommendation engine editor — live …/recommendations/engines/create and …/:id/edit
// (docs/current-app/specs/merchandising-unified.md, "Recommendation Engines"), in the target app's
// wizard frame (MpWizardShell), as the campaign wizards are. Live's four steps in live's words:
// Select Page Type, Select Recommendation Type, Settings (with Fallback Settings) and Filters. A
// filter is edited in a form above its table and closed with Done, as a merchandising rule's
// condition is. Live's code snippet and preview are not in the spec and not drawn. Saving keeps the
// engine for the visit.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import CurTable from '../../../../../../kit/CurTable.vue'
import { SAMPLE_TODAY } from '../../../../../../kit/seed'
import MpErrorState from '@/components/MpErrorState.vue'
import MpExpandableList from '@/components/MpExpandableList.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWizardShell from '@/components/MpWizardShell.vue'
import MpWizardStepCard from '@/components/MpWizardStepCard.vue'
import { useToast } from '@/composables/useToast'
import { useWizardSteps } from '@/composables/useWizardSteps'
import InfoTip from '../../../InfoTip.vue'
import { CONDITION_FIELDS, fieldValues, useMerchPage } from '../../../merch'
import {
  FALLBACK_BEHAVIOURS, FALLBACK_TYPES, FILTER_ACTIONS, PAGE_TYPES, RECOMMENDATION_TYPES, blankFilter, newEngineId, useStoreEngines,
  type EngineFilter, type FallbackBehaviour, type PageKey, type TypeKey,
} from './data'

const props = defineProps<{
  /** The engine being edited; none when one is being created. */
  engineId?: string
}>()

const { store, merch, at } = useMerchPage()
const router = useRouter()
const { success } = useToast()
const state = useStoreEngines(store)
const listAt = at('recommendations/engines')

const engine = state.rows.find((row) => row.id === props.engineId)
const missing = !!props.engineId && !engine

const page = ref<PageKey | null>(engine?.page ?? null)
const type = ref<TypeKey | null>(engine?.type ?? null)
const name = ref(engine?.name ?? '')
// Typed numbers, kept as the fields hold them.
const min = ref(engine?.min != null ? String(engine.min) : '')
const max = ref(engine?.max != null ? String(engine.max) : '')
const notes = ref(engine?.notes ?? '')
const fallbackBehaviour = ref<FallbackBehaviour | null>(engine?.fallbackBehaviour ?? null)
/** One "Select Fallback" per row; a row not chosen yet is null. */
const fallbacks = ref<(string | null)[]>(engine?.fallbacks.length ? [...engine.fallbacks] : [null])
const filters = ref<EngineFilter[]>((engine?.filters ?? []).map((f) => ({ ...f, values: [...f.values] })))
const idShown = ref(false)

// Lists for the selects, as plain arrays.
const ACTIONS: string[] = [...FILTER_ACTIONS]
const FIELDS: string[] = [...CONDITION_FIELDS]
const BEHAVIOURS = FALLBACK_BEHAVIOURS.map((b) => ({ title: b.title, value: b.title, props: { subtitle: b.description } }))
/** Live: a fallback is a Newest or Popular products engine, and only an active one can be chosen. */
const fallbackChoices = computed(() =>
  state.rows
    .filter((row) => row.id !== engine?.id && FALLBACK_TYPES.includes(row.type))
    .map((row) => ({ title: row.name, value: row.id, props: { disabled: !row.active } })),
)

// One filter is edited at a time, in a form above the table, and closed with Done.
const editing = ref<string | null>(null)
const checked = ref(false)
function add() {
  const filter = blankFilter()
  filters.value.push(filter)
  edit(filter.id)
}
function edit(id: string) {
  editing.value = id
  checked.value = false
}
function done(filter: EngineFilter) {
  checked.value = true
  if (filter.field && filter.values.length) editing.value = null
}
function drop(id: string) {
  filters.value = filters.value.filter((f) => f.id !== id)
  if (editing.value === id) editing.value = null
}
const setField = (filter: EngineFilter, field: string) => Object.assign(filter, { field, values: [] })
const current = computed(() => filters.value.find((f) => f.id === editing.value))

const headers = [
  { title: 'Action', key: 'action', sortable: false },
  { title: 'Field', key: 'field', sortable: false },
  { title: 'Included Values', key: 'values', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const STEPS = ['Select Page Type', 'Select Recommendation Type', 'Settings', 'Filters']
const count = (text: string) => (text.trim() ? Number(text) : null)
/** Why the way on waits; said beside the button. */
const waitingFor = computed(() => {
  if (step.value === 1 && !page.value) return 'Select a page type'
  if (step.value === 2 && !type.value) return 'Select a recommendation type'
  if (step.value === 3 && !name.value.trim()) return 'Add a recommendation name'
  if (step.value === 3 && count(min.value) !== null && count(max.value) !== null && count(min.value)! > count(max.value)!) return 'The minimum is more than the maximum'
  if (step.value === 4 && editing.value) return 'Close the filter with Done'
  return undefined
})
const { step, maxStep, isLast, goTo, next, prev, unlockAll } = useWizardSteps(STEPS.length, { canAdvance: () => !waitingFor.value })
if (engine) unlockAll()

function save() {
  if (!page.value || !type.value) return
  const values = {
    name: name.value.trim(),
    page: page.value,
    type: type.value,
    min: count(min.value),
    max: count(max.value),
    notes: notes.value.trim(),
    fallbackBehaviour: fallbackBehaviour.value,
    fallbacks: fallbacks.value.filter((id): id is string => !!id),
    filters: filters.value,
    updated: SAMPLE_TODAY,
  }
  if (engine) Object.assign(engine, values)
  else state.rows.unshift({ id: newEngineId(), active: true, ...values })
  success(engine ? 'Recommendation successfully updated' : 'Recommendation successfully created')
  router.push(listAt)
}
</script>

<template>
  <MpErrorState v-if="missing" icon="sparkles" title="Not Found" description="The page you are trying to access doesn’t exist or has been moved." action-label="Recommendation Engines" @action="router.push(listAt)" />
  <MpWizardShell
    v-else
    :key="step"
    :title="engine ? 'Edit Recommendation Engine' : 'Create New Recommendation Engine'"
    eyebrow="Recommendations · Recommendation Engines"
    :subtitle="`Step ${step} of ${STEPS.length}`"
    :steps="STEPS"
    :current="step"
    :max-step="maxStep"
    :back-to="listAt"
    :hint="waitingFor"
    measure="lg"
    @select="goTo"
    @back="prev"
  >
    <template v-if="step === 1">
      <h2 class="text-h6 font-weight-bold mb-4">Select Page Type</h2>
      <v-row>
        <v-col v-for="choice in PAGE_TYPES" :key="choice.key" cols="12" sm="6" md="4">
          <MpOptionCard class="h-100" :selected="page === choice.key" :icon="choice.icon" :title="choice.title" :description="choice.description" :heading-level="3" @click="page = choice.key" />
        </v-col>
      </v-row>
    </template>

    <template v-else-if="step === 2">
      <h2 class="text-h6 font-weight-bold mb-4">Select Recommendation Type</h2>
      <v-row>
        <v-col v-for="choice in RECOMMENDATION_TYPES" :key="choice.key" cols="12" sm="6" md="4">
          <MpOptionCard class="h-100" :selected="type === choice.key" :icon="choice.icon" :title="choice.title" :description="choice.description" :heading-level="3" @click="type = choice.key">
            <template v-if="choice.beta" #title-append><v-chip size="small" color="info" variant="tonal">Beta</v-chip></template>
          </MpOptionCard>
        </v-col>
      </v-row>
    </template>

    <MpWizardStepCard v-else-if="step === 3" title="Settings">
      <MpFormGrid>
        <v-text-field v-model="name" label="Recommendation Name *" />
        <MpFormField label="Number of products displayed">
          <div class="d-flex align-center ga-3">
            <!-- No labels of their own: the group names the pair, each says which end it is. -->
            <v-text-field v-model="min" type="number" min="1" prefix="Min" aria-label="Minimum number of products displayed" />
            <v-text-field v-model="max" type="number" min="1" prefix="Max" aria-label="Maximum number of products displayed" />
            <InfoTip text="The widget will only be displayed if it reaches the minimum number of products defined here. It will not show more products than the maximum defined here." about="Number of products displayed" />
          </div>
        </MpFormField>
        <v-textarea v-model="notes" label="Recommendation Notes" rows="3" />
        <MpFormField v-if="engine" label="Recommendation ID" hint="Recommendation ID can be used to access recommendations widget directly via API">
          <code v-if="idShown" class="text-body-2">{{ engine.id }}</code>
          <div v-else><v-btn variant="outlined" @click="idShown = true">Show ID</v-btn></div>
        </MpFormField>

        <MpFormSection title="Fallback Settings" />
        <v-select v-model="fallbackBehaviour" :items="BEHAVIOURS" label="Select Fallback Behaviour" clearable>
          <template #append-inner>
            <InfoTip text="The fallback widget is used when the original widget cannot be populated. For example, if there is not enough data to calculate it. You can choose the fallback widget of type: 'Newest products', 'Popular Products'. Only active recommendations are selectable." about="Fallback Settings" />
          </template>
        </v-select>
        <div v-for="(_, i) in fallbacks" :key="i" class="mp-form-grid__trailing">
          <v-select v-model="fallbacks[i]" :items="fallbackChoices" label="Select Fallback" no-data-text="No data available" />
          <v-btn icon="trash-2" variant="text" aria-label="Remove fallback" @click="fallbacks.splice(i, 1)" />
        </div>
        <div><v-btn variant="text" prepend-icon="plus" @click="fallbacks.push(null)">Add Fallback</v-btn></div>
      </MpFormGrid>
    </MpWizardStepCard>

    <div v-else class="d-flex flex-column ga-4">
      <!-- The filter being edited: its row's parts as a form, closed with Done. -->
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
            label="Included Values"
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

      <CurTable title="Filters" :headers="headers" :items="filters" :items-per-page="-1" hide-default-footer empty-icon="list-filter" empty-text="There are no created filters yet.">
        <template #actions>
          <v-btn variant="outlined" prepend-icon="plus" :disabled="!!editing" @click="add">Add Filter</v-btn>
        </template>
        <template #item.action="{ item }"><MpStatusChip :status="item.action" size="sm" /></template>
        <template #item.field="{ item }">{{ item.field || '—' }}</template>
        <template #item.values="{ item }"><MpExpandableList :items="item.values" empty-text="—" /></template>
        <template #item.actions="{ item }">
          <div class="d-flex align-center justify-end ga-1">
            <v-btn icon="pencil" variant="text" size="small" aria-label="Edit filter" :disabled="!!editing" @click="edit(item.id)" />
            <v-btn icon="trash-2" variant="text" size="small" aria-label="Delete filter" @click="drop(item.id)" />
          </div>
        </template>
      </CurTable>
    </div>

    <template #footer>
      <v-btn variant="text" :to="listAt">Cancel</v-btn>
      <v-btn v-if="!isLast" color="primary" variant="flat" :disabled="!!waitingFor" @click="next">Next</v-btn>
      <v-btn v-else color="primary" variant="flat" :disabled="!!waitingFor" @click="save">Save</v-btn>
    </template>
  </MpWizardShell>
</template>
