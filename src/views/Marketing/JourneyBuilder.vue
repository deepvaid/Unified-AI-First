<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import MpBuilderShell from '@/components/MpBuilderShell.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { sampleEmailNamed } from '@/marketing/sampleEmails'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import JourneyFlowColumn from '@/components/marketing/JourneyFlowColumn.vue'
import { categoryColor, categoryLabel } from '@/components/marketing/flowTheme'
import { useCampaignsStore, type JourneyStatus } from '@/stores/useCampaigns'
import { useDataJourneysStore } from '@/stores/useDataJourneys'
import { useCopilotStore } from '@/stores/useCopilot'
import { useContentStore } from '@/stores/useContent'
import { useContactsStore } from '@/stores/useContacts'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import { useAccountsStore } from '@/stores/useAccounts'
import { useFormsStore } from '@/stores/useForms'
import { useMarketingAssetsStore } from '@/stores/useMarketingAssets'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useAccountRecords } from '@/composables/useAccountRecords'
import type { CatalogItem, FlowNode } from '@/stores/journeyFlowData'
import { catalogByKind, dataNodeCatalog, fieldError, isOff, makeNode, nameTrigger, nodeCatalog, type ConfigField } from '@/stores/journeyFlowData'
import { addNodeAfter as insertNodeAfter, buildSegments, createNodeFromCatalog, detachNode, flowValidation, isEnd, removeNode, swapWithNext, type FlowSegment } from '@/composables/useFlowTree'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { addressError } from '@/service/drafts'

// Rebuilt from the production journey builder (/journeys/:id/journey-builder,
// crawled 2026-09-02 — docs/rebuild/journey-builder/). Production is a free-form
// Vue Flow canvas; the sandbox keeps its tree layout (JourneyFlowColumn) and
// reproduces every palette item, node form, action and state on top of it.

const router = useRouter()
const route = useRoute()
const accountId = computed(() => route.params.accountId as string)

// One builder, two domains: marketing journeys (default) and data journeys
// (route meta flowDomain: 'data') — different store, palette, and back route.
const isData = computed(() => route.meta.flowDomain === 'data')
const entityLabel = computed(() => (isData.value ? 'data journey' : 'journey'))
const listRoute = computed(() => ({ name: isData.value ? 'DataJourneys' : 'Journeys', params: { accountId: accountId.value } }))

const store = useCampaignsStore()
const dataStore = useDataJourneysStore()
const { own, products } = useAccountRecords(accountId)
const contentStore = useContentStore()
const contentNames = computed(() => contentStore.activeItems.map(c => c.name))
/** The email a step sends, for its card. */
const emailFor = (name: string) => (name ? contentStore.activeItems.find(c => c.name === name)?.blocks ?? (own.value ? undefined : sampleEmailNamed(name)) : undefined)
const contactsStore = useContactsStore()
const cdpStore = useCdpEntitiesStore()
const formsStore = useFormsStore()
const assetsStore = useMarketingAssetsStore()
const salesChannels = useSalesChannelsStore()
/** What an account someone signed up for has, in place of the choices a step comes with. */
const ownOptions: Record<NonNullable<ConfigField['ownFrom']>, () => string[]> = {
  stores: () => salesChannels.webStoreChannels(accountId.value).map(s => s.name),
  forms: () => formsStore.forms.map(f => f.name),
  fields: () => [...cdpStore.defaultFields.map(f => f.name), ...cdpStore.fields.map(f => f.displayName || f.name)],
  brands: () => [useAccountsStore().activeAccount.name],
  campaigns: () => store.campaigns.map(c => c.name),
  campaignTags: () => assetsStore.tags.map(t => t.name),
  secureLists: () => cdpStore.secureLists.map(l => l.name),
  journeys: () => store.journeys.map(j => j.name),
  tables: () => cdpStore.tables.map(t => t.name),
  tableFields: () => cdpStore.tables.flatMap(t => t.columns.map(c => `${t.name}.${c.name}`)),
  // Nothing outside is connected yet; its own tables can always be written to.
  imports: () => [],
  uploads: () => ['Manual upload'],
  exports: () => ['Relational Tables'],
  audiences: () => [],
}
/** A field's choices: the account's own segments, lists or products, or the ones the step comes with. */
function optionsOf(f: ConfigField): string[] {
  if (f.optionsFrom === 'segments') return contactsStore.segments.map(s => s.name)
  if (f.optionsFrom === 'lists') return cdpStore.lists.filter(l => l.type === 'Normal').map(l => l.name)
  if (f.optionsFrom === 'products') return [...new Set(products.value.map(p => p.name))]
  const options = f.options ?? []
  return own.value && f.ownFrom ? [...options.filter(o => o.startsWith('Any ')), ...ownOptions[f.ownFrom]()] : options
}

/** Where the account makes what a step has to choose from. */
const MAKE: Partial<Record<string, { none: string; label: string; to: string }>> = {
  lists: { none: 'You have no lists yet.', label: 'Create a list', to: 'CreateList' },
  segments: { none: 'You have no segments yet.', label: 'Create a segment', to: 'SegmentBuilderChooser' },
  products: { none: 'You have no products yet.', label: 'Open Products', to: 'Products' },
  forms: { none: 'You have no forms yet.', label: 'Create a form', to: 'FormSelection' },
  stores: { none: 'You have no web store yet.', label: 'Open Sales channels', to: 'SalesChannels' },
  content: { none: 'You have no email content yet.', label: 'Create email content', to: 'ContentTemplates' },
}
/** Set for a required field the account has nothing for. */
function missingFor(f: ConfigField) {
  if (!f.label.endsWith('*')) return undefined
  if (f.type === 'content-picker') return contentNames.value.length ? undefined : MAKE.content
  const from = f.optionsFrom ?? (own.value ? f.ownFrom : undefined)
  return from && !optionsOf(f).length ? MAKE[from] : undefined
}
const journeyId = computed(() => Number(route.params.id))
const journey = computed(() =>
  isData.value
    ? dataStore.dataJourneys.find(j => j.id === journeyId.value)
    : store.journeys.find(j => j.id === journeyId.value),
)
// The builder works on a copy of the saved journey, so Discard is simply not saving it.
const savedFlow = computed<FlowNode[]>(() =>
  (isData.value ? dataStore.flows[journeyId.value] : store.journeyFlows[journeyId.value]) ?? [],
)
const nodes = ref<FlowNode[]>([])
const journeyName = ref('')
function openSaved() {
  nodes.value = JSON.parse(JSON.stringify(savedFlow.value)) as FlowNode[]
  journeyName.value = journey.value?.name ?? ''
}
watch(journeyId, openSaved, { immediate: true })
const domainCatalog = computed(() => (isData.value ? dataNodeCatalog : nodeCatalog))

// Marketing journeys speak Active/Paused/Draft; data journeys speak Enabled/Disabled.
function setStatus(status: JourneyStatus) {
  if (isData.value) {
    dataStore.setDataJourneyStatus(
      journeyId.value,
      status === 'Active' ? 'Enabled' : status === 'Paused' ? 'Disabled' : 'Draft',
    )
  } else {
    store.setJourneyStatus(journeyId.value, status)
  }
}

// ── Save persistence + dirty indicator ───────────────────────────────────────
// Production has no dirty state and confirms every Exit; the chip + guard only
// interrupt when there is something to lose: a step, the name, or a step's
// settings that were typed and not applied.
const savedJson = computed(() => JSON.stringify([savedFlow.value, journey.value?.name ?? '']))
const openJson = computed(() => JSON.stringify([nodes.value, journeyName.value]))
const isDirty = computed(() => openJson.value !== savedJson.value || stepDirty.value)
// Another tab saved this journey: follow it, unless there are edits here.
watch(savedJson, (_, before) => { if (openJson.value === before) openSaved() })
const {
  confirmLeave,
  discardAndLeave,
  leaveTitle,
  leaveMessage,
  leaveConfirmLabel,
} = useDirtyLeaveGuard(isDirty, {
  title: 'Exit journey?',
  message: 'Changes which are not saved will be lost. Do you wish to continue?',
  beforeUnload: true,
})

function persistFlow() {
  if (isData.value) dataStore.saveDataJourneyFlow(journeyId.value, nodes.value, journeyName.value)
  else store.saveJourneyFlow(journeyId.value, nodes.value, journeyName.value)
}

function rename() {
  journeyName.value = nameInput.value.trim() || journeyName.value
  editingName.value = false
}
const journeyStatus = computed(() => journey.value?.status ?? 'Draft')
const editingName = ref(false)
const nameInput = ref('')
const toast = useToast()
const selectedNodeId = ref<string | null>(null)

// Icon-tile accent (soft container + colored glyph) shared by palette rows and
// the config-panel header; 'end' has no theme CSS var → neutral mix.
const tileStyle = (c: keyof typeof categoryColor) => c === 'end'
  ? { background: 'rgba(var(--v-theme-on-surface), 0.08)', color: 'rgba(var(--v-theme-on-surface), 0.65)' }
  : { background: `rgba(var(--v-theme-${categoryColor[c]}), 0.12)`, color: `rgb(var(--v-theme-${categoryColor[c]}))` }

// Step palette — production's five sections in production order (Triggers open
// by default, the rest collapsed). Data journeys expose triggers + actions only.
interface PaletteSection { key: string; label: string; color: string; items: CatalogItem[] }

const paletteSections = computed<PaletteSection[]>(() => {
  const catalog = domainCatalog.value
  const sections: PaletteSection[] = [
    { key: 'triggers', label: needsTrigger.value ? 'Triggers' : 'Change the trigger', color: categoryColor.trigger, items: catalog.filter(i => i.category === 'trigger') },
    { key: 'actions', label: 'Actions', color: categoryColor.action, items: catalog.filter(i => i.category === 'action') },
  ]
  if (!isData.value) {
    sections.push(
      { key: 'filters', label: 'Filters', color: categoryColor.filter, items: catalog.filter(i => i.category === 'filter') },
      { key: 'delay', label: 'Delay', color: categoryColor.delay, items: catalog.filter(i => i.category === 'delay') },
      { key: 'end', label: 'End', color: categoryColor.end, items: catalog.filter(i => i.category === 'end') },
    )
  }
  return sections
})

const openSections = reactive<Record<string, boolean>>({ triggers: true, actions: false, filters: false, delay: false, end: false })
function toggleSection(key: string) { openSections[key] = !openSections[key] }
const showStepMore = ref(false)
const paletteOpen = ref(true)
const isNarrow = ref(false)

function syncNarrow() {
  isNarrow.value = window.matchMedia('(max-width: 1024px)').matches
  if (!isNarrow.value) paletteOpen.value = true
}
if (typeof window !== 'undefined') {
  syncNarrow()
  // Narrow screens start with the canvas visible; the palette is one tap away.
  if (isNarrow.value) paletteOpen.value = false
  window.addEventListener('resize', syncNarrow)
  onBeforeUnmount(() => window.removeEventListener('resize', syncNarrow))
}

// Palette search — filters items across sections; matching sections auto-expand.
/** `null` once the field's clear button is used. */
const paletteQuery = ref<string | null>('')
const visibleSections = computed(() => {
  const q = (paletteQuery.value ?? '').trim().toLowerCase()
  if (!q) return paletteSections.value
  return paletteSections.value
    .map(s => ({ ...s, items: s.items.filter(i => `${i.title} ${i.subtitle}`.toLowerCase().includes(q)) }))
    .filter(s => s.items.length > 0)
})

const selectedNode = computed(() => nodes.value.find(n => n.id === selectedNodeId.value))
const segments = computed(() => buildSegments(nodes.value))
const canvasEmpty = computed(() => nodes.value.length === 0)
/** Nothing on the canvas, or the "Choose a trigger" card a new journey starts with. */
const needsTrigger = computed(() => !nodes.value[0] || (nodes.value[0].category === 'trigger' && !nodes.value[0].configured))
// A journey has one trigger: once it is chosen, what gets added next is a step.
watch(needsTrigger, (needed) => { Object.assign(openSections, { triggers: needed, actions: !needed, filters: !needed, delay: !needed }) }, { immediate: true })

/** What the journey has done so far, for one that people have been through. */
const soFar = computed(() => {
  const j = isData.value ? undefined : store.journeys.find(one => one.id === journeyId.value)
  if (!j?.enrolled) return []
  return [
    { label: 'In it now', value: Math.max(0, j.enrolled - j.completed).toLocaleString('en-US') },
    { label: 'Finished', value: j.completed.toLocaleString('en-US') },
    { label: 'Revenue', value: `$${Math.round(j.revenue).toLocaleString('en-US')}` },
  ]
})

// ── Node interactions ────────────────────────────────────────────────────────
// A step that is opened takes the focus to its panel, and gets it back on the canvas when the panel closes.
const panelEl = ref<HTMLElement | null>(null)
const panelHeading = ref<HTMLElement | null>(null)
async function openPanel(id: string) {
  selectedNodeId.value = id
  // On a tablet the steps panel lies over the canvas: it gives way to the step just added.
  if (isNarrow.value) paletteOpen.value = false
  await nextTick()
  panelHeading.value?.focus({ preventScroll: true })
}
async function closePanel(focusId = selectedNodeId.value) {
  selectedNodeId.value = null
  await nextTick()
  canvasEl.value?.querySelector<HTMLElement>(`[data-node-id="${focusId}"] .flow-node__open`)?.focus({ preventScroll: true })
}
const stepBefore = (id: string) => nodes.value.find(n => n.children.includes(id))?.id

function selectNode(id: string) {
  if (id === selectedNodeId.value) void openPanel(id)
  else leaveStep(() => openPanel(id))
}

function lastMainNodeId(): string {
  let curId = nodes.value[0]?.id
  let guard = 0
  while (curId && guard++ < 200) {
    const n = nodes.value.find(x => x.id === curId)
    if (!n || n.children.length === 0) break
    curId = n.children[0]
  }
  return curId ?? nodes.value[0]?.id ?? ''
}

function addNodeAfter(afterId: string, item: CatalogItem, childIndex = 0) {
  const newNode = insertNodeAfter(nodes.value, afterId, item, childIndex)
  void openPanel(newNode.id)
}

// Palette click = production's double-click-to-add. A trigger becomes (or
// replaces) the root; anything else is inserted after the selected step, or at
// the end of the main path. An emptied canvas needs its trigger first.
function addFromPalette(item: CatalogItem) {
  if (item.category === 'trigger') {
    const root = nodes.value[0]
    if (root) {
      root.kind = item.kind; root.title = item.title; root.subtitle = item.subtitle
      root.icon = item.icon; root.config = {}; root.configured = item.fields.length === 0
      if (selectedNodeId.value === root.id) openStep()
      void openPanel(root.id)
    } else {
      const created = createNodeFromCatalog(item)
      nodes.value.push(created)
      void openPanel(created.id)
    }
    return
  }
  if (canvasEmpty.value) {
    refuse('Add a trigger first — every journey starts with one.')
    return
  }
  addNodeAfter(selectedNodeId.value ?? lastMainNodeId(), item)
}

function duplicateNode(id: string) {
  const src = nodes.value.find(n => n.id === id)
  if (!src || src.category === 'trigger' || src.category === 'filter' || isEnd(src)) return
  const item = catalogByKind[src.kind]
  if (!item) return
  const copy = insertNodeAfter(nodes.value, id, item)
  copy.title = `${src.title} (copy)`
  copy.subtitle = src.subtitle
  copy.config = { ...src.config }
  copy.configured = src.configured
  void openPanel(copy.id)
}

async function moveNode(id: string, dir: -1 | 1) {
  const first = dir === 1 ? id : stepBefore(id)
  if (!first) return
  swapWithNext(nodes.value, first)
  // The step's card moves in the page and drops the focus: it goes back to the menu that moved it.
  await nextTick()
  const step = canvasEl.value?.querySelector<HTMLElement>(`[data-node-id="${id}"]`)
  step?.querySelector<HTMLElement>('.mp-row-actions__trigger')?.focus({ preventScroll: true })
  step?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

// Production's "Flip Yes/No": the two branch targets swap; labels stay put.
function flipYesNo(id: string) {
  const n = nodes.value.find(x => x.id === id)
  if (!n || n.kind !== 'yes-no') return
  const [a = '', b = ''] = n.children
  n.children = [b, a]
  toast.success('Yes and No branches swapped')
}

const deleteDialog = ref(false)
const deleteTargetId = ref<string | null>(null)
const deleteTarget = computed(() => nodes.value.find(n => n.id === deleteTargetId.value))

function deleteNode(id: string) {
  const target = nodes.value.find(n => n.id === id)
  if (!target || target.category === 'trigger') return
  if (target.category === 'filter') {
    // Deleting a split removes its branch subtrees — confirm first.
    deleteTargetId.value = id
    deleteDialog.value = true
    return
  }
  performDelete(id)
}

function confirmDelete() {
  if (deleteTargetId.value) performDelete(deleteTargetId.value)
  deleteDialog.value = false
  deleteTargetId.value = null
}

function performDelete(id: string) {
  const before = stepBefore(id)
  const removed = removeNode(nodes.value, id)
  if (selectedNodeId.value && removed.includes(selectedNodeId.value)) void closePanel(before)
}

// ── Detach ────────────────────────────────────────────────────────────────────
// "Detach" (config panel footer) unlinks a step from the flow but keeps it
// around — parked in a "detached steps" tray — rather than deleting it outright.
const detachedNodes = computed(() => nodes.value.filter(n => n.detached))
const canDetach = computed(() => {
  const c = selectedNode.value?.category
  return c === 'action' || c === 'delay'
})
function detachSelected() {
  if (!selectedNode.value || !canDetach.value) return
  if (stepDirty.value) commitStep()
  const before = stepBefore(selectedNode.value.id)
  detachNode(nodes.value, selectedNode.value.id)
  void closePanel(before)
}
function purgeDetached(id: string) {
  const idx = nodes.value.findIndex(n => n.id === id)
  if (idx !== -1) nodes.value.splice(idx, 1)
}

// ── Config panel draft (name + description + schema-driven fields) ───────────
const draft = reactive({ title: '', subtitle: '' })
const draftConfig = ref<Record<string, string | number | boolean | string[]>>({})
const selectedItem = computed(() => catalogByKind[selectedNode.value?.kind ?? ''])
const selectedFields = computed(() => selectedItem.value?.fields ?? [])
/** Read-only field kinds never write config. */
const isStaticField = (f: ConfigField) => f.type === 'note' || f.type === 'link' || f.type === 'action'

// Apply is blocked while a field of the open step is wrong (a required one is empty, an address isn't
// one), and the wrong ones say so.
const applyAttempted = ref(false)
const errorOf = (f: ConfigField) => (isStaticField(f) ? '' : fieldError(f, draftConfig.value[f.key], draftConfig.value))
const wrongFields = computed(() => selectedFields.value.filter(errorOf))
const fieldInvalid = (f: ConfigField) => applyAttempted.value && !!errorOf(f)
const fieldErrors = (f: ConfigField) => (fieldInvalid(f) ? [errorOf(f)] : [])

// Adjacent fields sharing a `section` render under one sub-heading — this is
// how production's tabbed drawers (Send Email / Send Test Email, Message /
// Compliance, General / Brand DNM, Product / Order status) are flattened.
const selectedFieldGroups = computed(() => {
  const groups: { section: string | null; fields: ConfigField[] }[] = []
  for (const f of selectedFields.value) {
    const section = f.section ?? null
    const last = groups[groups.length - 1]
    if (last && last.section === section) last.fields.push(f)
    else groups.push({ section, fields: [f] })
  }
  return groups
})

/** Fills the panel from the step as the flow has it. */
function openStep() {
  const n = selectedNode.value
  if (!n) return
  draft.title = n.title
  draft.subtitle = n.subtitle
  const config: Record<string, string | number | boolean | string[]> = {}
  for (const f of catalogByKind[n.kind]?.fields ?? []) {
    if (isStaticField(f)) continue
    const existing = n.config[f.key]
    if (existing != null) { config[f.key] = existing; continue }
    if (f.default != null) { config[f.key] = f.default; continue }
    config[f.key] = f.type === 'switch' ? false
      : f.type === 'multi-select' ? []
      : f.type === 'select' || f.type === 'content-picker' || f.type === 'radio' ? optionsOf(f)[0] ?? ''
      : ''
  }
  draftConfig.value = config
  applyAttempted.value = false
  openedStep.value = stepJson.value
}
watch(selectedNodeId, openStep)

// What was typed in the panel stays there until Apply (or a save, which applies it). Anything else that
// would take the step out of the panel asks first.
const openedStep = ref('')
const stepJson = computed(() => JSON.stringify([draft, draftConfig.value], (_, v: unknown) => (typeof v === 'number' ? String(v) : v)))
const stepDirty = computed(() => !!selectedNode.value && stepJson.value !== openedStep.value)
const pendingStepAction = ref<(() => void) | null>(null)
const stepDialog = computed({
  get: () => pendingStepAction.value !== null,
  set: (open: boolean) => { if (!open) pendingStepAction.value = null },
})
function leaveStep(action: () => void) {
  if (stepDirty.value) pendingStepAction.value = action
  else action()
}
function discardStep() {
  const action = pendingStepAction.value
  openStep()
  action?.()
}

// Keep the selected card in view — the config panel narrows the canvas and can
// otherwise hide the very node being edited. Instant (non-smooth) scroll: smooth
// scrolling is rAF-driven and silently stalls in hidden/backgrounded tabs.
watch(selectedNodeId, id => {
  if (!id) return
  void nextTick(() => {
    canvasEl.value?.querySelector('.flow-node--selected')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })
})

// API Event shows its trigger URLs with the real account / journey ids.
function noteLine(line: string): string {
  return line
    .replace('{accountId}', accountId.value)
    .replace('{journeyId}', String(journeyId.value))
    .replace('{triggerId}', String(38479310348576 + journeyId.value))
}

// The drawer's one action button.
function sendTest() {
  const emails = String(draftConfig.value.testEmails ?? '').split(',').map(s => s.trim()).filter(Boolean)
  const lists = (draftConfig.value.testLists as string[] | undefined) ?? []
  if (!emails.length && !lists.length) {
    toast.error('Enter at least one email address or pick a list to send a test.')
    return
  }
  const wrong = addressError(emails.join(','))
  if (wrong) {
    toast.error(wrong, { title: 'Test email not sent' })
    return
  }
  const to = [emails.length ? `${emails.length} address${emails.length === 1 ? '' : 'es'}` : '', lists.length ? `${lists.length} list${lists.length === 1 ? '' : 's'}` : '']
    .filter(Boolean).join(' and ')
  toast.success(`Test email sent to ${to}`)
}

/** Puts what the panel holds in the flow. A step with a wrong field is not configured. */
function commitStep() {
  const n = selectedNode.value
  if (n) {
    n.title = draft.title.trim() || n.title
    n.subtitle = draft.subtitle
    for (const f of selectedFields.value) {
      if (isStaticField(f)) continue
      const v = draftConfig.value[f.key]
      n.config[f.key] = f.type === 'number' ? Number(v) || 0 : (v ?? (f.type === 'multi-select' ? [] : ''))
    }
    // Percent Split: one field drives both branch labels (X% / remainder).
    if (n.kind === 'percent-split') {
      const pct = Math.min(50, Math.max(10, Number(n.config.splitPercentage) || 50))
      n.config.splitPercentage = pct
      n.branchLabels = [`${pct}%`, `${100 - pct}%`]
    }
    n.configured = wrongFields.value.length === 0
    nameTrigger(n)
  }
}

function saveNode() {
  applyAttempted.value = true
  if (wrongFields.value.length) {
    // The first one can be scrolled out of the panel's view.
    void nextTick(() => panelEl.value?.querySelector<HTMLElement>('.v-input--error input, .v-input--error textarea')?.focus())
    return
  }
  commitStep()
  // Apply closes the panel; the toolbar Save persists the whole flow.
  toast.success('Step applied')
  void closePanel()
}
function cancelPanel() { leaveStep(() => { void closePanel(); showStepMore.value = false }) }

watch(selectedNodeId, () => { showStepMore.value = false })

function removeSelected() {
  if (!selectedNode.value) return
  deleteNode(selectedNode.value.id)
}

const copilot = useCopilotStore()
function askDaVinci() {
  copilot.openWithPrompt(`Review my ${entityLabel.value} "${journeyName.value}" and suggest improvements to timing and copy.`)
}

// ── Validation + the two saves ───────────────────────────────────────────────
// Production: SAVE validates (invalid steps outlined, snackbar "Cannot save
// journey") and persists live; SAVE AS DRAFT skips validation and stores the
// draft status. The issues pill surfaces the same list before anyone clicks.
const issues = computed(() => flowValidation(nodes.value))
const issueErrors = computed(() => issues.value.filter(i => i.level === 'error'))
const issuesOpen = ref(false)

const isLive = computed(() => journeyStatus.value === (isData.value ? 'Enabled' : 'Active'))

// An error stays until it is closed: this one also goes once what stopped it is put right, or the journey is left.
let refusal: { toast: string; issue: string | undefined } | null = null
function refuse(message: string, title?: string) {
  dropRefusal()
  refusal = { toast: toast.error(message, { title }), issue: issueErrors.value[0]?.message }
}
function dropRefusal() {
  if (refusal) toast.dismiss(refusal.toast)
  refusal = null
}
watch(issueErrors, errors => { if (!errors.some(i => i.message === refusal?.issue)) dropRefusal() })
onBeforeUnmount(dropRefusal)

/** A save takes the open step with it. */
function applyOpenStep() {
  if (!stepDirty.value) return
  commitStep()
  openStep()
  // A wrong field says so.
  applyAttempted.value = true
}

/** Says what is missing and points at it; true when the journey can't be live as it is. */
function refuseIncomplete(): boolean {
  if (issueErrors.value.length === 0) return false
  issuesOpen.value = true
  const first = issueErrors.value.find(i => i.nodeId)
  if (first?.nodeId) flashNode(first.nodeId)
  refuse(issueErrors.value[0]?.message ?? 'Journey is incomplete.', 'Cannot save journey')
  return true
}

// Saving a live journey as a draft takes it offline, as in production; ask first.
const offlineDialog = ref(false)
const offlineMessage = computed(() => {
  const inside = journey.value && 'enrolled' in journey.value ? journey.value.enrolled - journey.value.completed : 0
  return `“${journey.value?.name ?? ''}” is live. As a draft it stops running: nobody new enters${inside > 0 ? `, and the ${inside.toLocaleString()} contacts in it get no further steps` : ''} until you save it again.`
})
function requestDraft() {
  if (!isData.value && isLive.value) offlineDialog.value = true
  else saveDraftJourney()
}

function saveDraftJourney() {
  applyOpenStep()
  // An enabled data journey stays enabled, so what is saved must still be complete.
  if (isData.value && isLive.value && refuseIncomplete()) return
  persistFlow()
  if (!isData.value) setStatus('Draft')
  toast.success(isData.value ? 'Data journey saved' : 'Draft saved')
}

function saveJourney() {
  applyOpenStep()
  if (refuseIncomplete()) return
  persistFlow()
  if (!isData.value && journeyStatus.value === 'Draft') {
    setStatus('Active')
    toast.success('Contacts can enter it now.', { title: 'Journey saved and live' })
  } else toast.success('Journey saved')
  void nextTick(() => { issuesOpen.value = false })
}

// Data journeys keep the legacy Enable / Disable toggle.
function tryActivate() {
  if (isLive.value) {
    setStatus('Paused')
    toast.success('Data journey disabled')
    void nextTick(() => { issuesOpen.value = false })
    return
  }
  applyOpenStep()
  if (issueErrors.value.length > 0) {
    issuesOpen.value = true
    return
  }
  persistFlow()
  setStatus('Active')
  toast.success('Data journey enabled')
  void nextTick(() => { issuesOpen.value = false })
}

// ── Clear canvas (production's DELETE ALL) ───────────────────────────────────
// Marketing journeys empty the canvas completely (the palette re-seeds it with a
// trigger); data journeys keep the legacy behaviour of a blank trigger.
const clearDialog = ref(false)
function clearCanvas() {
  if (isData.value) {
    nodes.value = [makeNode({
      id: `d${journeyId.value}-t1`,
      kind: 'dj-api-event',
      title: 'Choose a trigger',
      subtitle: 'Click to configure when this journey runs',
      configured: false,
    })]
  } else {
    nodes.value.splice(0, nodes.value.length)
  }
  selectedNodeId.value = null
  toast.success('Canvas cleared')
}

// Jump-to-issue: select, scroll to, and pulse the offending node once.
const flashNodeId = ref<string | null>(null)
let flashTimer: ReturnType<typeof setTimeout> | undefined
function flashNode(nodeId: string) {
  selectedNodeId.value = nodeId
  flashNodeId.value = null
  void nextTick(() => { flashNodeId.value = nodeId })
  clearTimeout(flashTimer)
  flashTimer = setTimeout(() => { flashNodeId.value = null }, 1400)
}
function jumpToIssue(nodeId?: string) {
  issuesOpen.value = false
  if (nodeId) leaveStep(() => flashNode(nodeId))
}

// ── Contact search (production's canvas magnifier) ───────────────────────────
// Looks a contact up by email / phone / id and highlights the step they are in.
// Mock: a deterministic pick over the journey's steps; the toast names the step.
const searchOpen = ref(false)
const searchQuery = ref('')
function toggleSearch() {
  searchOpen.value = !searchOpen.value
  if (!searchOpen.value) searchQuery.value = ''
}
function runContactSearch() {
  const q = searchQuery.value.trim()
  if (!q) return
  const candidates = hasRun.value ? nodes.value.filter(n => n.category !== 'end' && !n.detached) : []
  if (!candidates.length) {
    toast.info(`No step is holding "${q}" right now.`)
    return
  }
  const pick = candidates[hashSeed(q) % candidates.length]!
  leaveStep(() => {
    flashNode(pick.id)
    toast.info(`"${q}" is currently at "${pick.title}".`)
  })
}

// ── Node config panel: live-stats strip ──────────────────────────────────────
// Production shows "N contact(s) entered through this trigger" / "N contact(s)
// are waiting in this delay" on trigger and delay steps only. Mock, deterministic
// counts: the store's own contact count where it has one, otherwise a hash of
// the node id; the refresh icon bumps a per-node counter to vary the number.
// A journey nobody has entered yet has none.
const hasRun = computed(() => (isData.value
  ? dataStore.instanceCount(journeyId.value) > 0
  : store.journeys.some(j => j.id === journeyId.value && j.enrolled > 0)))
const statsRefreshSeed = reactive<Record<string, number>>({})
function hashSeed(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}
function refreshStats(nodeId: string) {
  statsRefreshSeed[nodeId] = (statsRefreshSeed[nodeId] ?? 0) + 1
}
const nodeStatValue = computed(() => {
  const n = selectedNode.value
  if (!n || !hasRun.value) return 0
  const seed = statsRefreshSeed[n.id] ?? 0
  if (n.contacts != null) {
    if (seed === 0) return n.contacts
    const delta = (hashSeed(`${n.id}:${seed}`) % 41) - 20
    return Math.max(0, n.contacts + delta)
  }
  return 50 + (hashSeed(`${n.id}:${seed}`) % 950)
})
const statsLine = computed(() => {
  const n = nodeStatValue.value
  const count = `${n.toLocaleString()} contact${n === 1 ? '' : 's'}`
  switch (selectedNode.value?.category) {
    case 'trigger': return `${count} entered through this trigger`
    case 'delay': return `${count} ${n === 1 ? 'is' : 'are'} waiting in this delay`
    default: return ''
  }
})

// ── Canvas zoom + pan ─────────────────────────────────────────────────────────
// Zoom uses the CSS `zoom` property (not transform:scale) so the scrollable
// area grows/shrinks with the content and nothing clips off-screen; focal-point
// compensation then works in plain layout coordinates. Range and step match
// production (20–400%, ±10%); below 75% the cards switch to the compact face
// exactly as production does — but positions stay put (see IMPROVEMENTS).
const ZOOM_MIN = 0.2
const ZOOM_MAX = 4
const ZOOM_STEP = 0.1
const COMPACT_BELOW = 0.75
const canvasEl = ref<HTMLElement | null>(null)
const zoom = ref(1)
const zoomPct = computed(() => Math.round(zoom.value * 100))
const zoomStyle = computed(() => ({ zoom: String(zoom.value) }))
const nodeFace = computed<'card' | 'compact'>(() => (zoom.value < COMPACT_BELOW ? 'compact' : 'card'))

function setZoomAround(next: number, focalX?: number, focalY?: number) {
  const el = canvasEl.value
  const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, +next.toFixed(2)))
  if (clamped === zoom.value) return
  if (!el) { zoom.value = clamped; return }
  const fx = focalX ?? el.clientWidth / 2
  const fy = focalY ?? el.clientHeight / 2
  const ratio = clamped / zoom.value
  const sl = el.scrollLeft
  const st = el.scrollTop
  zoom.value = clamped
  void nextTick(() => {
    el.scrollLeft = (sl + fx) * ratio - fx
    el.scrollTop = (st + fy) * ratio - fy
  })
}
function zoomIn() { setZoomAround(zoom.value + ZOOM_STEP) }
function zoomOut() { setZoomAround(zoom.value - ZOOM_STEP) }

// Editable percentage (production: digits/% only, Enter applies).
const zoomInput = ref(`${zoomPct.value}%`)
const editingZoom = ref(false)
watch(zoomPct, v => { if (!editingZoom.value) zoomInput.value = `${v}%` })
function onZoomInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  zoomInput.value = raw.replace(/[^\d%]/g, '')
}
function applyZoomInput() {
  editingZoom.value = false
  const parsed = parseInt(zoomInput.value.replace('%', ''), 10)
  if (!Number.isNaN(parsed)) setZoomAround(parsed / 100)
  zoomInput.value = `${zoomPct.value}%`
}

function fitToView() {
  const el = canvasEl.value
  if (!el) return
  const contentW = el.scrollWidth / zoom.value
  const contentH = el.scrollHeight / zoom.value
  const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.min(el.clientWidth / contentW, el.clientHeight / contentH) * 0.97))
  zoom.value = +next.toFixed(2)
  void nextTick(() => {
    el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2)
    el.scrollTop = 0
  })
}

// Ctrl/Cmd + wheel zooms around the cursor; plain wheel keeps scrolling.
// Needs a non-passive listener to preventDefault the browser page-zoom.
function onCanvasWheel(e: WheelEvent) {
  if (!(e.ctrlKey || e.metaKey) || !canvasEl.value) return
  e.preventDefault()
  const rect = canvasEl.value.getBoundingClientRect()
  setZoomAround(zoom.value + (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP), e.clientX - rect.left, e.clientY - rect.top)
}
watch(canvasEl, (el, old) => {
  old?.removeEventListener('wheel', onCanvasWheel)
  el?.addEventListener('wheel', onCanvasWheel, { passive: false })
})

// Drag-to-pan on empty canvas: 3px threshold so node clicks stay clicks.
// For a mouse: a finger scrolls the canvas itself, from a step as well as from between them.
const isPanning = ref(false)
let panPointer: number | null = null
let panStart = { x: 0, y: 0, left: 0, top: 0 }

function onCanvasPointerDown(e: PointerEvent) {
  const el = canvasEl.value
  if (e.button !== 0 || e.pointerType === 'touch' || !el) return
  if ((e.target as HTMLElement).closest('.flow-node, button, a, input, .v-chip')) return
  panPointer = e.pointerId
  panStart = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop }
}
function onCanvasPointerMove(e: PointerEvent) {
  const el = canvasEl.value
  if (panPointer !== e.pointerId || !el) return
  const dx = e.clientX - panStart.x
  const dy = e.clientY - panStart.y
  if (!isPanning.value && Math.hypot(dx, dy) < 3) return
  if (!isPanning.value) {
    isPanning.value = true
    // Pointer may already be gone (released off-window / synthetic events).
    try { el.setPointerCapture(e.pointerId) } catch { /* pan still works, uncaptured */ }
  }
  el.scrollLeft = panStart.left - dx
  el.scrollTop = panStart.top - dy
}
function onCanvasPointerUp(e: PointerEvent) {
  if (panPointer !== e.pointerId) return
  panPointer = null
  isPanning.value = false
}

// ── Keyboard: arrows walk the flow, Delete removes, Escape closes ────────────
function flattenSegs(segs: FlowSegment[], out: string[] = []): string[] {
  for (const s of segs) {
    out.push(s.node.id)
    if (s.branches) for (const b of s.branches) { if (!b.empty) flattenSegs(b.segments, out) }
  }
  return out
}
const flatIds = computed(() => flattenSegs(segments.value))

function onKeydown(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null
  if (t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable)) return
  // A dialog or menu is in front: its keys are its own.
  if (t?.closest('.v-overlay')) return
  if (e.key === 'Escape') {
    if (selectedNodeId.value) cancelPanel()
    return
  }
  const down = e.key === 'ArrowDown' || e.key === 'Down'
  const up = e.key === 'ArrowUp' || e.key === 'Up'
  if (down || up) {
    const ids = flatIds.value
    if (!ids.length) return
    e.preventDefault()
    const idx = selectedNodeId.value ? ids.indexOf(selectedNodeId.value) : -1
    const next = down
      ? ids[Math.min(ids.length - 1, idx + 1)] ?? null
      : ids[Math.max(0, idx <= 0 ? 0 : idx - 1)] ?? null
    if (next !== selectedNodeId.value) leaveStep(() => { selectedNodeId.value = next })
    return
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && selectedNode.value && selectedNode.value.category !== 'trigger') {
    e.preventDefault()
    deleteNode(selectedNode.value.id)
  }
}
window.addEventListener('keydown', onKeydown)
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  canvasEl.value?.removeEventListener('wheel', onCanvasWheel)
  clearTimeout(flashTimer)
})
</script>

<template>
  <div v-if="!journey" class="jb-missing d-flex align-center justify-center">
    <MpEmptyState
      emphasis="prominent"
      illustration="not-found" :title="`${isData ? 'Data journey' : 'Journey'} not found`"
      :description="`This ${entityLabel} doesn't exist or was deleted.`" actionLabel="Back to the list" actionIcon="arrow-left"
      @action="router.push(listRoute)" />
  </div>

  <MpBuilderShell
    v-else
    class="jb-shell"
    :back-label="isData ? 'Back to Data Journeys' : 'Exit to Journeys'"
    :title="journeyName"
    :dirty="isDirty"
    persistence-mode="explicit"
    @back="router.push(listRoute)"
  >
    <template #title>
      <!-- The name is a rename button, so the page heading is screen-reader only (W-18). -->
      <h1 class="d-sr-only">{{ journeyName }}</h1>
      <v-btn
        class="jb-palette-toggle"
        variant="text"
        icon="panel-left"
        size="small"
        :aria-label="paletteOpen ? 'Hide steps panel' : 'Show steps panel'"
        @click="paletteOpen = !paletteOpen"
      />
      <button v-if="!editingName" type="button" class="text-truncate jb-name"
        aria-label="Rename journey" @click="editingName = true; nameInput = journeyName">
        {{ journeyName }}
        <v-icon size="16" class="jb-name__pencil ml-1">pencil</v-icon>
      </button>
      <!-- Toolbar chrome, not a form: the inline rename field, the contact search and
           the palette search below keep compact + hide-details deliberately. -->
      <v-text-field v-else v-model="nameInput" hide-details autofocus
        class="jb-name-field" aria-label="Journey name"
        @blur="rename" @keyup.enter="rename"></v-text-field>
      <MpStatusChip :status="journeyStatus" type="general" size="sm" class="flex-shrink-0" />
    </template>

    <template #actions>
      <!-- Contact search (marketing journeys) — production's canvas magnifier -->
      <template v-if="!isData">
        <v-text-field v-if="searchOpen" v-model="searchQuery" hide-details autofocus
          class="jb-contact-search" placeholder="Email, Phone No. or Contact ID"
          aria-label="Find a contact in this journey" prepend-inner-icon="search"
          @keyup.enter="runContactSearch" @keyup.esc="toggleSearch"></v-text-field>
        <v-tooltip :text="searchOpen ? 'Close contact search' : 'Find a contact in this journey'" location="bottom">
          <template #activator="{ props }">
            <v-btn v-bind="props" :icon="searchOpen ? 'x' : 'search'" variant="text" size="small"
              :aria-label="searchOpen ? 'Close contact search' : 'Find a contact in this journey'"
              :aria-pressed="searchOpen" @click="toggleSearch"></v-btn>
          </template>
        </v-tooltip>
      </template>
      <v-tooltip text="Ask Da Vinci to review this journey" location="bottom">
        <template #activator="{ props }">
          <v-btn v-bind="props" icon="sparkles" variant="text" size="small" class="jb-davinci"
            aria-label="Ask Da Vinci to review this journey" @click="askDaVinci"></v-btn>
        </template>
      </v-tooltip>
      <v-btn v-if="issues.length" variant="tonal" size="small" rounded="pill" class="text-none" prepend-icon="triangle-alert"
        :color="issueErrors.length ? 'error' : 'warning'" :aria-label="`${issues.length} ${issues.length === 1 ? 'issue' : 'issues'}`" @click="issuesOpen = true">
        {{ issues.length }}<span class="jb-action__label ml-1">{{ issues.length === 1 ? 'issue' : 'issues' }}</span>
      </v-btn>
      <!-- Emptying the canvas is rare and can't be taken back, so it is not a button beside Save. -->
      <MpRowActionsMenu ariaLabel="More journey actions">
        <MpMenuItem icon="eraser" title="Clear canvas" danger :disabled="canvasEmpty" @click="clearDialog = true" />
      </MpRowActionsMenu>
      <v-divider vertical class="mx-1 jb-actions__divider"></v-divider>
      <!-- Below 1024px the labels hide and the icons carry the buttons, so the toolbar keeps to one row
           whatever the status and the issues say; aria-label keeps the name. -->
      <v-btn variant="outlined" size="small" class="text-none jb-action" prepend-icon="save"
        :aria-label="isData ? 'Save' : 'Save as draft'" @click="requestDraft">
        <span class="jb-action__label">{{ isData ? 'Save' : 'Save as draft' }}</span>
      </v-btn>
      <v-menu v-model="issuesOpen" :close-on-content-click="false" :open-on-click="false" location="bottom end">
        <template #activator="{ props: menu }">
          <v-btn v-if="isData" v-bind="menu" color="primary" variant="flat" size="small" class="text-none"
            :prepend-icon="isLive ? 'pause' : 'play'" @click.stop="tryActivate">
            {{ isLive ? 'Disable' : 'Enable' }}
          </v-btn>
          <v-btn v-else v-bind="menu" color="primary" variant="flat" size="small" class="text-none jb-action"
            prepend-icon="check" aria-label="Save" @click.stop="saveJourney"><span class="jb-action__label">Save</span></v-btn>
        </template>
        <v-card rounded="lg" border flat width="360" class="py-1">
          <div class="px-4 py-2 border-b d-flex align-center gap-2">
            <v-icon size="16" :color="issueErrors.length ? 'error' : 'warning'">triangle-alert</v-icon>
            <span class="text-body-2 font-weight-bold">
              {{ issueErrors.length ? (isData ? 'Fix these before enabling' : 'Fix these before saving') : 'Heads up' }}
            </span>
            <v-btn icon="x" variant="text" size="x-small" class="ml-auto" aria-label="Close issues" @click="issuesOpen = false"></v-btn>
          </div>
          <v-list density="compact" nav max-height="300" class="overflow-y-auto">
            <v-list-item v-for="(issue, i) in issues" :key="i" rounded="lg"
              :disabled="!issue.nodeId" @click="jumpToIssue(issue.nodeId)">
              <template #prepend>
                <v-icon size="16" :color="issue.level === 'error' ? 'error' : 'warning'">
                  {{ issue.level === 'error' ? 'circle-alert' : 'triangle-alert' }}
                </v-icon>
              </template>
              <v-list-item-title class="text-caption ml-2 jb-issue__text">{{ issue.message }}</v-list-item-title>
              <template v-if="issue.nodeId" #append>
                <v-icon size="16" class="text-disabled">locate</v-icon>
              </template>
            </v-list-item>
          </v-list>
        </v-card>
      </v-menu>
    </template>

    <div class="d-flex flex-column h-100">
    <!-- Detached steps tray -->
    <div v-if="detachedNodes.length" class="jb-detached d-flex align-center flex-wrap gap-2 px-5 py-2 border-b bg-surface flex-shrink-0">
      <v-icon size="16" class="text-medium-emphasis">unlink</v-icon>
      <span class="text-caption font-weight-bold text-medium-emphasis">
        {{ detachedNodes.length }} detached step{{ detachedNodes.length === 1 ? '' : 's' }}
      </span>
      <v-chip v-for="n in detachedNodes" :key="n.id" size="small" variant="tonal" closable
        :aria-label="`Permanently remove detached step: ${n.title}`" @click:close="purgeDetached(n.id)">
        {{ n.title }}
      </v-chip>
    </div>

    <dl v-if="soFar.length" class="jb-sofar border-b bg-surface" aria-label="This journey so far">
      <div v-for="figure in soFar" :key="figure.label"><dt>{{ figure.label }}</dt><dd>{{ figure.value }}</dd></div>
    </dl>

    <!-- Body -->
    <div class="jb-body d-flex flex-grow-1">
      <!-- Palette -->
      <div
        v-if="paletteOpen && isNarrow"
        class="jb-scrim"
        aria-hidden="true"
        @click="paletteOpen = false"
      />
      <aside class="jb-palette border-r bg-surface d-flex flex-column" :class="{ 'jb-palette--open': paletteOpen, 'jb-palette--hidden': !paletteOpen && isNarrow }"
        aria-label="Build your journey">
        <div class="pa-3 border-b">
          <h2 class="jb-palette__title">Build your journey</h2>
          <div class="text-caption text-medium-emphasis mb-2">Click a step to add it to your flow</div>
          <v-text-field v-model="paletteQuery" placeholder="Search steps..."
            hide-details clearable prepend-inner-icon="search" aria-label="Search steps" class="jb-search" />
        </div>
        <div class="flex-grow-1 overflow-y-auto pa-2 jb-palette__scroll">
          <div v-if="visibleSections.length === 0" class="text-caption text-medium-emphasis text-center pa-4">
            No steps match "{{ paletteQuery }}"
          </div>
          <div v-for="s in visibleSections" :key="s.key" class="palette-section">
            <button class="palette-section__header" :aria-expanded="openSections[s.key] || !!paletteQuery" :aria-controls="`palette-${s.key}`"
              @click="toggleSection(s.key)">
              <span class="palette-dot" :style="{ backgroundColor: `rgb(var(--v-theme-${s.color}))` }"></span>
              <span class="palette-section__label mp-meta-label">{{ s.label }}</span>
              <span class="palette-count">{{ s.items.length }}</span>
              <v-icon size="18" class="palette-chevron" :class="{ 'palette-chevron--open': openSections[s.key] }">chevron-down</v-icon>
            </button>
            <div v-show="openSections[s.key] || paletteQuery" :id="`palette-${s.key}`" class="palette-section__items">
              <button v-for="item in s.items" :key="item.kind" class="palette-item" :title="item.subtitle"
                @click="leaveStep(() => addFromPalette(item))">
                <span class="palette-tile" :style="tileStyle(item.category)">
                  <v-icon size="16">{{ item.icon }}</v-icon>
                </span>
                <span class="palette-item__text">
                  <span class="palette-item__title">{{ item.title }}</span>
                  <span class="palette-item__sub">{{ item.subtitle }}</span>
                </span>
                <v-icon size="16" class="palette-item__add">plus</v-icon>
              </button>
            </div>
          </div>
        </div>
      </aside>

      <!-- Canvas -->
      <div class="jb-canvas">
        <div ref="canvasEl" class="jb-canvas__scroll" :class="{ 'jb-canvas__scroll--panning': isPanning }"
          @pointerdown="onCanvasPointerDown" @pointermove="onCanvasPointerMove"
          @pointerup="onCanvasPointerUp" @pointercancel="onCanvasPointerUp">
          <div v-if="canvasEmpty" class="jb-canvas__empty d-flex align-center justify-center">
            <MpEmptyState icon="workflow" title="Start with a trigger"
              description="The canvas is empty. Pick a trigger from the Triggers panel to begin this journey, then add the steps that follow it." />
          </div>
          <div v-else class="d-flex flex-column align-center pa-8" :style="zoomStyle">
            <div class="d-flex flex-column align-center jb-flow">
              <JourneyFlowColumn :segments="segments" :selected-id="selectedNodeId" :catalog="domainCatalog" :flash-id="flashNodeId"
                :face="nodeFace"
                :entered="nodes[0]?.contacts"
                :email-for="emailFor"
                @select="selectNode"
                @add="(afterId, item, childIndex) => leaveStep(() => addNodeAfter(afterId, item, childIndex))"
                @duplicate="(id: string) => leaveStep(() => duplicateNode(id))"
                @remove="deleteNode"
                @move="moveNode"
                @flip="flipYesNo" />
            </div>
          </div>
        </div>

        <!-- Zoom controls: fit · − · editable % · + (production: −/%/+, 20–400%) -->
        <div class="jb-zoom d-flex align-center bg-surface border rounded-lg" role="group" aria-label="Canvas zoom">
          <v-tooltip text="Fit to view" location="top">
            <template #activator="{ props }">
              <v-btn v-bind="props" icon="maximize" variant="text" size="small" aria-label="Fit to view" @click="fitToView"></v-btn>
            </template>
          </v-tooltip>
          <v-divider vertical class="jb-zoom__divider"></v-divider>
          <v-tooltip text="Zoom out" location="top">
            <template #activator="{ props }">
              <v-btn v-bind="props" icon="zoom-out" variant="text" size="small" aria-label="Zoom out" :disabled="zoom <= ZOOM_MIN" @click="zoomOut"></v-btn>
            </template>
          </v-tooltip>
          <input class="jb-zoom__pct text-caption font-weight-medium" :value="zoomInput" aria-label="Zoom percentage"
            inputmode="numeric" spellcheck="false"
            @focus="editingZoom = true" @input="onZoomInput" @keydown.enter="applyZoomInput" @blur="applyZoomInput" />
          <v-tooltip text="Zoom in" location="top">
            <template #activator="{ props }">
              <v-btn v-bind="props" icon="zoom-in" variant="text" size="small" aria-label="Zoom in" :disabled="zoom >= ZOOM_MAX" @click="zoomIn"></v-btn>
            </template>
          </v-tooltip>
        </div>
      </div>

      <!-- Node details panel (production: 800px right drawer "Node details") -->
      <aside v-if="selectedNode" ref="panelEl" class="jb-panel border-l bg-surface d-flex flex-column" aria-label="Node details">
          <div class="pa-4 border-b d-flex align-center justify-space-between flex-shrink-0">
            <div class="d-flex align-center gap-3 jb-panel__head">
              <span class="jb-panel__tile flex-shrink-0" :style="tileStyle(selectedNode.category)">
                <v-icon size="18">{{ selectedNode.icon }}</v-icon>
              </span>
              <div class="jb-panel__head">
                <div class="jb-panel__eyebrow" :style="{ color: tileStyle(selectedNode.category).color }">
                  {{ categoryLabel[selectedNode.category] }}
                </div>
                <h2 ref="panelHeading" tabindex="-1" class="mp-section-title jb-panel__title text-truncate">{{ selectedNode.title }}</h2>
              </div>
            </div>
            <v-btn icon="x" variant="text" size="small" aria-label="Close node details" @click="cancelPanel"></v-btn>
          </div>

          <div class="pa-4 flex-grow-1 overflow-y-auto">
            <MpFormGrid>
              <p v-if="selectedItem?.description" class="text-body-2 text-medium-emphasis jb-panel__intro">
                {{ selectedItem.description }}
              </p>

              <MpAlert v-if="!selectedNode.configured" tone="warning">
                This step isn't configured yet — review the settings below and apply.
              </MpAlert>

              <!-- Live stats (triggers and delays, as in production) -->
              <div v-if="statsLine" class="jb-stats d-flex align-center gap-3 pa-3 border rounded-lg">
                <v-icon size="16" class="text-medium-emphasis flex-shrink-0">users</v-icon>
                <div class="flex-grow-1 text-body-2 jb-stats__text">{{ statsLine }}</div>
                <router-link :to="{ name: 'AllContacts', params: { accountId } }" class="text-caption font-weight-bold text-primary jb-stats__link">
                  View contacts
                </router-link>
                <v-btn icon="refresh-cw" variant="text" size="x-small" aria-label="Refresh contacts count"
                  @click="refreshStats(selectedNode.id)"></v-btn>
              </div>

              <MpFormSection title="Step details" />
              <v-text-field v-model="draft.title" label="Step name"></v-text-field>

              <template v-if="selectedFields.length">
                <MpFormSection v-if="!selectedFieldGroups[0]?.section" title="Configuration" />
                <!-- Schema-driven fields from the node catalog, grouped by section -->
                <template v-for="(g, gi) in selectedFieldGroups" :key="g.section ?? gi">
                <MpFormSection v-if="g.section" :title="g.section" />
                <template v-for="f in g.fields" :key="f.key">
                  <v-select v-if="f.type === 'select'" :model-value="String(draftConfig[f.key] ?? '')" :label="f.label" :items="optionsOf(f)"
                    :hint="f.hint" :persistent-hint="!!f.hint" :error="fieldInvalid(f)" :error-messages="fieldErrors(f)"
                    @update:model-value="(v: string) => draftConfig[f.key] = v"></v-select>
                  <v-select v-else-if="f.type === 'content-picker'" :model-value="String(draftConfig[f.key] ?? '')" :label="f.label" :items="contentNames"
                    prepend-inner-icon="file-text" :error="fieldInvalid(f)" :error-messages="fieldErrors(f)"
                    @update:model-value="(v: string) => draftConfig[f.key] = v"></v-select>
                  <v-autocomplete v-else-if="f.type === 'multi-select'" :model-value="(draftConfig[f.key] as string[] ?? [])" :label="f.label" :items="optionsOf(f)"
                    multiple chips closable-chips :disabled="isOff(f, draftConfig)" :error="fieldInvalid(f)" :error-messages="fieldErrors(f)"
                    @update:model-value="(v: string[]) => draftConfig[f.key] = v"></v-autocomplete>
                  <v-text-field v-else-if="f.type === 'number'" :model-value="String(draftConfig[f.key] ?? '')" :label="f.label" type="number" :min="f.min"
                    :hint="f.hint" :persistent-hint="!!f.hint" :error="fieldInvalid(f)" :error-messages="fieldErrors(f)"
                    @update:model-value="(v: string) => draftConfig[f.key] = v"></v-text-field>
                  <v-switch v-else-if="f.type === 'switch'" v-model="draftConfig[f.key]" :label="f.label"
                    :hint="f.hint" :persistent-hint="!!f.hint"></v-switch>
                  <v-textarea v-else-if="f.type === 'textarea'" :model-value="String(draftConfig[f.key] ?? '')" :label="f.label" rows="3"
                    :hint="f.hint" :persistent-hint="!!f.hint" :error="fieldInvalid(f)" :error-messages="fieldErrors(f)"
                    @update:model-value="(v: string) => draftConfig[f.key] = v"></v-textarea>
                  <MpFormField v-else-if="f.type === 'radio'" :label="f.label" :hint="f.hint">
                    <template #default="{ labelId }">
                      <v-radio-group :model-value="String(draftConfig[f.key] ?? '')" inline hide-details :aria-labelledby="labelId"
                        @update:model-value="(v: string | null) => draftConfig[f.key] = v ?? ''">
                        <v-radio v-for="opt in f.options" :key="opt" :label="opt" :value="opt"></v-radio>
                      </v-radio-group>
                    </template>
                  </MpFormField>
                  <div v-else-if="f.type === 'note'" class="jb-note">
                    <div class="text-body-2">{{ f.label }}</div>
                    <ul v-if="f.options?.length" class="jb-note__lines">
                      <li v-for="line in f.options" :key="line"><code>{{ noteLine(line) }}</code></li>
                    </ul>
                  </div>
                  <div v-else-if="f.type === 'action'">
                    <v-btn variant="tonal" class="text-none" prepend-icon="send" @click="sendTest">{{ f.label }}</v-btn>
                  </div>
                  <router-link v-else-if="f.type === 'link'" :to="{ name: f.to ?? 'Journeys', params: { accountId } }"
                    class="text-body-2 font-weight-medium text-primary jb-panel__link">
                    {{ f.label }}
                    <v-icon size="16" class="ml-1">arrow-up-right</v-icon>
                  </router-link>
                  <v-text-field v-else :model-value="String(draftConfig[f.key] ?? '')" :label="f.label" :placeholder="f.placeholder"
                    :hint="f.hint" :persistent-hint="!!f.hint" :error="fieldInvalid(f)" :error-messages="fieldErrors(f)"
                    @update:model-value="(v: string) => draftConfig[f.key] = v"></v-text-field>
                  <p v-if="missingFor(f)" class="text-body-2 text-medium-emphasis mb-0">
                    {{ missingFor(f)!.none }} <RouterLink :to="{ name: missingFor(f)!.to, params: { accountId } }" class="mp-link">{{ missingFor(f)!.label }}</RouterLink>
                  </p>
                </template>
                </template>
              </template>

              <MpAlert v-if="selectedNode.category === 'filter'" tone="info">
                Contacts are routed into one of the branches: {{ (selectedNode.branchLabels ?? []).join(' · ') }}.
              </MpAlert>

              <div>
                <v-btn
                  variant="text"
                  size="small"
                  class="text-none px-0"
                  :append-icon="showStepMore ? 'chevron-up' : 'chevron-down'"
                  @click="showStepMore = !showStepMore"
                >{{ showStepMore ? 'Less' : 'More' }}</v-btn>
              </div>

              <template v-if="showStepMore">
                <v-text-field v-model="draft.subtitle" label="Description"></v-text-field>
              </template>
            </MpFormGrid>
          </div>

          <div class="pa-4 border-t d-flex align-center gap-2 flex-shrink-0">
            <v-btn color="primary" variant="flat" class="text-none flex-grow-1" @click="saveNode">Apply</v-btn>
            <v-btn variant="tonal" class="text-none" :disabled="!canDetach" @click="detachSelected">Detach</v-btn>
            <v-btn variant="text" color="error" class="text-none px-2" :disabled="selectedNode.category === 'trigger'"
              @click="removeSelected">Remove</v-btn>
          </div>
      </aside>
    </div>
    </div>

    <MpConfirmDialog
      v-model="deleteDialog"
      danger
      title="Delete this split?"
      :message="`Deleting &quot;${deleteTarget?.title}&quot; also removes every step inside its branches. Steps after the point where the branches rejoin are kept.`"
      confirm-label="Delete split"
      @confirm="confirmDelete"
    />
    <MpConfirmDialog
      v-model="stepDialog"
      danger
      title="Discard changes to this step?"
      :message="`What you changed in “${selectedNode?.title ?? ''}” hasn’t been applied.`"
      confirm-label="Discard changes"
      cancel-label="Keep editing"
      @confirm="discardStep"
    />
    <MpConfirmDialog
      v-model="offlineDialog"
      title="Take this journey offline?"
      :message="offlineMessage"
      confirm-label="Save as draft"
      cancel-label="Keep it live"
      @confirm="saveDraftJourney"
    />
    <MpConfirmDialog
      v-model="confirmLeave"
      danger
      :title="leaveTitle"
      :message="leaveMessage"
      :confirm-label="leaveConfirmLabel"
      @confirm="discardAndLeave"
    />
    <MpConfirmDialog
      v-model="clearDialog"
      danger
      title="Clear the canvas?"
      :message="isData
        ? 'Every step on this canvas will be removed and replaced with an empty trigger. This can\'t be undone.'
        : 'All steps will be removed immediately. Do you wish to continue?'"
      confirm-label="Clear canvas"
      @confirm="clearCanvas"
    />
  </MpBuilderShell>
</template>

<style scoped>
.jb-missing { min-height: 60vh; }
.jb-body { position: relative; overflow: hidden; min-height: 0; }
.jb-name {
  cursor: pointer; border-radius: var(--mp-radius-4); padding: var(--mp-space-2) var(--mp-space-6); margin: calc(-1 * var(--mp-space-2)) calc(-1 * var(--mp-space-6));
  font-size: var(--mp-fontSize-15); font-weight: var(--mp-text-sectionTitle-fontWeight); color: rgb(var(--v-theme-on-surface));
  transition: background var(--dur-fast) var(--ease);
  /* Native <button> resets so the rename control keeps its text styling. */
  border: 0; background: transparent; font-family: inherit; text-align: left;
  display: block; max-width: 100%;
}
.jb-name:hover { background: var(--surface-secondary); }
.jb-name:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
.jb-name__pencil { opacity: 0; color: var(--on-surface-muted); transition: opacity var(--dur-fast) var(--ease); }
.jb-name:hover .jb-name__pencil, .jb-name:focus-visible .jb-name__pencil { opacity: 1; }
@media (hover: none) { .jb-name__pencil { opacity: 1; } }
.jb-name-field { width: 320px; }
.jb-contact-search { width: 260px; }
.jb-actions__divider { height: var(--mp-space-24); }
.jb-issue__text { white-space: normal; }

/* Ask Da Vinci — AI as a quiet utility: muted neutral sparkle, no fill/accent. */
.jb-davinci :deep(.v-icon) { opacity: 0.55; }
.jb-davinci:hover :deep(.v-icon) { opacity: 0.9; }

.border-b { border-bottom: 1px solid var(--border-subtle); }
.border-t { border-top: 1px solid var(--border-subtle); }
.border-r { border-right: 1px solid var(--border-subtle); }
.border-l { border-left: 1px solid var(--border-subtle); }

/* ── Palette ─────────────────────────────────────────────────────────────── */
.jb-palette-toggle { display: none; }
/* Covers the builder body (palette overlay backdrop); .jb-body is the
   positioned ancestor, so inset 0 stops cleanly under the toolbar/tray. */
.jb-scrim {
  position: absolute; inset: 0; z-index: 4;
  background: rgba(var(--v-theme-on-surface), 0.32);
}
/* Palette: plain rows on the panel, so the steps read as one list and the canvas keeps the attention. */
.jb-palette { width: var(--mp-layout-sectionRailWidth); flex-shrink: 0; overflow: hidden; }
.jb-palette__title { font-size: var(--mp-fontSize-14); font-weight: var(--mp-text-sectionTitle-fontWeight); line-height: 1.3; color: rgb(var(--v-theme-on-surface)); }
/* A strip of its own: over the canvas it hid whichever card came under it. */
.jb-sofar { display: flex; flex-wrap: wrap; flex-shrink: 0; gap: var(--mp-space-4) var(--mp-space-24); margin: 0; padding: var(--mp-space-8) var(--mp-space-20); font-size: var(--mp-fontSize-13); }
.jb-sofar div { display: flex; gap: var(--mp-space-6); }
.jb-sofar dt { color: var(--on-surface-muted); }
.jb-sofar dd { margin: 0; font-weight: var(--mp-fontWeight-semibold); font-variant-numeric: tabular-nums; }
@media (max-width: 1024px) {
  .jb-palette-toggle { display: inline-flex; }
  .jb-palette {
    position: absolute; top: 0; left: 0; bottom: 0; z-index: 5;
    transform: translateX(-100%);
    transition: transform 160ms ease;
    box-shadow: var(--mp-shadow-lg);
  }
  .jb-palette--open { transform: translateX(0); }
  .jb-palette--hidden { transform: translateX(-100%); }
  .jb-panel { width: min(var(--mp-component-builder-panelWidth), 100vw) !important; max-width: 100%; }
  .jb-contact-search { width: 180px; }
  .jb-action__label { display: none; }
  .jb-action :deep(.v-btn__prepend) { margin-inline: 0; }
}
/* Too narrow for the name and the actions in one row: always two, so that a chip that comes or
   grows does not move the canvas. */
@media (max-width: 800px) {
  .jb-shell :deep(.mp-builder__end) { flex-basis: 100%; }
}
.jb-palette__scroll { scrollbar-width: thin; scrollbar-color: rgba(var(--v-theme-on-surface), 0.2) transparent; }
.palette-section { margin-bottom: var(--mp-space-6); }
.palette-section__header {
  display: flex; align-items: center; gap: var(--mp-space-8); width: 100%;
  padding: var(--mp-space-8) var(--mp-space-6); border: 0; background: transparent; cursor: pointer;
  border-radius: var(--mp-radius-8); text-align: left; color: rgb(var(--v-theme-on-surface));
}
.palette-section__header:hover { background: rgba(var(--v-theme-on-surface), 0.05); }
.palette-section__header:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -2px; }
.palette-dot { width: var(--mp-space-6); height: var(--mp-space-6); border-radius: var(--mp-radius-full); flex-shrink: 0; }
.palette-section__label { flex: 1; color: var(--text-secondary); } /* gated ink — 60% on-surface was 4.39:1 on the grey rail (W-08) */
.palette-count {
  font-size: var(--mp-fontSize-10); font-weight: 700; line-height: 1;
  padding: 3px 7px; border-radius: var(--mp-radius-full); margin-right: var(--mp-space-2);
  color: var(--text-secondary);
  background: rgba(var(--v-theme-on-surface), 0.06);
}
.palette-chevron { transition: transform var(--dur-base) var(--ease); color: rgba(var(--v-theme-on-surface), 0.5); }
.palette-chevron--open { transform: rotate(180deg); }
.palette-section__items { display: flex; flex-direction: column; gap: var(--mp-space-2); padding: var(--mp-space-2) 0 var(--mp-space-8); }

.palette-tile {
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: var(--mp-radius-8); flex-shrink: 0;
}
.palette-item {
  display: flex; align-items: center; gap: var(--mp-space-10); width: 100%;
  padding: var(--mp-space-6) var(--mp-space-8); cursor: pointer;
  border-radius: var(--mp-radius-8); text-align: left;
  transition: background var(--dur-fast) var(--ease);
}
.palette-item:hover { background: var(--surface-secondary); }
.palette-item:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -2px; }
.palette-item__text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.palette-item__title { font-size: var(--mp-fontSize-13); font-weight: 550; line-height: 1.3; color: rgb(var(--v-theme-on-surface)); }
.palette-item__sub { font-size: var(--mp-fontSize-11); line-height: 1.3; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.palette-item__add { color: rgba(var(--v-theme-on-surface), 0.35); flex-shrink: 0; }
.palette-item:hover .palette-item__add { color: rgb(var(--v-theme-primary)); }

/* ── Canvas ──────────────────────────────────────────────────────────────── */
.jb-canvas { flex: 1 1 auto; position: relative; overflow: hidden; }
/* Canvas grid: a 24px dot grid (Klaviyo / Deel / Twenty) — dots survive display
   scaling where 1px hairlines vanish. Dots are on-surface at 18% so the pattern is
   clearly a grid yet sits behind the connectors; it scrolls with the content. */
.jb-canvas__scroll {
  position: absolute; inset: 0; overflow: auto;
  cursor: grab;
  background-color: rgb(var(--v-theme-background));
  background-image: radial-gradient(circle at center, rgba(var(--v-theme-on-surface), 0.18) 1.5px, transparent 1.6px);
  /* The global reset sets background-repeat: no-repeat on every element — restore tiling. */
  background-repeat: repeat;
  background-size: 24px 24px;
  background-position: 12px 12px;
  background-attachment: local;
}
.jb-canvas__scroll--panning { cursor: grabbing; user-select: none; }
.jb-canvas__empty { min-height: 100%; cursor: default; }
.jb-flow { min-width: 320px; }

/* Node card, connector, and branch styles live in JourneyFlowColumn.vue */

/* ── Zoom controls ───────────────────────────────────────────────────────── */
.jb-zoom { position: absolute; bottom: var(--mp-space-16); right: var(--mp-space-16); padding: var(--mp-space-2); gap: var(--mp-space-2); box-shadow: var(--mp-shadow-md); }
.jb-zoom__divider { height: var(--mp-space-20); }
.jb-zoom__pct {
  width: 56px; text-align: center; color: rgba(var(--v-theme-on-surface), 0.7);
  border: 0; background: transparent; padding: var(--mp-space-6) var(--mp-space-2); border-radius: var(--mp-radius-4);
  font-family: inherit;
}
.jb-zoom__pct:hover { background: rgba(var(--v-theme-on-surface), 0.05); }
.jb-zoom__pct:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -2px; }

/* ── Node details panel ──────────────────────────────────────────────────── */
/* No entrance animation: hidden/backgrounded renderers freeze animation frames,
   which would leave the panel stuck invisible at 0%. Instant + elevated is safe. */
.jb-panel { width: var(--mp-component-builder-panelWidth); flex-shrink: 0; overflow: hidden; box-shadow: var(--mp-shadow-lg); }
.jb-panel__head { min-width: 0; }
.jb-panel__title { margin-top: var(--mp-space-2); }
.jb-panel__title:focus-visible { outline: 2px solid var(--focus-ring); border-radius: var(--mp-radius-4); }
.jb-panel__tile {
  display: inline-flex; align-items: center; justify-content: center;
  width: 34px; height: 34px; border-radius: var(--mp-radius-10);
}
.jb-panel__eyebrow {
  font-size: var(--mp-fontSize-10); font-weight: 800; text-transform: uppercase; letter-spacing: 0.07em; line-height: 1.4;
}
.jb-panel__intro { margin: 0; line-height: 1.5; }
.jb-panel__link { text-decoration: none; display: inline-flex; align-items: center; }
.jb-panel__link:hover { text-decoration: underline; }
.jb-note { display: flex; flex-direction: column; gap: var(--mp-space-8); }
.jb-note__lines {
  margin: 0; padding: var(--mp-space-12); list-style: none;
  display: flex; flex-direction: column; gap: var(--mp-space-8);
  background: var(--surface-secondary); border-radius: var(--mp-radius-10);
}
.jb-note__lines code {
  font-size: var(--mp-fontSize-12); line-height: 1.45; word-break: break-all;
  color: rgb(var(--v-theme-on-surface));
}
/* ── Detached steps tray ─────────────────────────────────────────────────── */
.jb-detached { min-height: var(--mp-component-control-height); }

/* ── Live-stats strip ────────────────────────────────────────────────────── */
.jb-stats { background: rgba(var(--v-theme-on-surface), 0.03); }
.jb-stats__text { min-width: 0; }
.jb-stats__link { text-decoration: none; white-space: nowrap; }
.jb-stats__link:hover { text-decoration: underline; }
</style>
