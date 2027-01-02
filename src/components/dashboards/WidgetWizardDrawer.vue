<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpAlert from '@/components/MpAlert.vue'
import { addBlockerMessage } from '@/davinci/widgetRequest'
import { getWidgetDescriptor } from '@/stores/dashboards/metricCatalog'
import type {
  DashboardFilterState,
  DashboardWidgetDraft,
  DashboardWidgetLibraryEntry,
} from '@/stores/dashboards/types'
import { useCopilotStore } from '@/stores/useCopilot'
import { useDashboardsStore } from '@/stores/useDashboards'
import { WIDGET_LIBRARY } from '@/stores/dashboards/widgetLibrary'
import WidgetLibraryStep from './wizard/WidgetLibraryStep.vue'
import WidgetEditStep from './wizard/WidgetEditStep.vue'

type WizardStage = 'pick' | 'edit'

const model = defineModel<boolean>({ default: false })

const props = defineProps<{
  accountId: string
  dashboardId: string
  dashboardFilters: DashboardFilterState
  initialDraft?: DashboardWidgetDraft | null
}>()

const dashboardsStore = useDashboardsStore()
const copilot = useCopilotStore()
const router = useRouter()

const stage = ref<WizardStage>('pick')
/** The ready-made widget that was chosen: the builder opens the same one. */
const chosen = ref<DashboardWidgetLibraryEntry | null>(null)
const draft = ref<DashboardWidgetDraft | null>(null)

const isEditing = computed(() => Boolean(props.initialDraft?.widgetId))

const drawerTitle = computed(() => {
  if (isEditing.value) return 'Edit widget'
  if (stage.value === 'edit') return 'Edit widget'
  return 'Add widget'
})

const drawerSubtitle = computed(() => {
  if (isEditing.value) return 'Update your widget and save the changes.'
  // A 2-step drawer's subtitle carries the position — a steps rail would
  // collapse to bare numbers at drawer width and add noise (wizard-pass
  // decision, 2026-08-30). Same "Step N of M — <label>" wording the
  // full-page MpWizardShell composes.
  if (stage.value === 'edit') return 'Step 2 of 2 — Refine and add to dashboard'
  return 'Step 1 of 2 — Choose what to monitor'
})

function libraryEntryToDraft(entry: DashboardWidgetLibraryEntry): DashboardWidgetDraft {
  return {
    dashboardId: props.dashboardId,
    type: entry.type,
    title: entry.title,
    subtitle: entry.description,
    dataSource: entry.dataSource,
    metricId: entry.metricId,
    drilldown: entry.drilldown,
    chartVariant: entry.chartVariant,
    query: entry.query,
  }
}

function reset() {
  stage.value = 'pick'
  draft.value = null
}

function initializeFromProps() {
  reset()
  const incoming = props.initialDraft
  if (!incoming) return

  // Editing existing widget — go straight to edit stage
  if (incoming.widgetId) {
    draft.value = { ...incoming }
    stage.value = 'edit'
    return
  }

  // Da Vinci-generated draft routed to Edit (e.g. via "Edit before adding" in copilot)
  if (incoming.aiProvenance) {
    draft.value = { ...incoming }
    stage.value = 'edit'
  }
}

watch(
  [model, () => props.initialDraft],
  ([isOpen]) => {
    if (isOpen) initializeFromProps()
  },
  { immediate: true, deep: true },
)

const confirmClose = ref(false)

watch(model, (isOpen) => {
  if (!isOpen) {
    dashboardsStore.closeWidgetEditor()
  }
})

function discardDraftAndClose() {
  confirmClose.value = false
  draft.value = null
  stage.value = 'pick'
  model.value = false
}

function handleLibrarySelect(entry: DashboardWidgetLibraryEntry) {
  chosen.value = entry
  draft.value = libraryEntryToDraft(entry)
  stage.value = 'edit'
}

// Hand off to Da Vinci: close the drawer and open the copilot instead.
function handleCreateWithAi() {
  close()
  copilot.open()
}

/** On to the widget builder: for a new widget, or to change what this one shows. */
function openBuilder() {
  const params = { accountId: props.accountId, dashboardId: props.dashboardId }
  const widgetId = props.initialDraft?.widgetId
  const from = draft.value?.query ? undefined : draft.value?.metricId
  const ready = draft.value?.query ? chosen.value?.id : undefined
  draft.value = null
  model.value = false
  router.push(widgetId ? { name: 'WidgetBuilderEdit', params: { ...params, widgetId } } : { name: 'WidgetBuilder', params, query: { from, ready } })
}

function handleDraftUpdate(next: DashboardWidgetDraft) {
  draft.value = next
}

function persist(): boolean {
  const current = draft.value
  if (!current) return false
  const descriptor = getWidgetDescriptor(current)
  if (!descriptor) return false

  const payload: DashboardWidgetDraft = {
    ...current,
    title: current.title?.trim() || descriptor.defaultTitle,
    drilldown: current.drilldown ?? descriptor.drilldown,
    aiProvenance: current.aiProvenance ?? props.initialDraft?.aiProvenance,
    widgetId: props.initialDraft?.widgetId,
  }

  if (payload.widgetId) {
    dashboardsStore.updateWidget(props.accountId, payload)
  } else {
    dashboardsStore.addWidget(props.accountId, payload)
  }
  return true
}

function close() {
  if (draft.value && stage.value === 'edit' && !isEditing.value) {
    confirmClose.value = true
    return
  }
  model.value = false
}

function goBack() {
  if (stage.value === 'edit' && !isEditing.value) {
    stage.value = 'pick'
    return
  }
  close()
}

function handleSave() {
  if (persist()) {
    draft.value = null
    model.value = false
  }
}

/** Why it cannot be added, said before the button is pressed: a full dashboard used to close the drawer without a word. */
const blocker = computed(() => {
  if (isEditing.value || !model.value) return null
  return dashboardsStore.addWidgetBlocker(props.accountId, draft.value ?? libraryEntryToDraft(WIDGET_LIBRARY[0]!))
})
/** What stops every widget, not only the one in hand. */
const fullBlocker = computed(() => (blocker.value && blocker.value.reason !== 'unsupported' ? blocker.value : null))

const editPrimaryLabel = computed(() => (isEditing.value ? 'Save changes' : 'Add to dashboard'))

const showFooterPrimary = computed(() => stage.value === 'edit')
</script>

<template>
  <MpDrawerWrapper
    v-model="model"
    :title="drawerTitle"
    :subtitle="drawerSubtitle" size="lg"
  >
    <div class="widget-wizard">
      <WidgetLibraryStep
        v-if="stage === 'pick'"
        :account-id="accountId"
        :filters="dashboardFilters"
        :blocker="fullBlocker"
        @select="handleLibrarySelect"
        @create-with-ai="handleCreateWithAi"
        @build="openBuilder"
      />

      <MpAlert v-if="stage === 'edit' && blocker" tone="warning" title="This widget can’t be added" class="mb-4">{{ addBlockerMessage(blocker) }}</MpAlert>
      <WidgetEditStep
        v-if="stage === 'edit' && draft"
        :account-id="accountId"
        :draft="draft"
        :filters="dashboardFilters"
        @update:draft="handleDraftUpdate"
        @build="openBuilder"
      />
    </div>

    <template v-if="stage === 'edit' && !isEditing" #footerStart>
      <v-btn
        variant="text"
        class="text-none"
        prepend-icon="arrow-left"
        @click="goBack"
      >
        Back
      </v-btn>
    </template>

    <template #footer>
      <v-btn variant="text" class="text-none" @click="close">Cancel</v-btn>
      <v-btn
        v-if="showFooterPrimary"
        color="primary"
        variant="flat"
        class="text-none"
        :disabled="!!blocker"
        @click="handleSave"
      >
        {{ editPrimaryLabel }}
      </v-btn>
    </template>
  </MpDrawerWrapper>

  <MpConfirmDialog
    v-model="confirmClose"
    danger
    title="Discard widget draft?"
    message="You have a widget configuration that hasn’t been added yet. Leaving now will discard it."
    confirm-label="Discard draft"
    @confirm="discardDraftAndClose"
  />
</template>

<style scoped lang="scss">
.widget-wizard {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}
</style>
