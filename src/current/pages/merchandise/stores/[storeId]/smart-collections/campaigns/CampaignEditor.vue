<script setup lang="ts">
// A campaign's own page — live …/smart-collections/campaigns/:campaignId/edit
// (docs/current-app/specs/merchandising-unified.md, "Collection Campaigns"). Live's head row: Campaign
// Name, the date range, Delete and Save, and "Campaign runs: …" under it; then the tabs Pinning and
// Merchandising Rules, the search by collection name and Add Rule, over the tab's rules with each
// rule's own status and dates. An expired campaign's rules can't be added to or edited until its
// dates are extended and saved. Changed details are saved before going on to a rule. What stops a
// save and what a status is are src/merchandising/campaigns.ts.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import CurPage from '../../../../../../kit/CurPage.vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpExpandableList from '@/components/MpExpandableList.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useToast } from '@/composables/useToast'
import { campaignProblems, isExpired, ruleStatus } from '@/merchandising/campaigns'
import InfoTip from '../../../InfoTip.vue'
import { CAMPAIGN_TODAY, runsLabel, useStoreCampaigns, type StoreCampaign, type StoreCampaignRule } from '../../../campaignData'
import { collectionName, useMerchPage } from '../../../merch'
import DateRange from './DateRange.vue'
import ScheduleChips from './ScheduleChips.vue'

const props = defineProps<{ campaign: StoreCampaign }>()
const campaign = props.campaign

const { route, store, merch, trail, at } = useMerchPage()
const router = useRouter()
const { success } = useToast()
const campaigns = useStoreCampaigns(store)
const listAt = at('smart-collections/campaigns')
const base = `${listAt}/${campaign.id}`

// ─── The campaign's details ────────────────────────────────────────
const name = ref(campaign.name)
const start = ref(campaign.start)
const end = ref(campaign.end)
const dirty = computed(() => name.value.trim() !== campaign.name || start.value !== campaign.start || end.value !== campaign.end)
const problems = computed<{ name?: string; dates?: string }>(() =>
  (dirty.value ? campaignProblems({ name: name.value, start: start.value, end: end.value }, campaign.rules, CAMPAIGN_TODAY) : {}))
const expired = computed(() => isExpired(campaign, CAMPAIGN_TODAY))

/** Saves the details when nothing stops it; says whether it did. */
function save(): boolean {
  if (problems.value.name || problems.value.dates) return false
  Object.assign(campaign, { name: name.value.trim(), start: start.value, end: end.value })
  name.value = campaign.name
  success('Campaign successfully updated')
  return true
}

const deleting = ref(false)
function removeCampaign() {
  const index = campaigns.findIndex((c) => c.id === campaign.id)
  if (index >= 0) campaigns.splice(index, 1)
  success('Campaign successfully deleted')
  router.push(listAt)
}

// Going on to a rule with changed details: they are saved first.
const pending = ref<string | null>(null)
const go = (to: string) => (dirty.value ? (pending.value = to) : router.push(to))
function saveAndGo() {
  const to = pending.value
  if (to && save()) router.push(to)
}

// ─── Its rules ─────────────────────────────────────────────────────
const TABS = [
  { key: 'pinning', label: 'Pinning' },
  { key: 'merchandising', label: 'Merchandising Rules' },
]
const tab = computed({
  get: () => (route.query.tab === 'merchandising' ? 'merchandising' : 'pinning'),
  set: (key: string) => { router.replace({ query: key === 'merchandising' ? { tab: key } : {} }) },
})

/** The clear button empties the field to null. */
const search = ref<string | null>('')
const names = (rule: StoreCampaignRule) => rule.collectionIds.map((id) => collectionName(merch, id))
const found = (rule: StoreCampaignRule) => {
  const text = (search.value ?? '').trim().toLowerCase()
  return !text || names(rule).some((title) => title.toLowerCase().includes(text))
}
const pins = computed(() => campaign.rules.filter((rule) => rule.kind === 'pinning' && found(rule)))
const rules = computed(() => campaign.rules.filter((rule) => rule.kind === 'merchandising' && found(rule)))

const pinHeaders = [
  { title: 'Collection', key: 'collection', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Scheduled', key: 'scheduled', sortable: false },
  { title: 'Pinned Products', key: 'pinned', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const ruleHeaders = [
  { title: 'Active', key: 'active', sortable: false },
  { title: 'Rule Title', key: 'name', sortable: false },
  { title: 'Collections', key: 'collections', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Scheduled', key: 'scheduled', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const ruleAt = (rule: StoreCampaignRule) => `${base}/${rule.id}/${rule.kind === 'pinning' ? 'edit-pinning' : 'edit-merchandising'}`
/** A rule opens its editor, unless the campaign has expired. */
const open = (rule: StoreCampaignRule) => { if (!expired.value) go(ruleAt(rule)) }
const onRow = (_: Event, { item }: { item: StoreCampaignRule }) => open(item)

const doomed = ref<StoreCampaignRule | null>(null)
function removeRule() {
  const rule = doomed.value
  doomed.value = null
  if (!rule) return
  const index = campaign.rules.findIndex((r) => r.id === rule.id)
  if (index >= 0) campaign.rules.splice(index, 1)
  success(rule.kind === 'pinning' ? 'Pinning rule successfully deleted' : 'Merchandising rule successfully deleted')
}
</script>

<template>
  <CurPage title="Edit Campaign" :breadcrumb="trail('Smart Collections', ['Collection Campaigns', listAt], 'Edit Campaign')">
    <template #actions>
      <v-btn variant="outlined" prepend-icon="trash-2" @click="deleting = true">Delete</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!dirty" @click="save">Save</v-btn>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-3">
      <MpFormGrid :cols="2">
        <v-text-field v-model="name" class="mp-form-grid__full" label="Campaign Name *" :error-messages="problems.name" />
        <DateRange v-model:start="start" v-model:end="end" :error="problems.dates" />
      </MpFormGrid>
      <p v-if="start && end" class="text-body-2 text-medium-emphasis">Campaign runs: {{ runsLabel(start, end) }}.</p>
    </v-card>

    <div class="rule-row">
      <MpFilterTabs v-model="tab" :tabs="TABS" ariaLabel="Rule type" />
      <!-- Promo cards inside a campaign were not seen: the tab is drawn as Default Merchandising's is. -->
      <span class="d-inline-flex align-center ga-2 text-disabled text-body-2 font-weight-medium" aria-disabled="true">
        Promo Cards
        <v-chip size="small" color="success" variant="tonal">Coming soon</v-chip>
      </span>
      <v-spacer />
      <!-- No label and no message line: a search in the tab row, named by its placeholder. -->
      <v-text-field v-model="search" class="rule-search" placeholder="Search rules" aria-label="Search rules" prepend-inner-icon="search" hide-details clearable>
        <template #append-inner><InfoTip text="Type a collection name to find all rules applied to it." about="Search rules" /></template>
      </v-text-field>
      <v-tooltip v-if="expired" text="Campaign expired. Extend the schedule and save the campaign to add rules." location="top" max-width="320">
        <template #activator="{ props: tip }">
          <span v-bind="tip" class="d-inline-flex"><v-btn variant="outlined" disabled>Add Rule</v-btn></span>
        </template>
      </v-tooltip>
      <v-btn v-else variant="outlined" @click="go(`${base}/select-rule-type`)">Add Rule</v-btn>
    </div>

    <MpAlert v-if="expired && campaign.rules.length" tone="warning" live="off">
      Currently we don't allow editing rules for a campaign that has expired. Please extend the schedule and save the campaign to edit rules.
    </MpAlert>

    <CurTable v-if="tab === 'pinning'" :headers="pinHeaders" :items="pins" @click:row="onRow">
      <template #item.collection="{ item }">
        <a v-if="!expired" class="mp-link font-weight-medium" :href="router.resolve(ruleAt(item)).href" @click.prevent.stop="open(item)">{{ item.name }}</a>
        <span v-else class="font-weight-medium">{{ item.name }}</span>
      </template>
      <template #item.status="{ item }"><MpStatusChip :status="ruleStatus(item, CAMPAIGN_TODAY)" type="campaign" size="sm" /></template>
      <template #item.scheduled="{ item }"><ScheduleChips :start="item.start" :end="item.end" /></template>
      <template #item.pinned="{ item }"><v-chip size="small" variant="tonal">{{ item.pinned.length }}</v-chip></template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Pinning rule actions" :itemLabel="item.name">
          <MpMenuItem title="Edit" icon="pencil" :disabled="expired" @click="open(item)" />
          <v-divider class="my-1" />
          <MpMenuItem title="Delete" icon="trash-2" danger @click="doomed = item" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <CurTable v-else :headers="ruleHeaders" :items="rules" @click:row="onRow">
      <template #item.active="{ item }">
        <v-switch v-model="item.active" color="primary" hide-details inset density="compact" :disabled="expired" :aria-label="`${item.name} is active`" @click.stop />
      </template>
      <template #item.name="{ item }">
        <a v-if="!expired" class="mp-link font-weight-medium" :href="router.resolve(ruleAt(item)).href" @click.prevent.stop="open(item)">{{ item.name }}</a>
        <span v-else class="font-weight-medium">{{ item.name }}</span>
      </template>
      <template #item.collections="{ item }"><MpExpandableList :items="names(item)" empty-text="None" /></template>
      <template #item.status="{ item }"><MpStatusChip :status="ruleStatus(item, CAMPAIGN_TODAY)" type="campaign" size="sm" /></template>
      <template #item.scheduled="{ item }"><ScheduleChips :start="item.start" :end="item.end" /></template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Merchandising rule actions" :itemLabel="item.name">
          <MpMenuItem title="Edit" icon="pencil" :disabled="expired" @click="open(item)" />
          <v-divider class="my-1" />
          <MpMenuItem title="Delete" icon="trash-2" danger @click="doomed = item" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <MpConfirmDialog
      :model-value="!!pending"
      title="Unsaved Campaign Changes"
      message="You changed the campaign details. Save them before you continue."
      confirm-label="Save"
      @update:model-value="pending = null"
      @confirm="saveAndGo"
    />
    <!-- The app's own delete prompt, as Default Merchandising asks it. -->
    <MpConfirmDialog
      v-model="deleting"
      title="Are you sure to delete?"
      message="Are you sure you want to delete this? Warning: You cannot undo this action."
      confirm-label="Delete"
      danger
      @confirm="removeCampaign"
    />
    <MpConfirmDialog
      :model-value="!!doomed"
      title="Are you sure to delete?"
      message="Are you sure you want to delete this? Warning: You cannot undo this action."
      confirm-label="Delete"
      danger
      @update:model-value="(shown: boolean) => { if (!shown) doomed = null }"
      @confirm="removeRule"
    />
  </CurPage>
</template>

<style scoped>
/* The tabs and what sits beside them share one row and one centre line, as a page's own tab row does. */
.rule-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
  min-width: 0;
}

.rule-row :deep(.mp-filter-tabs) {
  flex: 0 1 auto;
  min-width: 0;
  margin-bottom: 0 !important;
}

.rule-search {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
  min-width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
