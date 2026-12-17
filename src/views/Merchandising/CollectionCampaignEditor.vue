<script setup lang="ts">
// One collection campaign: its name and dates, and its scheduled rules on three tabs (pinning,
// merchandising rules, promo cards). A rule is added and edited in a drawer and runs inside the
// campaign's dates. The rules behind it are src/merchandising/campaigns.ts.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSplitButton from '@/components/MpSplitButton.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useToast } from '@/composables/useToast'
import {
  bookedCollections, campaignProblems, campaignStatus, isExpired, rangeLabel, ruleFitsCampaign, ruleStatus,
  type CampaignRuleKind,
} from '@/merchandising/campaigns'
import { isoDay, useMerchandisingStore, type CollectionCampaignRule } from '@/stores/useMerchandising'

const route = useRoute()
const router = useRouter()
const store = useMerchandisingStore()
const toast = useToast()
const today = isoDay()

const listRoute = computed(() => ({ name: 'MerchandisingChannelCampaigns', params: { accountId: route.params.accountId, channelId: route.params.channelId } }))
const campaign = computed(() => store.getCampaign(String(route.params.campaignId)))
const expired = computed(() => !!campaign.value && isExpired(campaign.value, today))

/* — Details — */
const form = ref({ name: '', start: '', end: '' })
watch(campaign, (c) => { if (c) form.value = { name: c.name, start: c.start, end: c.end } }, { immediate: true })
const dirty = computed(() => !!campaign.value && (form.value.name !== campaign.value.name || form.value.start !== campaign.value.start || form.value.end !== campaign.value.end))
const problems = computed(() => campaignProblems(form.value, campaign.value?.rules ?? [], today))
const canSave = computed(() => dirty.value && !problems.value.name && !problems.value.dates)

function save() {
  if (!campaign.value || !canSave.value) return
  store.saveCampaign(campaign.value.id, form.value)
  toast.success('Campaign updated')
}

const confirmDeleteCampaign = ref(false)
function deleteCampaign() {
  if (!campaign.value) return
  store.deleteCampaign(campaign.value.id)
  toast.success('Campaign deleted')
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
const shownRules = computed(() => rulesOf(activeTab.value).map((rule) => ({ ...rule, status: ruleStatus(rule, today) })))
const kindOf = (key: string) => KINDS.find((kind) => kind.key === key) ?? KINDS[0]!

const collectionName = (id: string) => store.collectionList.find((c) => c.id === id)?.name ?? id
const collectionsLabel = (ids: string[]) => ids.map(collectionName).join(' · ')

const headers = computed(() => [
  { title: activeTab.value === 'pinning' ? 'Collection' : activeTab.value === 'promo' ? 'Promo card' : 'Rule', key: 'name', sortable: false },
  ...(activeTab.value === 'pinning' ? [] : [{ title: 'Collections', key: 'collections', sortable: false }]),
  { title: 'Status', key: 'status', sortable: false, width: 130 },
  { title: 'Scheduled', key: 'scheduled', sortable: false },
  ...(activeTab.value === 'pinning' ? [{ title: 'Pinned products', key: 'pinned', sortable: false, align: 'end' as const, width: 150 }] : []),
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, align: 'end' as const, sortable: false, width: 64 },
])

/* — Rule drawer — */
const drawer = ref(false)
const tried = ref(false)
const rule = ref<CollectionCampaignRule>(blankRule('pinning'))
const editing = ref(false)

function blankRule(kind: CampaignRuleKind): CollectionCampaignRule {
  return { id: `rule${Date.now()}`, kind, name: '', collectionIds: [], start: campaign.value?.start ?? '', end: campaign.value?.end ?? '', active: true, ...(kind === 'pinning' ? { pinnedProductIds: [] } : {}) }
}

function addRule(kind: string) {
  activeTab.value = kind
  rule.value = blankRule(kind as CampaignRuleKind)
  editing.value = false
  tried.value = false
  drawer.value = true
}

function editRule(row: CollectionCampaignRule) {
  rule.value = { ...row, collectionIds: [...row.collectionIds], ...(row.pinnedProductIds ? { pinnedProductIds: [...row.pinnedProductIds] } : {}) }
  editing.value = true
  tried.value = false
  drawer.value = true
}

/** Collections another rule of this kind already holds on the chosen days. */
const booked = computed(() => (campaign.value ? bookedCollections(campaign.value, rule.value.kind, rule.value.start, rule.value.end, rule.value.id) : []))
const collectionOptions = computed(() => store.collectionList.map((c) => ({ title: c.name, value: c.id, props: { disabled: booked.value.includes(c.id), subtitle: booked.value.includes(c.id) ? 'Taken by another rule on these dates' : undefined } })))
const productOptions = computed(() => store.merchProductList.map((p) => ({ title: p.title, value: p.id })))
const pinCollection = computed<string | null>({
  get: () => rule.value.collectionIds[0] ?? null,
  set: (id) => { rule.value.collectionIds = id ? [id] : [] },
})

const ruleProblems = computed(() => ({
  name: rule.value.kind !== 'pinning' && !rule.value.name.trim() ? 'Give it a title' : undefined,
  collections: !rule.value.collectionIds.length ? (rule.value.kind === 'pinning' ? 'Choose a collection' : 'Choose at least one collection') : undefined,
  pinned: rule.value.kind === 'pinning' && !rule.value.pinnedProductIds?.length ? 'Pin at least one product' : undefined,
  dates: campaign.value && !ruleFitsCampaign(rule.value, campaign.value) ? `Choose dates inside the campaign (${rangeLabel(campaign.value.start, campaign.value.end)})` : undefined,
}))

function saveRule() {
  tried.value = true
  if (!campaign.value || Object.values(ruleProblems.value).some(Boolean)) return
  // A pinning rule is named by its collection.
  const name = rule.value.kind === 'pinning' ? collectionName(rule.value.collectionIds[0]!) : rule.value.name.trim()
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
  <v-card v-if="!campaign" flat border rounded="lg">
    <MpEmptyState icon="calendar-x" title="Campaign not found" description="It may have been deleted, or it belongs to another sales channel." action-label="All campaigns" action-icon="arrow-left" :heading-level="1" @action="router.push(listRoute)" />
  </v-card>

  <div v-else class="d-flex flex-column gap-5">
    <MpPageHeader :title="campaign.name" :subtitle="rangeLabel(campaign.start, campaign.end)" :back-to="listRoute">
      <template #title-append>
        <MpStatusChip :status="campaignStatus(campaign, today)" type="campaign" size="md" />
      </template>
      <template #actions>
        <v-btn variant="outlined" class="text-none" prepend-icon="trash-2" @click="confirmDeleteCampaign = true">Delete</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!canSave" @click="save">Save</v-btn>
      </template>
    </MpPageHeader>

    <MpAlert v-if="expired" tone="warning" title="This campaign has expired">
      Its rules no longer run and can't be changed. Move the end date into the future and save to use it again.
    </MpAlert>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.name" label="Campaign name *" class="mp-form-grid__full" :error-messages="dirty ? problems.name : undefined" />
        <v-text-field v-model="form.start" type="date" label="Start date *" />
        <v-text-field
          v-model="form.end"
          type="date"
          label="End date *"
          :min="form.start || undefined"
          :error-messages="dirty ? problems.dates : undefined"
          hint="Runs from 00:00 on the start date to 23:59 on the end date."
          persistent-hint
        />
      </MpFormGrid>
    </v-card>

    <div class="d-flex flex-wrap align-center justify-space-between ga-3">
      <MpFilterTabs v-model="activeTab" :tabs="tabs" aria-label="Campaign rules by type" />
      <MpSplitButton
        label="Add rule"
        icon="plus"
        :disabled="expired"
        :items="KINDS.map((kind) => ({ key: kind.key, title: kind.title, icon: kind.icon }))"
        @select="addRule"
      />
    </div>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <v-data-table :headers="headers" :items="shownRules" item-value="id" density="comfortable" :items-per-page="-1" hide-default-footer>
        <template #item.name="{ item }">
          <span class="text-body-2 font-weight-medium">{{ item.name }}</span>
        </template>
        <template #item.collections="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ collectionsLabel(item.collectionIds) }}</span>
        </template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="campaign" size="sm" />
        </template>
        <template #item.scheduled="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ rangeLabel(item.start, item.end) }}</span>
        </template>
        <template #item.pinned="{ item }">
          <span class="text-body-2">{{ item.pinnedProductIds?.length ?? 0 }}</span>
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
            :action-label="expired ? undefined : `Add ${kindOf(activeTab).title.toLowerCase()}`"
            action-icon="plus"
            @action="addRule(activeTab)"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpDrawerWrapper v-model="drawer" :title="`${editing ? 'Edit' : 'Add'} ${kindOf(rule.kind).title.toLowerCase()}`" :subtitle="`Campaign dates: ${rangeLabel(campaign.start, campaign.end)}`">
      <MpFormGrid :cols="2">
        <v-text-field
          v-if="rule.kind !== 'pinning'"
          v-model="rule.name"
          :label="rule.kind === 'promo' ? 'Promo card title *' : 'Rule title *'"
          class="mp-form-grid__full"
          :error-messages="tried ? ruleProblems.name : undefined"
        />
        <v-select
          v-if="rule.kind === 'pinning'"
          v-model="pinCollection"
          :items="collectionOptions"
          label="Collection *"
          class="mp-form-grid__full"
          :error-messages="tried ? ruleProblems.collections : undefined"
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
          :error-messages="tried ? ruleProblems.collections : undefined"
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
          :error-messages="tried ? ruleProblems.pinned : undefined"
        />
        <v-text-field v-model="rule.start" type="date" label="Start date *" :min="campaign.start" :max="campaign.end" />
        <v-text-field v-model="rule.end" type="date" label="End date *" :min="rule.start || campaign.start" :max="campaign.end" :error-messages="tried ? ruleProblems.dates : undefined" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="drawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="saveRule">{{ editing ? 'Save' : 'Add rule' }}</v-btn>
      </template>
    </MpDrawerWrapper>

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
  </div>
</template>
