<script setup lang="ts">
// The pinning rule editor — live …/default-merchandising/pinning/create and pinning/:ruleId/edit
// (docs/current-app/specs/merchandising-unified.md). Live's page: "Choose Collection", Cancel and
// Save, the collection select with its ⓘ, the search and sort of the unpinned products, and the
// Pinned and Unpinned columns. Live's store has no products, so the product card is the design
// system's (pin button, position, "Qty: n"); a product is pinned from its pin button or by dragging
// it across, and pinned products are put in order by dragging. Saving keeps the rule for the visit.
//
// The same editor in two more places: under Search (`scope="search"`) the rule is for a search query,
// typed where the collection is chosen, and offers the products the query finds; in a Collection
// Campaign (`campaign`) the rule has its own dates inside the campaign's, and a collection another
// pinning rule of the campaign holds on those days can't be chosen.
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import CurPage from '../../../../../../kit/CurPage.vue'
import MerchProductCard from '@/components/merchandising/MerchProductCard.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import { useToast } from '@/composables/useToast'
import { bookedCollections, isExpired } from '@/merchandising/campaigns'
import InfoTip from '../../../InfoTip.vue'
import { CAMPAIGN_TODAY, scheduleProblem, type StoreCampaign } from '../../../campaignData'
import { PRODUCT_SORTS, collectionName, newId, productsFor, productsOf, sortProducts, useMerchPage, type ProductSort, type RuleScope } from '../../../merch'
import RuleSchedule from '../campaigns/RuleSchedule.vue'

const props = withDefaults(defineProps<{
  /** The rule being edited; none when a rule is being created. */
  ruleId?: string
  /** What the rule applies to: a collection, or under Search a search query. */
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
/** Where Cancel and Save go back to: the list the rule is in. */
const back = campaign ? `${campaignsAt}/${campaign.id}/edit` : forSearch ? searchRulesAt : rulesAt
const backLabel = campaign ? 'Edit Campaign' : 'Default Merchandising'
const crumbs = (last: string) => (campaign
  ? trail('Smart Collections', ['Collection Campaigns', campaignsAt], [backLabel, back], last)
  : trail(forSearch ? 'Search' : 'Smart Collections', [backLabel, back], last))

// The rule, where its kind is kept.
const campaignRule = campaign?.rules.find((r) => r.kind === 'pinning' && r.id === props.ruleId)
const searchRule = forSearch ? merch.searchPinning.find((r) => r.id === props.ruleId) : undefined
const pinRule = campaign || forSearch ? undefined : merch.pinning.find((r) => r.id === props.ruleId)
const rule = campaignRule ?? searchRule ?? pinRule
const missing = !!props.ruleId && !rule
/** An expired campaign's rules can't be edited until its dates are extended. */
const locked = !!campaign && isExpired(campaign, CAMPAIGN_TODAY)

const collectionId = ref(campaignRule?.collectionIds[0] ?? pinRule?.collectionId ?? '')
const query = ref(searchRule?.query ?? '')
const start = ref(campaignRule?.start ?? campaign?.start ?? '')
const end = ref(campaignRule?.end ?? campaign?.end ?? '')
const pinnedIds = ref<string[]>([...(rule?.pinned ?? [])])
const state = () => JSON.stringify([collectionId.value, query.value.trim(), start.value, end.value, pinnedIds.value])
const saved = state()
const dirty = computed(() => state() !== saved)

/**
 * Collections that can't be chosen. A collection has one pinning rule; in a campaign, one pinning
 * rule on any day, so another rule's collection is free again outside that rule's dates.
 */
const taken = computed(() => (campaign
  ? bookedCollections(campaign, 'pinning', start.value, end.value, rule?.id)
  : merch.pinning.filter((r) => r.id !== rule?.id).map((r) => r.collectionId)))
const collections = computed(() => merch.collections.map((c) => ({ title: c.name, value: c.id, props: { disabled: taken.value.includes(c.id) } })))
function choose(id: string) {
  collectionId.value = id
  pinnedIds.value = []
}
/** A query has one pinning rule too. */
const queryTaken = computed(() => forSearch && merch.searchPinning.some((r) => r.id !== rule?.id && r.query.trim().toLowerCase() === query.value.trim().toLowerCase()))
const scheduleError = computed(() => (campaign ? scheduleProblem(start.value, end.value, campaign) : ''))

/** Something to pin from: a chosen collection, or any query (an empty one finds every product). */
const ready = computed(() => forSearch || !!collectionId.value)
const canSave = computed(() =>
  dirty.value && ready.value && pinnedIds.value.length > 0 && !taken.value.includes(collectionId.value) && !queryTaken.value && !scheduleError.value && !locked)

/** The clear button empties a field to null. */
const search = ref<string | null>('')
const sort = ref<ProductSort>('popularity')
const offered = computed(() => (forSearch ? productsFor(merch, query.value) : productsOf(merch, collectionId.value)))
// A product the query no longer finds is no longer pinned.
watch(query, () => { pinnedIds.value = pinnedIds.value.filter((id) => offered.value.some((p) => p.id === id)) })
const pinned = computed(() => pinnedIds.value.flatMap((id) => offered.value.find((p) => p.id === id) ?? []))
const unpinned = computed(() => {
  const text = (search.value ?? '').trim().toLowerCase()
  return sortProducts(offered.value.filter((p) => !pinnedIds.value.includes(p.id) && (!text || p.title.toLowerCase().includes(text))), sort.value)
})

const pin = (id: string) => { if (!pinnedIds.value.includes(id)) pinnedIds.value.push(id) }
const unpin = (id: string) => { pinnedIds.value = pinnedIds.value.filter((p) => p !== id) }

// Dragging: an unpinned product onto the Pinned column pins it; a pinned one onto another moves it there.
const dragged = ref<string | null>(null)
const over = ref<string | null>(null)
function dropOn(target: string | null) {
  const id = dragged.value
  dragged.value = over.value = null
  if (!id || id === target) return
  const next = pinnedIds.value.filter((p) => p !== id)
  next.splice(target ? next.indexOf(target) : next.length, 0, id)
  pinnedIds.value = next
}

const leaving = ref(false)
const cancel = () => (dirty.value ? (leaving.value = true) : router.push(back))
function save() {
  const pinnedNow = [...pinnedIds.value]
  if (campaign) {
    const values = { name: collectionName(merch, collectionId.value), collectionIds: [collectionId.value], start: start.value, end: end.value, pinned: pinnedNow }
    if (campaignRule) Object.assign(campaignRule, values)
    else campaign.rules.push({ id: newId('campaign-rule'), kind: 'pinning', active: true, weight: 2, conditions: [], ...values })
  } else if (forSearch) {
    if (searchRule) Object.assign(searchRule, { query: query.value.trim(), pinned: pinnedNow })
    else merch.searchPinning.push({ id: newId('search-pin'), query: query.value.trim(), pinned: pinnedNow })
  } else if (pinRule) Object.assign(pinRule, { collectionId: collectionId.value, pinned: pinnedNow })
  else merch.pinning.push({ id: newId('pin'), collectionId: collectionId.value, pinned: pinnedNow })
  success(rule ? 'Pinning rule successfully updated' : 'Pinning rule successfully created')
  router.push(back)
}

/** Live's title is "Choose Collection"; a rule being edited is named by what it applies to. */
const title = computed(() => {
  if (forSearch) return rule ? query.value || 'Empty query' : 'Create Pinning Rule'
  return rule ? collectionName(merch, collectionId.value) : 'Choose Collection'
})
</script>

<template>
  <MpErrorState v-if="missing" icon="pin-off" title="Not Found" description="The page you are trying to access doesn’t exist or has been moved." :action-label="backLabel" @action="router.push(back)" />
  <CurPage v-else :title="title" :breadcrumb="crumbs(rule ? 'Edit Pinning Rule' : 'Create Pinning Rule')">
    <template #actions>
      <v-btn variant="text" @click="cancel">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!canSave" @click="save">Save</v-btn>
    </template>

    <MpAlert v-if="locked" tone="warning" live="off">
      Currently we don't allow editing rules for a campaign that has expired. Please extend the schedule and save the campaign to edit rules.
    </MpAlert>

    <div class="d-flex align-center flex-wrap ga-3">
      <!-- A workspace row, not a form: each control is named by its placeholder, with no message line. -->
      <v-text-field v-if="forSearch" v-model="query" class="pin-control" placeholder="Search query" aria-label="Search query" hide-details :disabled="!!rule" />
      <v-select
        v-else
        :model-value="collectionId || null"
        :items="collections"
        class="pin-control"
        placeholder="Select Collection"
        aria-label="Select Collection"
        hide-details
        :disabled="!!rule"
        @update:model-value="choose"
      >
        <template #append-inner>
          <InfoTip
            :text="campaign
              ? 'Some collections are unavailable because they are fully booked during the campaign timeframe by existing scheduled pin rules.'
              : 'Some collections are unavailable because rules are already applied to them.'"
            about="Select Collection"
          />
        </template>
      </v-select>
      <v-spacer />
      <v-text-field v-model="search" class="pin-control" placeholder="Search unpinned products" aria-label="Search unpinned products" prepend-inner-icon="search" hide-details clearable :disabled="!ready" />
      <v-menu>
        <template #activator="{ props: menu }">
          <v-btn v-bind="menu" icon="arrow-down-wide-narrow" variant="outlined" aria-label="Sort unpinned products" :disabled="!ready" />
        </template>
        <v-list role="menu" aria-label="Sort unpinned products">
          <MpMenuItem v-for="choice in PRODUCT_SORTS" :key="choice.value" :title="choice.title" :active="sort === choice.value" @click="sort = choice.value" />
        </v-list>
      </v-menu>
    </div>

    <RuleSchedule v-if="campaign" v-model:start="start" v-model:end="end" :campaign="campaign" :disabled="locked" />

    <MpAlert v-if="queryTaken" tone="warning" live="off">This query is unavailable because a rule is already applied to it.</MpAlert>
    <MpAlert v-else-if="ready && !pinned.length" tone="info" live="off">
      Rule cannot be saved without pinned products. Click the pin icon or drag and drop from the second column to pin products.
    </MpAlert>

    <v-card flat border rounded="lg" class="pin-board">
      <section class="pin-pane" :class="{ 'pin-pane--over': over === 'pane' }" aria-label="Pinned" @dragover.prevent="over = 'pane'" @dragleave="over = null" @drop.prevent="dropOn(null)">
        <h2 class="mp-meta-label text-medium-emphasis">Pinned</h2>
        <div v-if="pinned.length" class="pin-grid">
          <div
            v-for="(product, index) in pinned"
            :key="product.id"
            class="pin-drag"
            :class="{ 'pin-drag--over': over === product.id }"
            draggable="true"
            @dragstart="dragged = product.id"
            @dragover.prevent.stop="over = product.id"
            @drop.prevent.stop="dropOn(product.id)"
            @dragend="dragged = over = null"
          >
            <MerchProductCard :product="product" pinned :rank="index + 1" :selectable="false" @toggle-pin="unpin(product.id)" />
          </div>
        </div>
        <MpEmptyState v-else icon="pin" title="Drop products here to pin" :heading-level="3" />
      </section>

      <section class="pin-pane pin-pane--end" aria-label="Unpinned">
        <h2 class="mp-meta-label text-medium-emphasis">Unpinned</h2>
        <div v-if="unpinned.length" class="pin-grid">
          <div v-for="product in unpinned" :key="product.id" class="pin-drag" draggable="true" @dragstart="dragged = product.id" @dragend="dragged = over = null">
            <MerchProductCard :product="product" :selectable="false" @toggle-pin="pin(product.id)" />
          </div>
        </div>
        <MpEmptyState v-else-if="!ready" icon="pin" title="Select collection to start pinning products" :heading-level="3" />
        <MpEmptyState v-else-if="search?.trim() || (forSearch && !offered.length)" icon="search" title="No products match your search" :heading-level="3" />
        <MpEmptyState v-else icon="check" title="All products pinned" :heading-level="3" />
      </section>
    </v-card>

    <MpConfirmDialog
      v-model="leaving"
      title="Confirm Cancellation"
      message="Are you sure you want to cancel? All unsaved changes will be lost."
      confirm-label="Cancel Anyway"
      cancel-label="Keep Editing"
      danger
      @confirm="router.push(back)"
    />
  </CurPage>
</template>

<style scoped lang="scss">
.pin-control {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
  min-width: var(--mp-component-toolbar-searchMinWidth);
}

.pin-board {
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: var(--mp-component-state-minHeightProminent);
}

.pin-pane {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  min-width: 0;
  padding: var(--mp-component-card-padding);
}

.pin-pane--end {
  border-inline-start: 1px dashed var(--border-default);
}

.pin-pane--over {
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.pin-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-toolbar-titleMinWidth), 1fr));
  gap: var(--mp-space-12);
}

.pin-drag {
  cursor: grab;
  border-radius: var(--mp-radius-12);
}

.pin-drag--over {
  outline: 2px dashed var(--accent-default);
  outline-offset: 2px;
}

@media (max-width: $mp-layout-tableColumnsLg) {
  .pin-board {
    grid-template-columns: 1fr;
  }

  .pin-pane--end {
    border-inline-start: 0;
    border-top: 1px dashed var(--border-default);
  }
}
</style>
