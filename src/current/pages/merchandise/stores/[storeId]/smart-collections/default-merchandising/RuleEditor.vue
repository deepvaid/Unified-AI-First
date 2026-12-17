<script setup lang="ts">
// The merchandising rule editor — live …/default-merchandising/merch-rule/create and
// merch-rule/:ruleId/edit (docs/current-app/specs/merchandising-unified.md). Live's parts: Rule Name,
// Cancel and Save, Select Collections with its ⓘ, Advanced Settings (Popularity Weight), Add
// Condition, the conditions table and the Preview panel. Live's store has no collections, so how a
// condition looks while it is edited was not seen: it is a form above the table (Action, strength,
// Field, Values, Done), and the preview's product cards are the design system's; the wording is the app's own. The trail's last level is
// the page's title (live's page has none). Saving keeps the rule for the visit.
//
// The same editor in two more places: under Search (`scope="search"`) the rule applies to search
// queries, typed as chips where the collections are chosen, and the preview picks one of them; in a
// Collection Campaign (`campaign`) the rule has its own dates inside the campaign's, and a collection
// another merchandising rule of the campaign holds on those days can't be chosen.
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import CurPage from '../../../../../../kit/CurPage.vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import MerchProductCard from '@/components/merchandising/MerchProductCard.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpExpandableList from '@/components/MpExpandableList.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useToast } from '@/composables/useToast'
import { bookedCollections, isExpired } from '@/merchandising/campaigns'
import InfoTip from '../../../InfoTip.vue'
import { CAMPAIGN_TODAY, scheduleProblem, type StoreCampaign } from '../../../campaignData'
import {
  CONDITION_ACTIONS, CONDITION_FIELDS, PROMOTE_LEVELS, blankCondition, collectionName, fieldValues, newId, previewProducts, productsFor, rankProducts, useMerchPage,
  type Condition, type RuleScope,
} from '../../../merch'
import RuleSchedule from '../campaigns/RuleSchedule.vue'

const props = withDefaults(defineProps<{
  /** The rule being edited; none when a rule is being created. */
  ruleId?: string
  /** What the rule applies to: collections, or under Search search queries. */
  scope?: RuleScope
  /** The campaign the rule belongs to, when it is a Collection Campaign's. */
  campaign?: StoreCampaign
}>(), { scope: 'collections' })

const { merch, trail, at, rulesAt, searchRulesAt } = useMerchPage()
const router = useRouter()
const { success } = useToast()

const forSearch = props.scope === 'search'
const campaign = props.campaign
const campaignsAt = at('smart-collections/campaigns')
/** The list the rule is in, and its Merchandising Rules tab, where Save goes back to. */
const listAt = campaign ? `${campaignsAt}/${campaign.id}/edit` : forSearch ? searchRulesAt : rulesAt
const back = `${listAt}?tab=merchandising`
/** Where Cancel goes: Default Merchandising as it opens, a campaign on the tab the rule is in. */
const cancelAt = campaign ? back : listAt
const backLabel = campaign ? 'Edit Campaign' : 'Default Merchandising'
const crumbs = (last: string) => (campaign
  ? trail('Smart Collections', ['Collection Campaigns', campaignsAt], [backLabel, back], last)
  : trail(forSearch ? 'Search' : 'Smart Collections', [backLabel, back], last))

// The rule, where its kind is kept.
const campaignRule = campaign?.rules.find((r) => r.kind === 'merchandising' && r.id === props.ruleId)
const searchRule = forSearch ? merch.searchRules.find((r) => r.id === props.ruleId) : undefined
const merchRule = campaign || forSearch ? undefined : merch.rules.find((r) => r.id === props.ruleId)
const rule = campaignRule ?? searchRule ?? merchRule
const missing = !!props.ruleId && !rule
/** An expired campaign's rules can't be edited until its dates are extended. */
const locked = !!campaign && isExpired(campaign, CAMPAIGN_TODAY)

const name = ref(rule?.name ?? '')
/** What the rule applies to: collection ids, or under Search the queries themselves. */
const targets = ref<string[]>([...(searchRule?.queries ?? campaignRule?.collectionIds ?? merchRule?.collectionIds ?? [])])
const start = ref(campaignRule?.start ?? campaign?.start ?? '')
const end = ref(campaignRule?.end ?? campaign?.end ?? '')
const weight = ref(rule?.weight ?? 2)
const conditions = ref<Condition[]>((rule?.conditions ?? []).map((c) => ({ ...c, values: [...c.values] })))
const state = () => JSON.stringify([name.value, targets.value, start.value, end.value, weight.value, conditions.value])
const saved = state()
const dirty = computed(() => state() !== saved)

// Lists for the selects, as plain arrays.
const ACTIONS: string[] = [...CONDITION_ACTIONS]
const LEVELS: string[] = [...PROMOTE_LEVELS]
const FIELDS: string[] = [...CONDITION_FIELDS]
const WEIGHTS: Record<number, string> = { 0: '0', 1: '0.5x', 2: '1x', 3: '50x', 4: '100x' }

/**
 * Collections that can't be chosen. A collection has one merchandising rule; in a campaign, one on
 * any day, so another rule's collection is free again outside that rule's dates.
 */
const taken = computed(() => (campaign
  ? bookedCollections(campaign, 'merchandising', start.value, end.value, rule?.id)
  : merch.rules.filter((r) => r.id !== rule?.id).flatMap((r) => r.collectionIds)))
const collections = computed(() => merch.collections.map((c) => ({ title: c.name, value: c.id, props: { disabled: taken.value.includes(c.id) } })))
/** A chosen collection another rule took once the dates moved. */
const clash = computed(() => !forSearch && targets.value.some((id) => taken.value.includes(id)))
const takenText = campaign
  ? 'Some collections are unavailable because they are fully booked during the campaign timeframe by existing scheduled merchandising rules.'
  : 'Some collections are unavailable because rules are already applied to them.'
const scheduleError = computed(() => (campaign ? scheduleProblem(start.value, end.value, campaign) : ''))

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

// Preview: one of the rule's collections (under Search, one of its queries), as the conditions leave it.
const previewId = ref<string | null>(null)
const wide = ref(false)
watch(targets, (ids) => { if (previewId.value && !ids.includes(previewId.value)) previewId.value = null })
const previewChoices = computed(() => targets.value.map((id) => ({ title: forSearch ? id : collectionName(merch, id), value: id })))
const preview = computed(() => {
  if (!previewId.value) return []
  return forSearch ? rankProducts(productsFor(merch, previewId.value), conditions.value) : previewProducts(merch, previewId.value, conditions.value)
})

const canSave = computed(() =>
  dirty.value && !!name.value.trim() && targets.value.length > 0 && conditions.value.length > 0 && !editing.value && !clash.value && !scheduleError.value && !locked)
const leaving = ref(false)
const cancel = () => (dirty.value ? (leaving.value = true) : router.push(cancelAt))
function save() {
  const values = { name: name.value.trim(), weight: weight.value, conditions: conditions.value }
  const applied = [...targets.value]
  if (campaign) {
    const scheduled = { ...values, collectionIds: applied, start: start.value, end: end.value }
    if (campaignRule) Object.assign(campaignRule, scheduled)
    else campaign.rules.push({ id: newId('campaign-rule'), kind: 'merchandising', active: true, pinned: [], ...scheduled })
  } else if (forSearch) {
    if (searchRule) Object.assign(searchRule, { ...values, queries: applied })
    else merch.searchRules.push({ id: newId('search-rule'), active: true, ...values, queries: applied })
  } else if (merchRule) Object.assign(merchRule, { ...values, collectionIds: applied })
  else merch.rules.push({ id: newId('rule'), active: true, ...values, collectionIds: applied })
  success(rule ? 'Merchandising rule successfully updated' : 'Merchandising rule successfully created')
  router.push(back)
}
</script>

<template>
  <MpErrorState v-if="missing" icon="sliders-horizontal" title="Not Found" description="The page you are trying to access doesn’t exist or has been moved." :action-label="backLabel" @action="router.push(cancelAt)" />
  <CurPage v-else :title="rule ? 'Edit Merchandising Rule' : 'Create Merchandising Rule'" :breadcrumb="crumbs(rule ? 'Edit Merchandising Rule' : 'Create Merchandising Rule')">
    <template #actions>
      <v-btn variant="text" @click="cancel">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!canSave" @click="save">Save</v-btn>
    </template>

    <MpAlert v-if="locked" tone="warning" live="off">
      Currently we don't allow editing rules for a campaign that has expired. Please extend the schedule and save the campaign to edit rules.
    </MpAlert>

    <v-row>
      <v-col v-show="!wide" cols="12" lg="7" class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <MpFormGrid>
            <v-text-field v-model="name" label="Rule Name *" />
            <!-- Under Search the rule applies to queries: each is typed and kept as a chip. -->
            <v-combobox v-if="forSearch" v-model="targets" label="Queries *" placeholder="Type a query" multiple chips closable-chips />
            <v-select v-else v-model="targets" :items="collections" label="Select Collections *" multiple chips closable-chips :error-messages="clash ? takenText : ''">
              <template #append-inner><InfoTip :text="takenText" about="Select Collections" /></template>
            </v-select>
          </MpFormGrid>
          <div class="d-flex align-center justify-end ga-2">
            <v-tooltip text="Advanced Settings" location="top">
              <template #activator="{ props: tip }">
                <v-btn v-bind="tip" icon="settings" variant="text" aria-label="Advanced Settings" :aria-expanded="advanced" @click="advanced = !advanced" />
              </template>
            </v-tooltip>
            <v-btn variant="outlined" prepend-icon="plus" :disabled="!targets.length || !!editing" @click="add">Add Condition</v-btn>
          </div>
        </v-card>

        <RuleSchedule v-if="campaign" v-model:start="start" v-model:end="end" :campaign="campaign" :disabled="locked" />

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
          <v-select v-model="previewId" :items="previewChoices" class="flex-grow-0" :placeholder="forSearch ? 'Select Query' : 'Select Collection'" :aria-label="forSearch ? 'Select Query' : 'Select Collection'" hide-details no-data-text="No data available" />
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
            :description="`We couldn’t find any results matching the selected ${forSearch ? 'query' : 'collection'}. Try creating or removing conditions to find similar results.`"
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
      @confirm="router.push(cancelAt)"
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
