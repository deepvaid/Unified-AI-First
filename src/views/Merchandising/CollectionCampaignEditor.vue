<script setup lang="ts">
// One collection campaign, laid out as the new Merchandising UI's: "Create a new campaign" asks for
// its name and dates only (address `…/campaigns/new`) and, once saved, opens the campaign for its
// rules; an existing campaign shows the same details over its scheduled rules on three tabs
// (pinning, merchandising rules, promo cards). A rule is added and edited in a drawer and runs
// inside the campaign's dates. The rules behind it are src/merchandising/campaigns.ts.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { limitOf, limitSentence } from '@/plg/merchandising'
import { useMerchLinks } from '@/composables/useMerchLinks'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSplitButton from '@/components/MpSplitButton.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useMerchPackage } from '@/composables/useMerchPackage'
import { useToast } from '@/composables/useToast'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useDrawerGuard } from '@/composables/useDrawerGuard'
import {
  bookedCollections, campaignProblems, campaignStatus, dayLabel, isExpired, ruleFitsCampaign, ruleSpan as spanOf, ruleStatus, runsLabel, spanLabel, timeZoneLabel,
  type CampaignRuleKind, type CampaignSpan,
} from '@/merchandising/campaigns'
import { PIN_ISSUE_TEXT } from '@/merchandising/pinHealth'
import { isoDay, useMerchandisingStore, type CollectionCampaignRule } from '@/stores/useMerchandising'
import { usePlgStore } from '@/stores/usePlg'
import { useCurrentMinute } from '@/composables/useCurrentMinute'
import CampaignDateRange from './CampaignDateRange.vue'
import MerchNotUsedNote from './MerchNotUsedNote.vue'

const route = useRoute()
const links = useMerchLinks()
const router = useRouter()
const store = useMerchandisingStore()
const toast = useToast()
const today = isoDay()
const now = useCurrentMinute()

const listRoute = computed(() => (links.to('MerchandisingChannelCampaigns')))
const isNew = computed(() => route.params.campaignId === 'new')
const campaign = computed(() => (isNew.value ? undefined : store.getCampaign(String(route.params.campaignId))))
const expired = computed(() => !!campaign.value && isExpired(campaign.value, now.value))

// A campaign made in a free trial ends with it.
const lastDay = computed(() => (limitOf(store.planFor(links.channelId.value), 'campaigns') === -1 ? undefined : isoDay(new Date(usePlgStore().active.trialEndsAt))))

/* — Details — */
const form = ref<{ name: string } & CampaignSpan>({ name: '', start: '', end: '' })
watch(campaign, (c) => { if (c) form.value = { name: c.name, start: c.start, end: c.end, startTime: c.startTime, endTime: c.endTime } }, { immediate: true })
const span = computed<CampaignSpan>({
  get: () => form.value,
  set: (value) => { form.value = { ...form.value, ...value } },
})
const saved = computed(() => campaign.value ?? { name: '', start: '', end: '', startTime: undefined, endTime: undefined })
const dirty = computed(() => (['name', 'start', 'end', 'startTime', 'endTime'] as const).some((key) => (form.value[key] ?? '') !== (saved.value[key] ?? '')))
const problems = computed(() => campaignProblems(form.value, campaign.value?.rules ?? [], today))
const canSave = computed(() => dirty.value && !problems.value.name && !problems.value.dates)
// A new campaign's messages wait for a first try at saving; an edited one's show as it is edited.
const tried = ref(false)
const showProblems = computed(() => (isNew.value ? tried.value : dirty.value))

function save() {
  if (isNew.value) {
    tried.value = true
    if (problems.value.name || problems.value.dates) return
    const created = store.createCampaign(form.value)
    if (!created) {
      toast.error(limitSentence('campaigns'))
      return
    }
    toast.success('Campaign created. Add its rules next.')
    allowNextLeave()
    router.replace(links.to('MerchandisingChannelCampaignEdit', { campaignId: created.id }))
    return
  }
  if (!campaign.value || !canSave.value) return
  store.saveCampaign(campaign.value.id, form.value)
  form.value.name = campaign.value.name
  toast.success('Campaign updated')
}

const { confirmLeave, allowNextLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } =
  // Gone since (deleted in another tab): nothing left to lose, and the question is not on that page.
  useDirtyLeaveGuard(computed(() => (isNew.value || !!campaign.value) && (dirty.value || ruleDirty.value)), { beforeUnload: true })

const confirmDeleteCampaign = ref(false)
function deleteCampaign() {
  if (!campaign.value) return
  store.deleteCampaign(campaign.value.id)
  toast.success('Campaign deleted')
  allowNextLeave()
  router.push(listRoute.value)
}

/* — Rules — */
const KINDS: { key: CampaignRuleKind; label: string; title: string; icon: string }[] = [
  { key: 'pinning', label: 'Pinning', title: 'Pinning rule', icon: 'pin' },
  { key: 'merchandising', label: 'Merchandising rules', title: 'Merchandising rule', icon: 'sliders-horizontal' },
  { key: 'promo', label: 'Promo cards', title: 'Promo card', icon: 'tags' },
]
const activeTab = ref<string>('pinning')
const rulesOf = (kind: string) => campaign.value?.rules.filter((rule) => rule.kind === kind) ?? []
const tabs = computed(() => KINDS.map((kind) => ({ label: kind.label, key: kind.key, count: rulesOf(kind.key).length })))
const shownRules = computed(() => {
  const c = campaign.value
  return c ? rulesOf(activeTab.value).map((rule) => ({ ...rule, ...spanOf(rule, c), status: ruleStatus(rule, c, now.value) })) : []
})
const kindOf = (key: string) => KINDS.find((kind) => kind.key === key) ?? KINDS[0]!

const collectionsLabel = (ids: string[]) => ids.map(store.collectionName).join(' · ')

const headers = computed(() => [
  { title: activeTab.value === 'pinning' ? 'Collection' : activeTab.value === 'promo' ? 'Promo card' : 'Rule', key: 'name', sortable: false },
  ...(activeTab.value === 'pinning' ? [] : [{ title: 'Collections', key: 'collections', sortable: false, hideBelow: 'sm' as const }]),
  { title: 'Status', key: 'status', sortable: false, width: 130 },
  { title: 'Scheduled', key: 'scheduled', sortable: false, minWidth: '200px', hideBelow: 'sm' as const },
  ...(activeTab.value === 'pinning' ? [{ title: 'Pinned products', key: 'pinned', sortable: false, align: 'end' as const, width: 150, hideBelow: 'sm' as const }] : []),
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, align: 'end' as const, sortable: false, width: 64 },
])
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

/* — Rule drawer — */
const drawer = ref(false)
const ruleTried = ref(false)
const rule = ref<CollectionCampaignRule>(blankRule('pinning'))
const editing = ref(false)
const { dirty: ruleDirty, confirmDiscard: confirmDiscardRule, requestClose: requestRuleClose, discard: discardRule } = useDrawerGuard(drawer, () => rule.value)

function blankRule(kind: CampaignRuleKind): CollectionCampaignRule {
  return { id: `rule${Date.now()}`, kind, name: '', collectionIds: [], start: campaign.value?.start ?? '', end: campaign.value?.end ?? '', startTime: campaign.value?.startTime, endTime: campaign.value?.endTime, active: true, ...(kind === 'pinning' ? { pinnedProductIds: [] } : {}) }
}

const { plansFor } = useMerchPackage()
/** A kind the trial's campaign has all its rules of, for the Add rule menu and its tab. */
const ruleLimit = (kind: CampaignRuleKind): { disabled?: true; subtitle?: string } =>
  (!campaign.value || store.campaignRoom(campaign.value, kind) ? {} : { disabled: true, subtitle: limitSentence(kind === 'promo' ? 'campaign_promos' : 'campaign_rules') })

function addRule(kind: string) {
  activeTab.value = kind
  rule.value = blankRule(kind as CampaignRuleKind)
  editing.value = false
  ruleTried.value = false
  drawer.value = true
}

function editRule(row: CollectionCampaignRule) {
  rule.value = { ...row, collectionIds: [...row.collectionIds], ...(row.pinnedProductIds ? { pinnedProductIds: [...row.pinnedProductIds] } : {}) }
  editing.value = true
  ruleTried.value = false
  drawer.value = true
}

/** How many of a pinning rule's products no longer work as a pin. */
function pinsToCheck(item: CollectionCampaignRule & { status: string }): number {
  if (links.liveOnly || !item.pinnedProductIds?.length || expired.value || item.status === 'Expired') return 0
  const holds = store.idsHeldBy(item.collectionIds[0] ?? '')
  return item.pinnedProductIds.filter((id) => store.pinIssue(id, holds)).length
}

/** Collections another rule of this kind already holds on the chosen days. */
const booked = computed(() => (campaign.value ? bookedCollections(campaign.value, rule.value.kind, rule.value.start, rule.value.end, rule.value.id) : []))
const collectionOptions = computed(() => store.collectionChoices(rule.value.collectionIds).map((c) => ({ ...c, props: { disabled: booked.value.includes(c.value), subtitle: booked.value.includes(c.value) ? 'Taken by another rule on these dates' : undefined } })))
/** What the rule's collection holds, with anything pinned already. */
const productOptions = computed(() => {
  const collectionId = rule.value.collectionIds[0] ?? ''
  const held = new Set(store.collectionProducts(collectionId).map((p) => p.id))
  const pinned = rule.value.pinnedProductIds ?? []
  const listed = store.merchProductList.filter((p) => held.has(p.id) || pinned.includes(p.id))
  // A pinned product that is gone or not in search has no row of its own: its name, and why it does not work.
  const gone = pinned.filter((id) => !listed.some((p) => p.id === id)).map((id) => ({ id, title: store.merchProduct(id)?.title ?? 'A deleted product' }))
  const holds = store.idsHeldBy(collectionId)
  return [...gone, ...listed].map(({ id, title }) => {
    const issue = !links.liveOnly && collectionId && pinned.includes(id) ? store.pinIssue(id, holds) : null
    return { title, value: id, props: { subtitle: issue ? PIN_ISSUE_TEXT[issue] : undefined } }
  })
})
const ruleSpan = computed<CampaignSpan>({
  get: () => rule.value,
  set: (value) => { rule.value = { ...rule.value, ...value } },
})
const pinCollection = computed<string | null>({
  get: () => rule.value.collectionIds[0] ?? null,
  set: (id) => { rule.value.collectionIds = id ? [id] : [] },
})

const ruleProblems = computed(() => ({
  name: rule.value.kind !== 'pinning' && !rule.value.name.trim() ? 'Give it a title' : undefined,
  collections: !rule.value.collectionIds.length ? (rule.value.kind === 'pinning' ? 'Choose a collection' : 'Choose at least one collection') : undefined,
  pinned: rule.value.kind === 'pinning' && !rule.value.pinnedProductIds?.length ? 'Pin at least one product' : undefined,
  dates: campaign.value && !ruleFitsCampaign(rule.value, campaign.value) ? `Choose dates inside the campaign (${spanLabel(campaign.value)})` : undefined,
}))

function saveRule() {
  ruleTried.value = true
  if (!campaign.value || Object.values(ruleProblems.value).some(Boolean)) return
  // A pinning rule is named by its collection.
  const name = rule.value.kind === 'pinning' ? store.collectionName(rule.value.collectionIds[0]!) : rule.value.name.trim()
  store.saveCampaignRule(campaign.value.id, { ...rule.value, name })
  drawer.value = false
  toast.success(`${kindOf(rule.value.kind).title} ${editing.value ? 'updated' : 'added'}`)
}

const pendingDeleteRule = ref<CollectionCampaignRule | null>(null)
function deleteRule() {
  if (!campaign.value || !pendingDeleteRule.value) return
  store.deleteCampaignRule(campaign.value.id, pendingDeleteRule.value.id)
  toast.success(`${kindOf(pendingDeleteRule.value.kind).title} deleted`)
  pendingDeleteRule.value = null
}
</script>

<template>
  <v-card v-if="!isNew && !campaign" flat border rounded="lg">
    <MpEmptyState emphasis="prominent" illustration="not-found" title="Campaign not found" description="It may have been deleted, or it belongs to another sales channel." action-label="All campaigns" action-icon="arrow-left" :heading-level="1" @action="router.push(listRoute)" />
  </v-card>

  <div v-else class="d-flex flex-column gap-5">
    <MpPageHeader
      :title="campaign ? campaign.name : 'Create a new campaign'"
      :subtitle="campaign ? `Campaign runs: ${runsLabel(campaign)} (${timeZoneLabel()})` : undefined"
      :back-to="listRoute"
    >
      <template v-if="campaign" #title-append>
        <MpStatusChip :status="campaignStatus(campaign, now)" type="campaign" size="md" />
      </template>
      <template #actions>
        <v-btn v-if="campaign" variant="outlined" class="text-none" prepend-icon="trash-2" @click="confirmDeleteCampaign = true">Delete</v-btn>
        <v-btn v-else variant="text" class="text-none" :to="listRoute">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="campaign ? !canSave : false" @click="save">Save</v-btn>
      </template>
    </MpPageHeader>

    <MerchNotUsedNote what="collection campaigns" />
    <MpAlert v-if="isNew" tone="info" icon="rocket" title="Schedule your rules with campaigns" live="off">
      Set up a merchandising campaign to control how products are displayed across your collections. Add campaign details, configure rules for pinning, merchandising or promo cards, and launch to start driving engagement.
      <br>
      <strong>Note:</strong> once you save, the campaign opens and you can start adding rules.
    </MpAlert>
    <MpAlert v-else-if="expired" tone="warning" title="This campaign has expired">
      Its rules no longer run and can't be changed. Move the end date into the future and save to use it again.
    </MpAlert>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpFormSection title="Campaign details" />
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.name" label="Campaign name *" placeholder="e.g. Summer sale" :error-messages="showProblems ? problems.name : undefined" :autofocus="isNew" />
        <CampaignDateRange v-model="span" :min="isNew ? today : undefined" :max="lastDay" :hint="lastDay ? `Your free trial ends on ${dayLabel(lastDay)}, and the campaign with it.` : undefined" :error="showProblems ? problems.dates : undefined" />
      </MpFormGrid>
    </v-card>

    <template v-if="campaign">
    <div class="d-flex flex-wrap align-center justify-space-between ga-3">
      <MpFilterTabs v-model="activeTab" :tabs="tabs" aria-label="Campaign rules by type" />
      <MpSplitButton
        label="Add rule"
        icon="plus"
        :disabled="expired"
        :items="KINDS.map((kind) => ({ key: kind.key, title: kind.title, icon: kind.icon, ...ruleLimit(kind.key) }))"
        @select="addRule"
      />
    </div>

    <MpAlert v-if="ruleLimit(kindOf(activeTab).key).subtitle" tone="warning">
      {{ ruleLimit(kindOf(activeTab).key).subtitle }} This campaign has them all. Delete one to make room, or choose a package to add more.
      <template #actions>
        <v-btn variant="text" size="small" class="text-none" :to="plansFor('collection_campaigns')">See packages</v-btn>
      </template>
    </MpAlert>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <v-data-table :headers="visibleHeaders" :items="shownRules" item-value="id" density="comfortable" :items-per-page="-1" hide-default-footer>
        <template #item.name="{ item }">
          <span class="text-body-2 font-weight-medium" :class="{ 'text-break': !isVisible('scheduled') }">{{ item.name }}</span>
          <!-- What has no room for its own column is said here. -->
          <template v-if="!isVisible('scheduled')">
            <div class="text-caption text-medium-emphasis">{{ activeTab === 'pinning' ? `${item.pinnedProductIds?.length ?? 0} pinned` : collectionsLabel(item.collectionIds) }}</div>
            <div class="text-caption text-medium-emphasis">{{ runsLabel(item) }}</div>
          </template>
        </template>
        <template #item.collections="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ collectionsLabel(item.collectionIds) }}</span>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="campaign" size="sm" />
        </template>
        <template #item.scheduled="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ runsLabel(item) }}</span>
        </template>
        <template #item.pinned="{ item }">
          <span class="text-body-2">{{ item.pinnedProductIds?.length ?? 0 }}</span>
          <div v-if="pinsToCheck(item)" class="rule-check text-caption">{{ pinsToCheck(item) }} {{ pinsToCheck(item) === 1 ? 'needs' : 'need' }} a look</div>
        </template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu :ariaLabel="`${kindOf(item.kind).title} actions`" :item-label="item.name">
            <MpMenuItem icon="pencil" title="Edit" :disabled="expired" @click="editRule(item)" />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="pendingDeleteRule = item" />
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
            :icon="kindOf(activeTab).icon"
            :title="`No ${kindOf(activeTab).label.toLowerCase()} in this campaign yet`"
            description="A rule runs on its collections for the dates you give it, inside the campaign's dates."
            :action-label="expired || ruleLimit(kindOf(activeTab).key).disabled ? undefined : `Add ${kindOf(activeTab).title.toLowerCase()}`"
            action-icon="plus"
            @action="addRule(activeTab)"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpDrawerWrapper v-model="drawer" :title="`${editing ? 'Edit' : 'Add'} ${kindOf(rule.kind).title.toLowerCase()}`" :subtitle="`Campaign dates: ${spanLabel(campaign)}`" :guarded="ruleDirty" @close="requestRuleClose">
      <MpFormGrid :cols="2">
        <v-text-field
          v-if="rule.kind !== 'pinning'"
          v-model="rule.name"
          :label="rule.kind === 'promo' ? 'Promo card title *' : 'Rule title *'"
          class="mp-form-grid__full"
          :error-messages="ruleTried ? ruleProblems.name : undefined"
        />
        <v-select
          v-if="rule.kind === 'pinning'"
          v-model="pinCollection"
          :items="collectionOptions"
          label="Collection *"
          class="mp-form-grid__full"
          :error-messages="ruleTried ? ruleProblems.collections : undefined"
        />
        <v-select
          v-else
          v-model="rule.collectionIds"
          :items="collectionOptions"
          label="Collections *"
          class="mp-form-grid__full"
          multiple
          chips
          closable-chips
          :error-messages="ruleTried ? ruleProblems.collections : undefined"
        />
        <v-autocomplete
          v-if="rule.kind === 'pinning'"
          v-model="rule.pinnedProductIds"
          :items="productOptions"
          label="Pinned products *"
          class="mp-form-grid__full"
          multiple
          chips
          closable-chips
          hint="Shown first in the collection, in this order"
          persistent-hint
          :error-messages="ruleTried ? ruleProblems.pinned : undefined"
        />
        <CampaignDateRange
          v-model="ruleSpan"
          class="mp-form-grid__full"
          :min="campaign.start"
          :max="campaign.end"
          :error="ruleTried ? ruleProblems.dates : undefined"
          hint="A rule can run for any dates inside the campaign's."
        />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="requestRuleClose">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="saveRule">{{ editing ? 'Save' : 'Add rule' }}</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      v-model="confirmDiscardRule"
      danger
      title="Discard rule changes?"
      message="You have unsaved changes. Closing now will discard them."
      confirm-label="Discard changes"
      @confirm="discardRule"
    />
    <MpConfirmDialog
      v-model="confirmDeleteCampaign"
      :title="`Delete “${campaign.name}”?`"
      message="Its scheduled rules are deleted with it. Collections go back to their default merchandising."
      confirm-label="Delete"
      danger
      @confirm="deleteCampaign"
    />
    <MpConfirmDialog
      :model-value="!!pendingDeleteRule"
      :title="`Delete “${pendingDeleteRule?.name ?? ''}”?`"
      message="The rule stops running. The campaign and its other rules stay."
      confirm-label="Delete"
      danger
      @update:model-value="pendingDeleteRule = null"
      @confirm="deleteRule"
    />
    </template>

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

<style scoped>
.rule-check {
  color: var(--warn-ink);
}
</style>
