<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccountsStore } from '@/stores/useAccounts'
import { useContactsStore } from '@/stores/useContacts'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import {
  SEGMENT_CATEGORIES, STANDARD_FIELDS, CATEGORY_RULES, CAMPAIGN_ACTIVITY_GROUPS,
  OPERATORS_BY_TYPE, OPERATOR_LABEL, ENGAGEMENT_LEVELS, RFM_GROUPS, AS_OF_OPTIONS,
  FREQUENCY_OPTIONS, RECENCY_OPTIONS, SUBSCRIPTION_TYPES, SUBSCRIPTION_STATUSES,
  LIST_TYPES, PURCHASE_OPTIONAL_FILTERS, AMOUNT_COMPARATORS,
  AI_PROMPTS, MAX_CRITERIA,
  type SegmentFieldType,
} from '@/segments/catalog'
import {
  blankCriterion, countForModel, criterionProblems, describeModel, emptyRules, frequencyKind, isCriterionComplete, modelKey,
  recencyKind, summarizeCriterion, toBuilderRules, toStoredRules, usesAmount, usesFrequency,
  usesListDetails, valueKind,
  type BuilderCriterion, type BuilderRule, type CriterionProblems, type SegmentBuilderModel, type StoredRule, type ValueKind,
} from '@/segments/model'
import { readDescription } from '@/segments/fromDescription'
import { localDateKey } from '@/utils/localDate'

const route = useRoute()
const router = useRouter()
const contacts = useContactsStore()
const cdp = useCdpEntitiesStore()
const { own, contacts: accountContacts } = useAccountRecords(() => useAccountsStore().activeId)
const toast = useToast()

const accountId = computed(() => route.params.accountId as string)
const backTo = computed(() => ({ name: 'Segments', params: { accountId: accountId.value } }))

// ── Model ─────────────────────────────────────────────────────────────────────
// The criterion and rule shapes are pure (src/segments/model.ts); this screen adds
// an id, whether More options is open, and whether the criterion is confirmed.
type Criterion = BuilderCriterion
type Rule = BuilderRule

let seq = 0
const nextId = () => ++seq

function newCriterion(): Criterion {
  return { ...blankCriterion(), id: nextId(), showMore: false, confirmed: false }
}
function newRule(): Rule {
  // The source defaults criteria within a rule to OR while the segment defaults
  // to AND. Both default to AND here so the two levels agree.
  return { id: nextId(), connector: 'AND', criteria: [newCriterion()] }
}

// ── New, or editing a segment the list opened (/segments/:segmentId/edit) ──────
const editingId = route.name === 'EditSegment' ? Number(route.params.segmentId) : null
const editing = editingId === null ? undefined : contacts.segments.find(s => s.id === editingId)
const notFound = editingId !== null && !editing

const name = ref(editing?.name ?? '')
const nameTouched = ref(false)
const matchAll = ref((editing?.matchLogic ?? 'all') !== 'any')
const includeAllActive = ref(editing?.nextGen?.includeAllActive ?? false)
const rules = ref<Rule[]>([newRule()])

const CONNECTOR_ITEMS = [
  { value: 'AND', label: 'AND' },
  { value: 'OR', label: 'OR' },
]

// ── Field catalog ─────────────────────────────────────────────────────────────
/** Standard fields plus every custom field on the account. */
const fieldOptions = computed(() => [
  { type: 'subheader' as const, title: 'Standard fields' },
  ...STANDARD_FIELDS.map(f => ({ title: f.name, value: f.name })),
  ...(cdp.fields.length ? [{ type: 'subheader' as const, title: 'Custom fields' }] : []),
  ...cdp.fields.map(f => ({ title: f.displayName || f.name, value: f.name })),
])

const fieldTypeByName = computed(() => {
  const map = new Map<string, SegmentFieldType>()
  for (const f of STANDARD_FIELDS) map.set(f.name, f.type)
  for (const f of cdp.fields) {
    const t = f.type.toLowerCase()
    map.set(f.name, (t === 'text' ? 'string' : t) as SegmentFieldType)
  }
  return map
})

const typeOf = (field: string): SegmentFieldType => fieldTypeByName.value.get(field) ?? 'string'
function fieldType(c: Criterion): SegmentFieldType {
  return typeOf(c.field)
}

// The segment's own rules, now that custom field types are known.
if (editing?.nextGen?.rules.length) rules.value = toBuilderRules(editing.nextGen.rules, nextId, typeOf)

/** The second select's options depend on the chosen category. */
function ruleOptions(c: Criterion) {
  if (c.category === 'Campaign Activity') {
    return CAMPAIGN_ACTIVITY_GROUPS.flatMap(g => [
      { type: 'subheader' as const, title: g.title },
      ...g.items.map(i => ({ title: i, value: i })),
    ])
  }
  if (c.category === 'Contact Attributes') return fieldOptions.value
  return CATEGORY_RULES[c.category].map(r => ({ title: r, value: r }))
}

function operatorOptions(c: Criterion): string[] {
  if (c.category !== 'Contact Attributes') return []
  const t = fieldType(c)
  if (c.field === 'Engagement Level') return ENGAGEMENT_LEVELS
  if (c.field === 'RFM Group') return RFM_GROUPS
  return OPERATORS_BY_TYPE[t]
}

function operatorLabel(c: Criterion): string {
  if (c.field === 'Engagement Level' || c.field === 'RFM Group') return 'Level'
  return OPERATOR_LABEL[fieldType(c)]
}

/** The value a Contact Attributes operator takes ('days' for In The Past 30). */
function kind(c: Criterion): ValueKind {
  return c.category === 'Contact Attributes' ? valueKind(fieldType(c), c.operator) : 'none'
}

// ── Cascade resets ────────────────────────────────────────────────────────────
function onCategoryChange(c: Criterion) {
  c.field = ''
  c.operator = ''
  c.value = ''
  c.valueTo = ''
}
function onFieldChange(c: Criterion) {
  const blank = blankCriterion()
  c.operator = ''
  c.value = ''
  c.valueTo = ''
  c.frequency = blank.frequency
  c.frequencyValue = ''
  c.frequencyValueTo = ''
  c.recency = blank.recency
  c.recencyValue = ''
  c.recencyValueTo = ''
  c.monetaryValue = ''
}
function onFrequencyChange(c: Criterion) {
  c.frequencyValue = ''
  c.frequencyValueTo = ''
}
function onRecencyChange(c: Criterion) {
  c.recencyValue = ''
  c.recencyValueTo = ''
}
function onOperatorChange(c: Criterion) {
  c.value = ''
  c.valueTo = ''
}

// ── Completeness ──────────────────────────────────────────────────────────────
function isComplete(c: Criterion): boolean {
  return isCriterionComplete(c, fieldType(c))
}

/** Why a value can match nobody, under the field it is in. */
function problem(c: Criterion, field: keyof CriterionProblems): string {
  return criterionProblems(c, fieldType(c))[field] ?? ''
}

/** A plain-language restatement of a completed criterion. */
function summarize(c: Criterion): string {
  return summarizeCriterion(c, fieldType(c))
}

const totalCriteria = computed(() => rules.value.reduce((n, r) => n + r.criteria.length, 0))
const atCriteriaCap = computed(() => totalCriteria.value >= MAX_CRITERIA)
const allComplete = computed(() => rules.value.every(r => r.criteria.every(isComplete)))
const incompleteCount = computed(
  () => rules.value.reduce((n, r) => n + r.criteria.filter(c => !isComplete(c)).length, 0),
)

const nameError = computed(() =>
  nameTouched.value && name.value.trim() === '' ? 'Enter a segment name' : '',
)
const emptyRuleCount = computed(() => emptyRules({ rules: rules.value }))
const canSave = computed(() => name.value.trim() !== '' && allComplete.value && emptyRuleCount.value === 0)

/** Why Save is disabled — the source explains nothing. */
const saveBlockedReason = computed(() => {
  if (canSave.value) return ''
  const bits: string[] = []
  if (name.value.trim() === '') bits.push('name this segment')
  // A rule with no criteria would let every contact in.
  if (emptyRuleCount.value > 0) bits.push(rules.value.length === 1 ? 'add a criterion' : 'add a criterion to each rule')
  if (incompleteCount.value > 0) {
    bits.push(`finish ${incompleteCount.value} ${incompleteCount.value === 1 ? 'criterion' : 'criteria'}`)
  }
  return `To save, ${bits.length > 2 ? `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}` : bits.join(' and ')}.`
})

// ── Rule / criterion actions ──────────────────────────────────────────────────
// The source's ADD CRITERIA silently stops working once a criterion is
// confirmed: the counter increments but no row appears and Save stays disabled.
// Adding here is a plain array push, so it always produces a visible row.
function addCriterion(rule: Rule) {
  if (atCriteriaCap.value) return
  rule.criteria.push(newCriterion())
}
function removeCriterion(rule: Rule, id: number) {
  rule.criteria = rule.criteria.filter(c => c.id !== id)
  // The source silently deletes the whole rule when its last criterion goes.
  // Here an empty rule stays, with its own empty state and a delete control.
}
function addRule() {
  if (atCriteriaCap.value) return
  rules.value.push(newRule())
}
/** The source has no rule-level delete at all. */
function removeRule(id: number) {
  rules.value = rules.value.filter(r => r.id !== id)
  if (rules.value.length === 0) rules.value = [newRule()]
}

// ── AI panel ──────────────────────────────────────────────────────────────────
// The source opens this over the builder on every page load, before the user
// has expressed any intent. Here it opens only from "Build with AI", on the rule
// whose button was pressed.
const aiOpen = ref(false)
const aiPrompt = ref('')
const aiState = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
/** What the description becomes: Preview lists it and Add as rule adds exactly it. */
const aiRule = ref<StoredRule | null>(null)
/** The parts of the description the rule does not hold: named, so nothing is left out in silence. */
const aiUnused = ref<string[]>([])
const aiTarget = ref<number | null>(null)
const aiPreview = computed(() => aiRule.value?.criteria.map(c => summarizeCriterion(c, typeOf(c.field))) ?? [])
let aiTimer: ReturnType<typeof setTimeout> | undefined

function openAi(rule: Rule) {
  aiTarget.value = rule.id
  aiOpen.value = true
}

// A preview belongs to the description it was made from.
watch(aiPrompt, () => {
  clearTimeout(aiTimer)
  aiState.value = 'idle'
  aiRule.value = null
}, { flush: 'sync' })

function previewWithAi() {
  if (aiPrompt.value.trim() === '' || aiState.value === 'loading') return
  aiState.value = 'loading'
  aiRule.value = null
  clearTimeout(aiTimer)
  const { rule, unused } = readDescription(aiPrompt.value)
  // The source's preview spins forever with no result, error or timeout.
  // This one always resolves.
  aiTimer = setTimeout(() => {
    aiRule.value = rule
    aiUnused.value = unused
    aiState.value = rule ? 'ready' : 'error'
  }, 1200)
}

// The preview is under the examples, below the drawer's fold: bring what it says into view.
const aiResult = ref<HTMLElement | null>(null)
watch(aiState, async (state) => {
  if (state === 'idle') return
  await nextTick()
  aiResult.value?.scrollIntoView({ block: 'nearest' })
})

function applyAiRule() {
  if (!aiRule.value) return
  const [made] = toBuilderRules([aiRule.value], nextId, typeOf)
  // A rule that is still empty takes the criteria; otherwise they arrive as a new rule.
  const target = rules.value.find(r => r.id === aiTarget.value)
  if (target && target.criteria.every(c => !c.field)) {
    target.connector = made!.connector
    target.criteria = made!.criteria
  } else {
    rules.value.push(made!)
  }
  aiOpen.value = false
  aiPrompt.value = ''
  toast.success('Rule added from your description')
}

// ── Dirty guard ───────────────────────────────────────────────────────────────
function serializeForm(): string {
  return JSON.stringify({ n: name.value, m: matchAll.value, i: includeAllActive.value, r: rules.value })
}
const savedSnapshot = ref(serializeForm())
const isDirty = computed(() => serializeForm() !== savedSnapshot.value)

const {
  confirmLeave, allowNextLeave, discardAndLeave,
  leaveTitle, leaveMessage, leaveConfirmLabel,
} = useDirtyLeaveGuard(isDirty, {
  title: 'Leave without saving this segment?',
  message: 'You have unsaved changes. Leaving now will discard them.',
})

const saving = ref(false)

/** Who a segment is cut from: subscribed contacts, or every contact when all active are included. */
const audience = computed(() =>
  includeAllActive.value ? accountContacts.value.length : accountContacts.value.filter(c => c.status === 'Subscribed').length,
)

function save() {
  nameTouched.value = true
  if (!canSave.value || saving.value) return
  saving.value = true
  const model: SegmentBuilderModel = { includeAllActive: includeAllActive.value, rules: toStoredRules(rules.value) }
  const matchLogic = matchAll.value ? 'all' : 'any'
  const key = modelKey(model, matchLogic)
  // A rename alone keeps the segment's count and description.
  const same = editing?.nextGen && modelKey(editing.nextGen, editing.matchLogic ?? 'all') === key
  const previous = editing?.nextGen ? { count: editing.count, model: editing.nextGen, logic: editing.matchLogic ?? 'all' } : undefined
  const count = own.value ? contacts.sizeHere({ matchLogic, nextGen: model }) : same ? editing!.count : countForModel({ audience: audience.value, model, logic: matchLogic, previous })
  const description = same ? editing!.description : describeModel(model, typeOf)
  if (editing) {
    contacts.updateSegment(editing.id, {
      name: name.value.trim(), description, count, matchLogic, nextGen: model,
      ...(same ? {} : { lastCalc: localDateKey(new Date()) }),
    })
  } else {
    contacts.addSegment({ name: name.value.trim(), description, count, type: 'Next Gen', status: 'Active', matchLogic, nextGen: model })
  }
  savedSnapshot.value = serializeForm()
  toast.success(editing ? 'Segment updated' : 'Segment created')
  allowNextLeave()
  setTimeout(() => router.push(backTo.value), 700)
}
</script>

<template>
  <div v-if="notFound" class="mp-frame-fill d-flex flex-column justify-center">
    <MpErrorState
      emphasis="prominent"
      illustration="not-found"
      title="Segment not found"
      description="This segment may have been deleted, or the link is incorrect."
      action-label="Back to Segments"
      action-icon="arrow-left"
      :heading-level="1"
      @action="router.push(backTo)"
    />
  </div>
  <div v-else class="mp-frame-fill d-flex flex-column">
    <div class="px-8 pt-6 pb-4 bg-surface page-head">
      <MpPageHeader
        :title="editing ? 'Edit segment' : 'New segment'"
        subtitle="Group contacts by the rules you define. Contacts move in and out as their data changes."
        :back-to="backTo"
      />
    </div>

    <div class="flex-grow-1 overflow-y-auto px-8 py-6 bg-background">
      <div class="sg-body mx-auto d-flex flex-column ga-6">
        <!-- Segment details -->
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpFormGrid :cols="1">
            <MpFormSection title="Segment details" :heading-level="2" />
            <v-text-field
              v-model="name"
              label="Segment name *"
              counter="150"
              maxlength="150"
              :error-messages="nameError ? [nameError] : []"
              @blur="nameTouched = true"
            />

            <!-- The source's switch is labelled "AND (Match all)" whether it is
                 on or off, so nothing tells you the segment has become OR. -->
            <MpFormField
              label="How rules combine"
              :hint="matchAll
                ? 'A contact must match every rule below.'
                : 'A contact only has to match one of the rules below.'"
            >
              <template #default="{ labelId, descriptionId }">
                <v-switch
                  v-model="matchAll"
                  :aria-labelledby="labelId"
                  :aria-describedby="descriptionId"
                  :label="matchAll ? 'Match ALL rules (AND)' : 'Match ANY rule (OR)'"
                  hide-details
                />
              </template>
            </MpFormField>

            <MpFormField
              label="Include all active contacts"
              :hint="own
                ? 'By default a segment only includes subscribed contacts. Turn this on to also include those who are not subscribed. Contacts on the Do Not Email list are still excluded.'
                : 'By default a segment only includes contacts subscribed to at least one list. Turn this on to also include contacts with no list subscription and those unsubscribed from all lists. Contacts on the Do Not Mail list are still excluded.'"
            >
              <template #default="{ labelId, descriptionId }">
                <v-switch
                  v-model="includeAllActive"
                  :aria-labelledby="labelId"
                  :aria-describedby="descriptionId"
                  :label="includeAllActive ? 'Included' : 'Not included'"
                  hide-details
                />
              </template>
            </MpFormField>
          </MpFormGrid>
        </v-card>

        <!-- Rules -->
        <div
          v-for="(rule, ri) in rules"
          :key="rule.id"
          class="d-flex flex-column ga-3"
        >
          <!-- How this rule joins the previous one, mirroring the master switch. -->
          <div v-if="ri > 0" class="d-flex align-center ga-3">
            <v-divider />
            <v-chip size="small" variant="tonal" color="primary">
              {{ matchAll ? 'AND' : 'OR' }}
            </v-chip>
            <v-divider />
          </div>

          <v-card flat border rounded="lg" class="mp-card-inset">
            <div class="d-flex align-center justify-space-between ga-3 mb-4">
              <!-- The source renders "Rule 1" as a span, so rules are invisible
                   to screen-reader heading navigation. -->
              <h2 class="text-subtitle-1 font-weight-bold mb-0">Rule {{ ri + 1 }}</h2>
              <!-- The source has no rule-level delete: the only way to remove a
                   rule is to delete its criteria one at a time. -->
              <v-btn
                variant="text"
                size="small"
                class="text-none"
                prepend-icon="trash-2"
                :disabled="rules.length === 1 && rule.criteria.length === 0"
                :aria-label="`Delete rule ${ri + 1}`"
                @click="removeRule(rule.id)"
              >
                Delete rule
              </v-btn>
            </div>

            <MpEmptyState
              v-if="rule.criteria.length === 0"
              icon="filter"
              title="This rule has no criteria"
              description="Add a criterion, or delete the rule."
              action-label="Add criterion"
              action-icon="plus"
              @action="addCriterion(rule)"
            />

            <div v-else class="d-flex flex-column ga-3">
              <template v-for="(crit, ci) in rule.criteria" :key="crit.id">
                <!-- How this criterion joins the previous one inside the rule.
                     The source renders two chips that swap position when
                     clicked, so the chip under the cursor changes meaning. -->
                <div v-if="ci > 0" class="d-flex align-center ga-2">
                  <MpSegmentedControl
                    :model-value="rule.connector"
                    :items="CONNECTOR_ITEMS"
                    size="sm"
                    :ariaLabel="`How criterion ${ci + 1} combines with the one above`"
                    @update:model-value="(v) => { if (v) rule.connector = v as typeof rule.connector }"
                  />
                  <v-divider />
                </div>

                <v-card flat border rounded="lg" class="pa-4 sg-criterion">
                  <div class="d-flex align-start justify-space-between ga-3">
                    <!-- Confirmed criteria collapse to a plain-language summary. -->
                    <div v-if="crit.confirmed" class="flex-grow-1 d-flex align-center ga-2 flex-wrap">
                      <v-icon size="16" color="success">circle-check</v-icon>
                      <span class="text-body-2">{{ summarize(crit) }}</span>
                    </div>

                    <div v-else class="flex-grow-1">
                      <MpFormGrid :cols="2">
                        <v-select
                          v-model="crit.category"
                          label="Category *"
                          :items="SEGMENT_CATEGORIES"
                          @update:model-value="onCategoryChange(crit)"
                        />
                        <v-autocomplete
                          v-model="crit.field"
                          :label="crit.category === 'Contact Attributes' ? 'Field *' : 'Rule *'"
                          :items="ruleOptions(crit)"
                          :placeholder="crit.category === 'Contact Attributes'
                            ? 'Search fields' : 'Choose a rule'"
                          @update:model-value="onFieldChange(crit)"
                        />

                        <v-select
                          v-if="crit.category === 'Contact Attributes' && crit.field"
                          v-model="crit.operator"
                          :label="`${operatorLabel(crit)} *`"
                          :items="operatorOptions(crit)"
                          @update:model-value="onOperatorChange(crit)"
                        />

                        <!-- Value, shaped by the operator -->
                        <v-text-field
                          v-if="kind(crit) === 'text' || kind(crit) === 'number'"
                          v-model="crit.value"
                          label="Value *"
                          :type="kind(crit) === 'number' ? 'number' : 'text'"
                        />
                        <!-- In The Past / More Than … take a number of days, not a date. -->
                        <v-text-field
                          v-else-if="kind(crit) === 'days'"
                          v-model="crit.value"
                          label="Days *"
                          type="number"
                          min="1"
                          :error-messages="problem(crit, 'value')"
                        />
                        <v-text-field
                          v-else-if="kind(crit) === 'date'"
                          v-model="crit.value"
                          label="Date *"
                          type="date"
                        />

                        <!-- The source renders the two range inputs with no
                             labels at all — aria-label null, placeholder "". -->
                        <template v-if="kind(crit) === 'numberRange' || kind(crit) === 'dateRange'">
                          <v-text-field
                            v-model="crit.value"
                            label="From *"
                            :type="kind(crit) === 'dateRange' ? 'date' : 'number'"
                          />
                          <v-text-field
                            v-model="crit.valueTo"
                            label="To *"
                            :type="kind(crit) === 'dateRange' ? 'date' : 'number'"
                            :error-messages="problem(crit, 'valueTo')"
                          />
                        </template>

                        <v-select
                          v-if="crit.field === 'Engagement Level' || crit.field === 'RFM Group'"
                          v-model="crit.asOf"
                          label="As of"
                          :items="AS_OF_OPTIONS"
                        />

                        <!-- Frequency / recency for activity categories -->
                        <!-- Each takes the count, days or dates it compares with. -->
                        <template v-if="usesFrequency(crit) && crit.field">
                          <v-select
                            v-model="crit.frequency"
                            label="Frequency *"
                            :items="FREQUENCY_OPTIONS"
                            @update:model-value="onFrequencyChange(crit)"
                          />
                          <v-text-field
                            v-if="frequencyKind(crit.frequency) !== 'none'"
                            v-model="crit.frequencyValue"
                            :label="frequencyKind(crit.frequency) === 'countRange' ? 'From (times) *' : 'Times *'"
                            type="number"
                            min="0"
                            :error-messages="problem(crit, 'frequencyValue')"
                          />
                          <v-text-field
                            v-if="frequencyKind(crit.frequency) === 'countRange'"
                            v-model="crit.frequencyValueTo"
                            label="To (times) *"
                            type="number"
                            min="0"
                            :error-messages="problem(crit, 'frequencyValueTo')"
                          />
                          <v-select
                            v-model="crit.recency"
                            label="Recency *"
                            :items="RECENCY_OPTIONS"
                            @update:model-value="onRecencyChange(crit)"
                          />
                          <v-text-field
                            v-if="recencyKind(crit.recency) === 'days'"
                            v-model="crit.recencyValue"
                            label="Days *"
                            type="number"
                            min="1"
                            :error-messages="problem(crit, 'recencyValue')"
                          />
                          <v-text-field
                            v-else-if="recencyKind(crit.recency) === 'date'"
                            v-model="crit.recencyValue"
                            label="Date *"
                            type="date"
                          />
                          <template v-else-if="recencyKind(crit.recency) === 'dateRange'">
                            <v-text-field v-model="crit.recencyValue" label="From *" type="date" />
                            <v-text-field v-model="crit.recencyValueTo" label="To *" type="date" :error-messages="problem(crit, 'recencyValueTo')" />
                          </template>
                        </template>

                        <!-- Lifetime Value is an amount, not a count. -->
                        <template v-if="crit.field === 'Lifetime Value'">
                          <v-select v-model="crit.monetaryOperator" label="Amount condition *" :items="AMOUNT_COMPARATORS" />
                          <v-text-field v-model="crit.monetaryValue" label="Amount *" type="number" min="0" prefix="$" :error-messages="problem(crit, 'monetaryValue')" />
                        </template>

                        <!-- List membership detail -->
                        <template v-if="usesListDetails(crit)">
                          <v-select v-model="crit.subscriptionType" label="Subscription type *" :items="SUBSCRIPTION_TYPES" />
                          <v-select v-model="crit.subscriptionStatus" label="Subscription status *" :items="SUBSCRIPTION_STATUSES" />
                          <v-select v-model="crit.listType" label="List type *" :items="LIST_TYPES" />
                          <v-autocomplete
                            v-model="crit.listName"
                            label="List name *"
                            :items="['Any List', ...cdp.lists.map(l => l.name)]"
                          />
                        </template>
                      </MpFormGrid>

                      <!-- Optional filters, behind the source's SHOW MORE OPTIONS -->
                      <div v-if="crit.category === 'Purchase Activity' && crit.field" class="mt-3">
                        <v-btn
                          variant="text"
                          size="small"
                          class="text-none"
                          :prepend-icon="crit.showMore ? 'chevron-up' : 'chevron-down'"
                          @click="crit.showMore = !crit.showMore"
                        >
                          {{ crit.showMore ? 'Fewer options' : 'More options' }}
                        </v-btn>
                        <v-select
                          v-if="crit.showMore"
                          v-model="crit.optionalFilters"
                          label="Optional filters"
                          :items="PURCHASE_OPTIONAL_FILTERS"
                          multiple
                          chips
                          class="mt-2"
                        />
                        <MpFormGrid
                          v-if="crit.showMore && crit.field !== 'Lifetime Value' && usesAmount(crit)"
                          :cols="2"
                          class="mt-4"
                        >
                          <v-select v-model="crit.monetaryOperator" label="Monetary value *" :items="AMOUNT_COMPARATORS" />
                          <v-text-field v-model="crit.monetaryValue" label="Amount *" type="number" min="0" prefix="$" :error-messages="problem(crit, 'monetaryValue')" />
                        </MpFormGrid>
                      </div>
                    </div>

                    <!-- Confirm / edit / delete. The source renders these as an
                         unnamed div and an untabbable icon, so neither is
                         reachable by keyboard. -->
                    <div class="d-flex align-center ga-1 flex-shrink-0">
                      <!-- One button for both, so the keyboard keeps its place when it turns from one into the other. -->
                      <v-btn
                        :icon="crit.confirmed ? 'pencil' : 'check'"
                        variant="text"
                        size="small"
                        :disabled="!crit.confirmed && !isComplete(crit)"
                        :aria-label="`${crit.confirmed ? 'Edit' : 'Confirm'} criterion ${ci + 1}`"
                        @click="crit.confirmed = !crit.confirmed"
                      />
                      <v-btn
                        icon="trash-2"
                        variant="text"
                        size="small"
                        :aria-label="`Delete criterion ${ci + 1}`"
                        @click="removeCriterion(rule, crit.id)"
                      />
                    </div>
                  </div>
                </v-card>
              </template>

              <div class="d-flex ga-2 flex-wrap">
                <v-btn
                  variant="tonal"
                  size="small"
                  class="text-none"
                  prepend-icon="plus"
                  :disabled="atCriteriaCap"
                  @click="addCriterion(rule)"
                >
                  Add criterion
                </v-btn>
                <v-btn
                  variant="text"
                  size="small"
                  class="text-none"
                  prepend-icon="sparkles"
                  @click="openAi(rule)"
                >
                  Build with AI
                </v-btn>
              </div>
            </div>
          </v-card>
        </div>

        <div>
          <v-btn
            variant="tonal"
            class="text-none"
            prepend-icon="plus"
            :disabled="atCriteriaCap"
            @click="addRule"
          >
            Add rule
          </v-btn>
        </div>

        <!-- Criteria budget -->
        <div class="d-flex flex-column ga-1">
          <p class="text-body-2 font-weight-medium mb-0">
            {{ totalCriteria }} of {{ MAX_CRITERIA }} criteria used
          </p>
          <p class="text-caption text-medium-emphasis mb-0">
            A segment can hold up to {{ MAX_CRITERIA }} criteria. A high count slows the segment down.
          </p>
          <p class="text-caption text-medium-emphasis mb-0">
            Segments are calculated in Eastern Time (ET).
          </p>
        </div>
      </div>
    </div>

    <div class="px-8 py-4 bg-surface page-foot d-flex align-center justify-space-between ga-3 sg-foot">
      <p v-if="saveBlockedReason" class="text-caption text-medium-emphasis mb-0 sg-foot__hint">
        {{ saveBlockedReason }}
      </p>
      <span v-else />
      <div class="d-flex ga-3 sg-foot__actions">
        <v-btn variant="text" class="text-none" :to="backTo">Cancel</v-btn>
        <v-btn
          color="primary"
          variant="flat"
          class="text-none"
          prepend-icon="check"
          :disabled="!canSave"
          :loading="saving"
          @click="save"
        >
          {{ editing ? 'Save changes' : 'Create segment' }}
        </v-btn>
      </div>
    </div>

    <!-- Build with AI -->
    <MpDrawerWrapper v-model="aiOpen" title="Build with AI" size="lg">
      <p class="text-body-2 text-medium-emphasis">
        Describe the contacts you want in plain English and we'll turn it into a rule.
        This currently supports a limited set of records.
      </p>

      <MpFormSection title="Describe the rule" :heading-level="3" />
      <MpFormGrid :cols="1">
        <v-textarea
          v-model="aiPrompt"
          label="Segment rule *"
          rows="3"
          counter="1000"
          maxlength="1000"
          placeholder="Subscribers who have not purchased in the last 30 days"
        />
        <MpFormField label="Or start from an example">
          <template #default="{ labelId }">
            <div :aria-labelledby="labelId" class="d-flex flex-column ga-1">
              <v-btn
                v-for="p in AI_PROMPTS"
                :key="p"
                variant="text"
                size="small"
                class="text-none justify-start"
                @click="aiPrompt = p"
              >
                {{ p }}
              </v-btn>
            </div>
          </template>
        </MpFormField>
      </MpFormGrid>

      <MpFormSection title="Preview" :heading-level="3" />
      <!-- The source's preview spins indefinitely with no result, error or
           timeout. Every state here resolves. -->
      <div ref="aiResult" class="sg-ai-result">
        <div v-if="aiState === 'loading'" class="d-flex flex-column ga-2">
          <v-skeleton-loader type="text" />
          <v-skeleton-loader type="text" />
        </div>
        <MpAlert v-else-if="aiState === 'error'" tone="error">
          We couldn't turn that description into a rule. Name an activity and a time,
          such as “opened at least 3 emails in the last 30 days”.
        </MpAlert>
        <div v-else-if="aiState === 'ready'" class="d-flex flex-column ga-2">
          <p v-if="aiPreview.length > 1" class="text-body-2 text-medium-emphasis mb-0">
            Contacts who match {{ aiRule?.connector === 'OR' ? 'any' : 'all' }} of these:
          </p>
          <ul class="sg-ai-preview">
            <li v-for="line in aiPreview" :key="line" class="text-body-2">{{ line }}</li>
          </ul>
          <MpAlert v-if="aiUnused.length" tone="warning">
            Not used: {{ aiUnused.join(', ') }}
          </MpAlert>
        </div>
        <p v-else class="text-body-2 text-medium-emphasis mb-0">
          Describe a rule above, then choose Preview.
        </p>
      </div>

      <template #footer>
        <v-btn variant="text" class="text-none" @click="aiOpen = false">Cancel</v-btn>
        <v-btn
          variant="tonal"
          class="text-none"
          :disabled="aiPrompt.trim() === ''"
          :loading="aiState === 'loading'"
          @click="previewWithAi"
        >
          Preview
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          class="text-none"
          :disabled="aiState !== 'ready'"
          @click="applyAiRule"
        >
          Add as rule
        </v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      v-model="confirmLeave"
      danger
      :title="leaveTitle"
      :message="leaveMessage"
      :confirm-label="leaveConfirmLabel"
      @confirm="discardAndLeave"
    />
  </div>
</template>

<style scoped lang="scss">
.sg-body {
  width: 100%;
  /* Wider than the 880px form measure — a criterion row carries up to four
     controls side by side. */
  max-width: var(--mp-component-wizard-measure-lg);
}

/* GAP: no MpFormPage shell exists, so the sticky head/foot rules are copied from
   CreateContact.vue — see docs/rebuild/GAPS.md §5. */
.page-head {
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.page-head :deep(.mp-page-header) {
  margin-bottom: 0;
}

.page-foot {
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.sg-criterion {
  background: rgb(var(--v-theme-background));
}

.sg-ai-result {
  /* Air under it when it is scrolled into view above the drawer's footer. */
  scroll-margin-block-end: var(--mp-component-dialog-padding);
}

.sg-ai-preview {
  margin: 0;
  padding-inline-start: var(--mp-space-20);
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-4);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .sg-foot {
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .sg-foot__hint {
    flex: 1 0 100%;
  }

  .sg-foot__actions {
    flex: 0 0 auto;
  }
}
</style>
