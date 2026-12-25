<script setup lang="ts">
import { countLabel } from '@/merchandising/countLabel'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { limitSentence } from '@/plg/merchandising'
import { useMerchLinks } from '@/composables/useMerchLinks'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MerchProductCard from '@/components/merchandising/MerchProductCard.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { useToast } from '@/composables/useToast'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import {
  useMerchandisingStore,
  applyRuleToProducts,
  type MerchCondition,
  type MerchConditionAction,
} from '@/stores/useMerchandising'
import MerchNotUsedNote from './MerchNotUsedNote.vue'

const route = useRoute()
const links = useMerchLinks()
const router = useRouter()
const store = useMerchandisingStore()
const toast = useToast()

// Channel-scoped routes — this editor only mounts inside the merchandising shell.
const listRoute = computed(() => (links.to('MerchandisingChannelDefaults')))

/* ── Mode ─────────────────────────────────────────────────────── */
const ruleId = computed(() => String(route.params.ruleId))
const isNew = computed(() => ruleId.value === 'new')
const sourceRule = computed(() => (isNew.value ? null : store.getMerchRule(ruleId.value)))
const notFound = computed(() => !isNew.value && !sourceRule.value)

/* ── Editable draft (committed on Save) ───────────────────────── */
const draft = ref({
  name: sourceRule.value?.name ?? '',
  active: sourceRule.value?.active ?? true,
  collectionIds: [...(sourceRule.value?.collectionIds ?? [])],
  popularityWeight: sourceRule.value?.popularityWeight ?? 1,
  conditions: (sourceRule.value?.conditions ?? []).map((c) => ({ ...c, values: [...c.values] })),
})
const savedSnapshot = ref(JSON.stringify(draft.value))
const dirty = computed(() => JSON.stringify(draft.value) !== savedSnapshot.value)
const canSave = computed(() => dirty.value && draft.value.name.trim().length > 0 && draft.value.collectionIds.length > 0)

// Sidebar links and the header Back used to drop unsaved rule edits without a word.
const { confirmLeave, allowNextLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } =
  // Gone since (deleted in another tab): nothing left to lose, and the question is not on that page.
  useDirtyLeaveGuard(computed(() => dirty.value && !notFound.value), { title: 'Discard this rule?', message: 'Your rule changes are not saved. Leaving now discards them.' })

const collectionOptions = computed(() => store.collectionChoices(draft.value.collectionIds))

/* ── Popularity weight (Findify stops: 0 / 0.5x / 1x / 50x / 100x) ── */
const WEIGHT_STOPS = [0, 0.5, 1, 50, 100]
const WEIGHT_LABELS = ['0', '0.5x', '1x', '50x', '100x']
const advancedOpen = ref(false)
const weightIndex = computed({
  get: () => {
    const idx = WEIGHT_STOPS.indexOf(draft.value.popularityWeight)
    return idx === -1 ? 2 : idx
  },
  set: (idx: number) => { draft.value.popularityWeight = WEIGHT_STOPS[idx] ?? 1 },
})

/* ── Conditions: inline add/edit row ──────────────────────────── */
const ACTION_OPTIONS: Array<{ title: string; value: MerchConditionAction }> = [
  { title: 'Include', value: 'include' },
  { title: 'Exclude', value: 'exclude' },
  { title: 'Promote', value: 'promote' },
]

const editingId = ref<string | null>(null) // condition id being edited, or 'new'
const conditionDraft = ref<{ action: MerchConditionAction; weight: number; field: string; values: string[] }>({
  action: 'promote', weight: 50, field: '', values: [],
})

// The fields and their values are the store's own (src/merchandising/ruleFields.ts).
const fieldOptions = computed(() => Object.keys(store.ruleFields))
const valueOptions = computed(() => store.ruleFields[conditionDraft.value.field] ?? [])
const conditionValid = computed(() => !!conditionDraft.value.field && conditionDraft.value.values.length > 0)

// Another field has other values. (A watcher on the field also emptied a condition opened for editing.)
function onFieldChange() {
  conditionDraft.value.values = []
}

function startAddCondition() {
  editingId.value = 'new'
  conditionDraft.value = { action: 'promote', weight: 50, field: '', values: [] }
}

function startEditCondition(condition: MerchCondition) {
  editingId.value = condition.id
  conditionDraft.value = {
    action: condition.action,
    weight: condition.weight ?? 50,
    field: condition.field,
    values: [...condition.values],
  }
}

function confirmCondition() {
  if (!conditionValid.value) return
  const payload: MerchCondition = {
    id: editingId.value === 'new' ? `mc${Date.now()}` : editingId.value!,
    action: conditionDraft.value.action,
    field: conditionDraft.value.field,
    values: [...conditionDraft.value.values],
    ...(conditionDraft.value.action === 'promote' ? { weight: conditionDraft.value.weight } : {}),
  }
  if (editingId.value === 'new') {
    draft.value.conditions.push(payload)
  } else {
    const idx = draft.value.conditions.findIndex((c) => c.id === editingId.value)
    if (idx !== -1) draft.value.conditions[idx] = payload
  }
  editingId.value = null
}

function cancelCondition() {
  editingId.value = null
}

function removeCondition(id: string) {
  draft.value.conditions = draft.value.conditions.filter((c) => c.id !== id)
}

function conditionActionLabel(condition: MerchCondition) {
  if (condition.action === 'promote') return `Promote / (${condition.weight ?? 0})`
  return condition.action === 'include' ? 'Include' : 'Exclude'
}

/* ── Preview (live, reflects the draft) ───────────────────────── */
const previewCollectionId = ref(draft.value.collectionIds[0] ?? '')
watch(() => draft.value.collectionIds, (ids) => {
  if (!ids.includes(previewCollectionId.value)) previewCollectionId.value = ids[0] ?? ''
})

const previewExpanded = ref(false)

const previewProducts = computed(() => {
  const pinning = store.pinningRuleList.find((r) => r.collectionId === previewCollectionId.value)
  // As shoppers get them: a pin that does not work now is no pin.
  const held = store.idsHeldBy(previewCollectionId.value)
  const pinnedIds = (pinning?.pinnedProductIds ?? []).filter((id) => !store.pinIssue(id, held))
  const pinned = pinnedIds
    .map((id) => store.merchProductList.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => !!p)
  const rest = store.collectionProducts(previewCollectionId.value).filter((p) => !pinnedIds.includes(p.id))
  const ordered = applyRuleToProducts(draft.value, rest)
  return { pinned, ordered }
})

const previewGrid = computed(() => {
  const rows = [
    ...previewProducts.value.pinned.map((p) => ({ product: p, pinned: true })),
    ...previewProducts.value.ordered.map((p) => ({ product: p, pinned: false })),
  ]
  return previewExpanded.value ? rows : rows.slice(0, 8)
})

/* ── Save / delete ────────────────────────────────────────────── */
const confirmDelete = ref(false)

function save() {
  if (!canSave.value) return
  let id = ruleId.value
  if (isNew.value) {
    const created = store.createMerchRule()
    if (!created) {
      toast.error(limitSentence('collection_rules'))
      return
    }
    id = created.id
  }
  store.saveMerchRule({ id, ...draft.value, updatedAt: '' })
  savedSnapshot.value = JSON.stringify(draft.value)
  toast.success('Merchandising rule saved')
  if (isNew.value) router.replace(links.to('MerchandisingChannelRuleEdit', { ruleId: id }))
}

function performDelete() {
  allowNextLeave()
  if (sourceRule.value) store.deleteMerchRule(sourceRule.value.id)
  confirmDelete.value = false
  router.push(listRoute.value)
}
</script>

<template>
  <div v-if="!notFound" class="d-flex flex-column gap-4">
    <MpPageHeader
      :title="draft.name || 'New merchandising rule'"
      :subtitle="`${countLabel(draft.conditions.length, 'condition')} · ${countLabel(draft.collectionIds.length, 'collection')}`"
      :back-to="listRoute"
    >
      <template #actions>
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

    <MerchNotUsedNote what="merchandising rules" />

    <div class="rule-layout d-flex gap-4 align-start">
      <!-- Editor column -->
      <div class="rule-editor d-flex flex-column gap-4 flex-grow-1">
        <v-card variant="flat" border rounded="lg" class="rule-card">
          <MpFormGrid>
            <v-text-field v-model="draft.name" label="Rule name *" />
            <v-select
              v-model="draft.collectionIds"
              :items="collectionOptions"
              label="Collections *"
              multiple
              chips
              closable-chips
              hint="The rule applies to every selected collection"
              persistent-hint
            />

            <div>
              <button type="button" class="rule-advanced-toggle" @click="advancedOpen = !advancedOpen">
                <v-icon size="16">{{ advancedOpen ? 'chevron-down' : 'chevron-right' }}</v-icon>
                Advanced settings
              </button>
            </div>
            <v-expand-transition>
              <MpFormField
                v-if="advancedOpen"
                label="Popularity weight"
                hint="At 0 the popularity boost is disabled. Increase it to weight results toward popular products."
              >
                <template #default="{ labelId, descriptionId }">
                  <v-slider
                    v-model="weightIndex"
                    :min="0"
                    :max="4"
                    :step="1"
                    show-ticks="always"
                    :ticks="Object.fromEntries(WEIGHT_LABELS.map((l, i) => [i, l]))"
                    :aria-labelledby="labelId"
                    :aria-describedby="descriptionId"
                    class="mx-2"
                  />
                </template>
              </MpFormField>
            </v-expand-transition>
          </MpFormGrid>
        </v-card>

        <!-- Conditions -->
        <v-card variant="flat" border rounded="lg">
          <div class="d-flex align-center justify-space-between px-5 py-4">
            <h2 class="mp-section-title">Conditions</h2>
            <v-btn
              color="primary"
              variant="flat"
              size="small"
              class="text-none"
              prepend-icon="plus"
              :disabled="editingId !== null"
              @click="startAddCondition"
            >
              Add condition
            </v-btn>
          </div>
          <v-divider />

          <!-- Inline add/edit row -->
          <div v-if="editingId !== null" class="rule-condition-form px-5 py-4">
            <MpFormGrid :cols="2">
              <v-select
                v-model="conditionDraft.action"
                :items="ACTION_OPTIONS"
                label="Action"
              />
              <v-select
                v-model="conditionDraft.field"
                :items="fieldOptions"
                @update:model-value="onFieldChange"
                label="Field *"
              />
              <v-select
                v-model="conditionDraft.values"
                :items="valueOptions"
                label="Values *"
                multiple
                chips
                closable-chips
                :disabled="!conditionDraft.field"
                class="mp-form-grid__full"
              />
              <MpFormField
                v-if="conditionDraft.action === 'promote'"
                label="Boost strength"
                hint="Negative buries the matching products, positive boosts them."
                class="mp-form-grid__full"
              >
                <template #default="{ labelId, descriptionId }">
                  <v-slider
                    v-model="conditionDraft.weight"
                    :min="-100"
                    :max="100"
                    :step="10"
                    thumb-label
                    :aria-labelledby="labelId"
                    :aria-describedby="descriptionId"
                  />
                </template>
              </MpFormField>
              <div class="mp-form-grid__full d-flex justify-end gap-2">
                <v-btn variant="text" size="small" class="text-none" @click="cancelCondition">Cancel</v-btn>
                <v-btn
                  color="primary"
                  variant="flat"
                  size="small"
                  class="text-none"
                  :disabled="!conditionValid"
                  @click="confirmCondition"
                >
                  {{ editingId === 'new' ? 'Add' : 'Update' }}
                </v-btn>
              </div>
            </MpFormGrid>
          </div>
          <v-divider v-if="editingId !== null" />

          <v-table v-if="draft.conditions.length" density="comfortable">
            <thead>
              <tr>
                <th class="text-caption font-weight-bold">Action</th>
                <th class="text-caption font-weight-bold">Field</th>
                <th class="text-caption font-weight-bold">Values</th>
                <th class="rule-actions-col"><span class="d-sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="condition in draft.conditions" :key="condition.id">
                <td class="text-body-2 font-weight-medium text-no-wrap">{{ conditionActionLabel(condition) }}</td>
                <td class="text-body-2 text-medium-emphasis">{{ condition.field }}</td>
                <td>
                  <div class="d-flex gap-1 flex-wrap py-1">
                    <v-chip v-for="value in condition.values" :key="value" size="x-small" variant="tonal">{{ value }}</v-chip>
                  </div>
                </td>
                <td class="text-end">
                  <MpRowActionsMenu ariaLabel="Condition actions" :item-label="condition.field">
                    <MpMenuItem icon="pencil" title="Edit" @click="startEditCondition(condition)" />
                    <v-divider class="my-1" />
                    <MpMenuItem icon="trash-2" title="Delete" danger @click="removeCondition(condition.id)" />
                  </MpRowActionsMenu>
                </td>
              </tr>
            </tbody>
          </v-table>
          <MpEmptyState
            v-else-if="editingId === null"
            icon="list-plus"
            title="No conditions yet"
            description="Add a condition to include, exclude, or promote products in the selected collections."
            action-label="Add condition"
            action-icon="plus"
            @action="startAddCondition"
          />
        </v-card>
      </div>

      <!-- Preview column -->
      <v-card variant="flat" border rounded="lg" class="rule-preview flex-shrink-0">
        <div class="d-flex align-center justify-space-between px-4 py-3">
          <h2 class="mp-section-title">Preview</h2>
          <v-tooltip :text="previewExpanded ? 'Collapse preview' : 'Expand preview'" location="bottom">
            <template #activator="{ props: tooltip }">
              <v-btn
                v-bind="tooltip"
                :icon="previewExpanded ? 'minimize-2' : 'maximize-2'"
                variant="text"
                size="small"
                density="comfortable"
                :aria-label="previewExpanded ? 'Collapse preview' : 'Expand preview'"
                :aria-pressed="previewExpanded"
                @click="previewExpanded = !previewExpanded"
              />
            </template>
          </v-tooltip>
        </div>
        <v-divider />
        <div class="pa-4">
          <!-- Preview chrome, not a form field: `hide-details` keeps the product
               grid from shifting as the selection changes. -->
          <v-select
            v-model="previewCollectionId"
            :items="collectionOptions.filter((c) => draft.collectionIds.includes(c.value))"
            label="Collection"
            density="compact"
            hide-details
            class="mb-4"
          />
          <div v-if="!previewCollectionId" class="text-body-2 text-medium-emphasis text-center py-8">
            Select at least one collection to preview the rule.
          </div>
          <div v-else class="rule-preview-grid" :class="{ 'rule-preview-grid--expanded': previewExpanded }" role="region" aria-label="Rule preview" tabindex="0">
            <MerchProductCard
              v-for="(entry, index) in previewGrid"
              :key="entry.product.id"
              :product="entry.product"
              :pinned="entry.pinned"
              :rank="index + 1"
              :interactive="false"
            />
          </div>
        </div>
      </v-card>
    </div>

    <!-- Delete confirm -->
    <MpConfirmDialog
      :model-value="confirmDelete"
      :title="`Delete “${draft.name}”?`"
      message="Product ordering in the affected collections reverts to default ranking."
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
    title="Merchandising rule not found"
    description="This rule may have been deleted, or the link is incorrect."
    action-label="Back to Default Merchandising"
    action-icon="arrow-left"
    @action="router.push(listRoute)"
  />
</template>

<style scoped>
.rule-editor {
  min-width: 0;
}

.rule-card {
  padding: var(--mp-component-card-padding);
}

.rule-actions-col {
  width: var(--mp-space-64);
}

.rule-preview {
  width: var(--mp-layout-inboxListWidth);
  position: sticky;
  top: var(--mp-space-16);
}

.rule-preview-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--mp-space-10);
  max-height: 60vh;
  overflow-y: auto;
}

.rule-preview-grid:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.rule-preview-grid--expanded {
  grid-template-columns: repeat(3, 1fr);
  max-height: none;
}

.rule-advanced-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-4);
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
  font: inherit;
  font-size: var(--mp-text-label-fontSize);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface-muted);
}

.rule-advanced-toggle:hover {
  color: var(--accent-default);
}

.rule-advanced-toggle:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  border-radius: var(--mp-radius-4);
}

.rule-condition-form {
  background: var(--surface-secondary);
}

@media (max-width: 1100px) {
  .rule-layout {
    flex-direction: column;
  }

  .rule-editor {
    width: 100%;
  }

  .rule-preview {
    width: 100%;
    position: static;
  }

  .rule-preview-grid {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  }
}
</style>
