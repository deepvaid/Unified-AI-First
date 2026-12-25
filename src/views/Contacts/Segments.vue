<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccountsStore } from '@/stores/useAccounts'
import { useContactsStore, type Segment, type SegmentRule, type SegmentMatchLogic } from '@/stores/useContacts'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { useToast } from '@/composables/useToast'
import type { SegmentFieldType } from '@/segments/catalog'
import { estimateMatches, standardFieldType } from '@/segments/model'
import { whoIsIn } from '@/segments/plainWords'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import { calendarDay } from '@/utils/displayDate'
import { formatPercent } from '@/utils/formatNumber'
import { matchingRows } from '@/utils/matchingCount'

const store = useContactsStore()
const { own, contacts: accountContacts } = useAccountRecords(() => useAccountsStore().activeId)
const toast = useToast()
const route = useRoute()
const router = useRouter()
const search = ref('')

// Creating a segment starts at the builder chooser (/segments/types).
const chooserRoute = computed(() => ({
  name: 'SegmentBuilderChooser',
  params: { accountId: route.params.accountId },
}))

const CATEGORIES = [
  'Contact Information', 'In List', 'Not In List', 'Opened', 'Clicked',
  'Did Not Open', 'Did Not Click', 'Subscribed', 'Sent', 'Received',
  'Revenue', 'Location', 'Website', 'In Journey', 'Order Status', 'Tags',
  'Not In Segment', 'Product Category', 'Conversion', 'Coupon Codes', 'In Brand',
]
const FIELDS = ['Email', 'First Name', 'Last Name', 'Phone', 'Company', 'City', 'Country', 'Total Orders', 'Total Revenue', 'Last Activity']
const OPERATORS = ['contains', 'does not contain', 'is equal', 'is not equal']

const MAX_FILTERS = 100

const headers = [
  { title: 'Segment Name', key: 'name', sortable: true },
  { title: 'Contacts', key: 'count', align: 'end' as const },
  { title: 'Share of all contacts', key: 'share', sortable: false, hideBelow: 'md' as const },
  { title: 'Last Calculated', key: 'lastCalc', hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 48 },
]

// Row identity + its headline count always show; supporting columns drop out
// progressively. The actions column is never tiered — the kebab must stay
// reachable at every width.
const { visibleHeaders } = useResponsiveTableHeaders(headers)
const { loading } = useInitialLoad()

// ── Who is in each segment ─────────────────────────────────────────────────────
const customFields = useCdpEntitiesStore()
const fieldNames = {
  typeOf(field: string): SegmentFieldType {
    const custom = customFields.fields.find((f) => f.name === field)?.type.toLowerCase()
    return custom ? (custom === 'text' ? 'string' : custom) as SegmentFieldType : standardFieldType(field)
  },
  labelOf: (field: string) => customFields.fields.find((f) => f.name === field)?.displayName || undefined,
}
/** From its own rules. A segment made in the drawer here, or without rules, keeps its description. */
function whoText(segment: Segment): string {
  return (segment.nextGen && whoIsIn(segment.nextGen, segment.matchLogic, fieldNames)) || segment.description
}

/** The contacts count as a part of everyone the account knows, subscribed or not. */
function share(segment: Segment): number {
  return Math.min(100, (segment.count / Math.max(1, accountContacts.value.length)) * 100)
}

// What a row says is found too: who is in the segment, and the date as it is written.
const searched = [...headers, { value: whoText }, { value: (segment: Segment) => calendarDay(segment.lastCalc) }]
const shownSegments = computed(() => matchingRows(store.segments, searched, search.value))

// ── Condition builder state ────────────────────────────────────────────────────
const drawer = ref(false)
const editingId = ref<number | null>(null)
const segName = ref('')
const matchLogic = ref<SegmentMatchLogic>('all')
const rules = ref<SegmentRule[]>([])
let seq = 0
const nextId = () => ++seq

function newCriterion() {
  return { id: nextId(), category: CATEGORIES[0]!, field: FIELDS[0]!, operator: OPERATORS[0]!, value: '' }
}
function newRule(): SegmentRule {
  return { id: nextId(), matchAll: true, criteria: [newCriterion()] }
}

// Snapshot the form on open (ids stripped) so close paths can tell edits from noise.
const openSnapshot = ref('')
function snapshotState() {
  return JSON.stringify([
    segName.value,
    matchLogic.value,
    rules.value.map(r => [r.matchAll, r.criteria.map(c => [c.category, c.field, c.operator, c.value])]),
  ])
}
const drawerDirty = computed(() => drawer.value && snapshotState() !== openSnapshot.value)

const confirmDiscard = ref(false)
function requestCloseDrawer() {
  if (drawerDirty.value) confirmDiscard.value = true
  else drawer.value = false
}

function openCreate() {
  editingId.value = null
  segName.value = ''
  matchLogic.value = 'all'
  rules.value = [newRule()]
  openSnapshot.value = snapshotState()
  drawer.value = true
}

// The chooser sends the Legacy builder here with ?create=legacy.
// GAP: the real legacy builder is an inaccessible cross-origin iframe on the
// source, so it could not be crawled. This drawer stands in — see GAPS.md.
onMounted(() => {
  if (route.query.create === 'legacy') openCreate()
})

/** Edit opens the Next-Gen builder on the segment's rules; only a segment made in this drawer comes back here. */
function builderRoute(segment: Segment) {
  return segment.nextGen || !segment.rules
    ? { name: 'EditSegment', params: { accountId: route.params.accountId, segmentId: String(segment.id) } }
    : null
}
function openEdit(segment: Segment) {
  const builder = builderRoute(segment)
  if (builder) {
    router.push(builder)
    return
  }
  editingId.value = segment.id
  segName.value = segment.name
  matchLogic.value = segment.matchLogic ?? 'all'
  // Deep-clone stored rules (or seed one) so edits stay uncommitted until save.
  rules.value = (segment.rules && segment.rules.length)
    ? segment.rules.map(r => ({ id: nextId(), matchAll: r.matchAll, criteria: r.criteria.map(c => ({ ...c, id: nextId() })) }))
    : [newRule()]
  openSnapshot.value = snapshotState()
  drawer.value = true
}

function addRule() { rules.value.push(newRule()) }
function removeRule(ruleId: number) { rules.value = rules.value.filter(r => r.id !== ruleId) }
function addCriterion(rule: SegmentRule) { rule.criteria.push(newCriterion()) }
function removeCriterion(rule: SegmentRule, critId: number) {
  rule.criteria = rule.criteria.filter(c => c.id !== critId)
}

const totalFilters = computed(() =>
  matchLogic.value === 'active' ? 0 : rules.value.reduce((sum, r) => sum + r.criteria.length, 0),
)

const canSave = computed(() => {
  if (!segName.value.trim()) return false
  if (totalFilters.value > MAX_FILTERS) return false
  return true
})

function describeCriterion(c: { field: string; operator: string; value: string }): string {
  const val = c.value.trim() || '…'
  return `${c.field} ${c.operator} “${val}”`
}

/** Plain-language summary for merchants (shown above the rule builder). */
const plainLanguageSummary = computed(() => {
  if (matchLogic.value === 'active') return 'Contacts who are currently active.'
  if (!rules.value.length || totalFilters.value === 0) return 'Contacts matching the rules below.'
  const ruleJoiner = matchLogic.value === 'all' ? ' and ' : ' or '
  const parts = rules.value.map((rule) => {
    const critJoiner = rule.matchAll ? ' and ' : ' or '
    const critText = rule.criteria.map(describeCriterion).join(critJoiner)
    return rule.criteria.length > 1 ? `(${critText})` : critText
  })
  return `Contacts who ${parts.join(ruleJoiner)}.`
})

/** The audience a segment is cut from: the subscribed contacts, counted. (It was a typed-in 24,816.) */
const audienceSize = computed(() => accountContacts.value.filter((c) => c.status === 'Subscribed').length)

/** Sizing feedback as merchants build: a steady estimate, or for an account someone signed up for its own contacts, counted. */
const matchEstimate = computed(() => own.value ? store.sizeHere({ matchLogic: matchLogic.value, rules: rules.value }) : estimateMatches({
  audience: audienceSize.value,
  logic: matchLogic.value,
  criteria: totalFilters.value,
  // The rule contents (not the name) give a stable per-definition jitter.
  key: JSON.stringify(rules.value.map(r => [r.matchAll, r.criteria.map(c => [c.category, c.field, c.operator, c.value])])),
}))

function describe(): string {
  if (matchLogic.value === 'active') return 'All active contacts'
  const logicLabel = matchLogic.value === 'all' ? 'match all rules' : 'match any rule'
  return `${totalFilters.value} filter${totalFilters.value === 1 ? '' : 's'} · ${logicLabel}`
}

function save() {
  if (!canSave.value) return
  const payload = {
    name: segName.value.trim(),
    description: describe(),
    type: 'Dynamic',
    status: 'Active',
    matchLogic: matchLogic.value,
    rules: matchLogic.value === 'active' ? [] : rules.value,
  }
  if (editingId.value != null) {
    store.updateSegment(editingId.value, { ...payload, count: matchEstimate.value })
    toast.success('Segment updated')
  } else {
    store.addSegment({ ...payload, count: matchEstimate.value })
    toast.success('Segment created')
  }
  drawer.value = false
}

function recalculate(segment: Segment) {
  store.recalcSegment(segment.id)
  toast.success('Segment recalculation started')
}

// Delete
const deleteDialog = ref(false)
const pendingSegment = ref<Segment | null>(null)
function askDelete(segment: Segment) { pendingSegment.value = segment; deleteDialog.value = true }
function confirmDelete() {
  if (pendingSegment.value) { store.deleteSegment(pendingSegment.value.id); toast.success('Segment deleted') }
  pendingSegment.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Segments"
      :subtitle="store.segments.length ? `${store.segments.length} ${store.segments.length === 1 ? 'segment' : 'segments'} · ${accountContacts.length.toLocaleString()} ${accountContacts.length === 1 ? 'contact' : 'contacts'} in all` : undefined"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" :to="chooserRoute">Create segment</v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="store.segments.length"
        v-model:search="search"
        title="All Segments"
        :total-count="shownSegments.length"
      />

      <MpTableSkeleton v-if="loading" :rows="7" :columns="5" />

      <v-data-table v-else-if="store.segments.length"
        :headers="visibleHeaders"
        :items="shownSegments"
        :search="search"
        no-filter
        :items-per-page="15"
        hover
        density="comfortable"
        fixed-header
        class="flex-grow-1"
      >
        <template v-slot:item.name="{ item }">
          <div>
            <RouterLink v-if="builderRoute(item)" :to="builderRoute(item)!" class="mp-link text-break">{{ item.name }}</RouterLink>
            <button v-else type="button" class="mp-link segment-cell__open text-break" @click="openEdit(item)">{{ item.name }}</button>
            <div class="segment-cell__who" :title="whoText(item)">{{ whoText(item) }}</div>
          </div>
        </template>

        <template v-slot:item.count="{ item }">
          <span class="text-body-2 font-weight-medium">{{ item.count.toLocaleString() }}</span>
        </template>

        <template v-slot:item.share="{ item }">
          <div class="segment-share">
            <span class="segment-share__track" aria-hidden="true"><span class="segment-share__fill" :style="{ width: `${share(item)}%` }" /></span>
            <span class="segment-share__figure">{{ formatPercent(share(item)) }}</span>
          </div>
        </template>

        <template v-slot:item.lastCalc="{ item }">
          <span class="text-no-wrap">{{ calendarDay(item.lastCalc) }}</span>
        </template>

        <template v-slot:item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Segment actions" :itemLabel="item.name">
            <MpMenuItem icon="pencil" title="Edit" @click="openEdit(item)" />
            <MpMenuItem icon="refresh-cw" title="Recalculate" @click="recalculate(item)" />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="askDelete(item)" />
          </MpRowActionsMenu>
        </template>

        <template v-slot:no-data>
          <MpEmptyState
            illustration="empty-contacts"
            icon="filter"
            title="No segments match your search"
            description="Try a different search term."
            action-label="Create segment"
            action-icon="plus"
            class="py-10"
            @action="router.push(chooserRoute)"
          />
        </template>
      </v-data-table>
      <MpEmptyState
        v-else
        emphasis="prominent"
        illustration="empty-contacts"
        title="No segments yet"
        description="Build dynamic segments to group contacts by behaviour, attributes, or lifecycle stage."
        action-label="Create segment"
        action-icon="plus"
        class="py-10"
        @action="router.push(chooserRoute)"
      />
    </v-card>

    <!-- ── Condition builder drawer ─────────────────────────────────────────── -->
    <MpDrawerWrapper
      v-model="drawer"
      :title="editingId != null ? 'Edit Segment' : 'Create Segment'" size="lg"
      :guarded="drawerDirty"
      @close="requestCloseDrawer"
    >
      <MpFormGrid>
        <v-text-field v-model="segName" label="Segment Name *" />

        <MpAlert tone="info" live="off">
          <span class="font-weight-medium">Summary: </span>{{ plainLanguageSummary }}
          <div class="text-caption"><template v-if="!own">≈ </template>{{ matchEstimate.toLocaleString() }} {{ matchEstimate === 1 ? 'contact matches' : 'contacts match' }}</div>
        </MpAlert>

        <MpFormField label="Match logic">
          <template #default="{ labelId }">
            <v-radio-group v-model="matchLogic" :aria-labelledby="labelId">
              <v-radio label="Match ALL rules" value="all" />
              <v-radio label="Match ONE OR MORE rules" value="any" />
              <v-radio label="Include all active contacts" value="active" />
            </v-radio-group>
          </template>
        </MpFormField>
      </MpFormGrid>

      <template v-if="matchLogic !== 'active'">
        <div
          v-for="(rule, rIdx) in rules"
          :key="rule.id"
          class="rule-block"
        >
          <div class="d-flex align-center justify-space-between">
            <span class="text-caption text-medium-emphasis font-weight-medium">Rule {{ rIdx + 1 }}</span>
            <v-tooltip v-if="rules.length > 1" text="Remove rule" location="bottom">
              <template #activator="{ props: tooltip }">
                <v-btn
                  v-bind="tooltip"
                  icon="trash-2"
                  variant="text"
                  size="x-small"
                  color="error"
                  aria-label="Remove rule"
                  @click="removeRule(rule.id)"
                />
              </template>
            </v-tooltip>
          </div>

          <MpFormGrid>
            <div
              v-for="crit in rule.criteria"
              :key="crit.id"
              class="mp-form-grid__trailing"
            >
              <MpFormGrid :cols="2">
                <v-select v-model="crit.category" :items="CATEGORIES" label="Category" />
                <v-select v-model="crit.field" :items="FIELDS" label="Field" />
                <v-select v-model="crit.operator" :items="OPERATORS" label="Operator" />
                <v-text-field v-model="crit.value" label="Value" />
              </MpFormGrid>
              <v-tooltip text="Remove criteria" location="bottom">
                <template #activator="{ props: tooltip }">
                  <v-btn
                    v-bind="tooltip"
                    icon="x"
                    variant="text"
                    size="x-small"
                    class="text-medium-emphasis"
                    aria-label="Remove criteria"
                    :disabled="rule.criteria.length === 1"
                    @click="removeCriterion(rule, crit.id)"
                  />
                </template>
              </v-tooltip>
            </div>
          </MpFormGrid>

          <div class="d-flex align-center justify-space-between">
            <v-switch
              v-model="rule.matchAll"
              :label="rule.matchAll ? 'Match all criteria' : 'Match any criteria'"
            />
            <v-btn variant="text" size="small" class="text-none" prepend-icon="plus" @click="addCriterion(rule)">Add criteria</v-btn>
          </div>
        </div>

        <v-btn variant="tonal" size="small" class="text-none" prepend-icon="plus" @click="addRule">Add rule</v-btn>
      </template>

      <div v-else class="text-body-2 text-medium-emphasis pa-4 rounded-lg builder-note">
        This segment includes every active contact. No filter rules are applied.
      </div>

      <template #footer>
        <span class="text-caption text-medium-emphasis mr-auto" :class="{ 'text-error': totalFilters > MAX_FILTERS }">
          Total filters {{ totalFilters }}/{{ MAX_FILTERS }}
        </span>
        <v-btn variant="text" class="text-none" @click="requestCloseDrawer">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!canSave" @click="save">Save Segment</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      v-model="confirmDiscard"
      title="Discard segment changes?"
      message="You have unsaved changes to this segment. Closing now will discard them."
      confirm-label="Discard changes"
      danger
      @confirm="drawer = false"
    />

    <MpConfirmDialog
      v-model="deleteDialog"
      title="Delete segment?"
      :message="`Delete “${pendingSegment?.name}”? Campaigns targeting it will lose this audience.`"
      confirm-label="Delete"
      danger
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped lang="scss">
.segment-cell__open {
  text-align: start;
}

/* Two lines at most, so a segment with many rules keeps its row's height; the title has all of it. */
.segment-cell__who {
  display: -webkit-box;
  overflow: hidden;
  margin-top: var(--mp-space-2);
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-snug);
  color: var(--on-surface-muted);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

/* A phone shows no title on hover, so there it has the lines it needs. */
@media (max-width: $mp-layout-breakpointCompact) {
  .segment-cell__who {
    -webkit-line-clamp: 4;
  }
}

.segment-share {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
}

.segment-share__track {
  flex: none;
  width: calc(2 * var(--mp-space-64));
  height: var(--mp-space-6);
  border-radius: var(--mp-radius-full);
  background: var(--surface-secondary);
}

.segment-share__fill {
  display: block;
  height: 100%;
  min-width: var(--mp-space-2);
  border-radius: inherit;
  background: var(--accent-default);
}

.segment-share__figure {
  font-variant-numeric: tabular-nums;
}

.rule-block {
  /* The block owns the rhythm between its header, its criteria grid and its
     footer, on the same gap the criteria themselves sit on. A hairline, not a
     fill: --surface-secondary behind the transparent outlined criteria fields
     dropped their resting border to 2.92:1, below the 3:1 a control boundary
     must hold. */
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-field-groupGap);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
  padding: var(--mp-space-16);
}

.builder-note {
  border: 1px dashed var(--border-subtle);
}
</style>
