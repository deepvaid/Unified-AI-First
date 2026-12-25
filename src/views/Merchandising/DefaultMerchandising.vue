<script setup lang="ts">
import { countLabel } from '@/merchandising/countLabel'
import { computed, nextTick, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMerchLinks } from '@/composables/useMerchLinks'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSplitButton from '@/components/MpSplitButton.vue'
import MerchLimitNote from '@/components/merchandising/MerchLimitNote.vue'
import { limitSentence, type MerchLimit } from '@/plg/merchandising'
import { useMerchandisingStore, type MerchRule } from '@/stores/useMerchandising'
import MerchPromoCards from './MerchPromoCards.vue'
import SearchPinning from './SearchPinning.vue'
import SearchRules from './SearchRules.vue'
import MerchNotUsedNote from './MerchNotUsedNote.vue'

const route = useRoute()
const links = useMerchLinks()
const router = useRouter()
const store = useMerchandisingStore()

// Channel-scoped editor routes — this view only mounts inside the merchandising shell.
function pinningRoute(ruleId: string) {
  return links.to('MerchandisingChannelPinning', { ruleId })
}

function ruleRoute(ruleId: string) {
  return links.to('MerchandisingChannelRuleEdit', { ruleId })
}

// One page for Search and for Smart Collections (route meta `merchScope`): pinning, merchandising
// rules and promo cards as three tabs. Search's tabs are its own lists, drawn without their headers.
// A frame with no route meta of its own (the replica at /current) says which with the `scope` prop.
const props = defineProps<{ scope?: 'search' | 'collections' }>()
const scope = computed(() => props.scope ?? (route.meta.merchScope === 'search' ? 'search' : 'collections'))
const inSearch = computed(() => scope.value === 'search')
const pinCount = computed(() => (inSearch.value ? store.searchPinList.length : store.pinningRuleList.length))
const ruleCount = computed(() => (inSearch.value ? store.searchRuleList.length : store.merchRuleList.length))
const promoCount = computed(() => store.promoCardList.filter((card) => card.scope === scope.value).length)

const TAB_KEYS = ['pinning', 'rules', 'promo'] as const
type TabKey = (typeof TAB_KEYS)[number]
// The tab is in the address (`?tab=`), so a link can open one and each scope starts on its first.
const activeTab = computed<string>({
  get: () => TAB_KEYS.find((key) => key === route.query.tab) ?? 'pinning',
  set: (tab) => router.replace({ query: { ...route.query, tab } }),
})
const tabs = computed(() => [
  { label: 'Pinning', key: 'pinning', count: pinCount.value },
  { label: 'Merchandising rules', key: 'rules', count: ruleCount.value },
  { label: 'Promo cards', key: 'promo', count: promoCount.value },
])

/* ── Add new rule ─────────────────────────────────────────────── */
const addItems = computed(() => ([
  { key: 'pinning', title: 'Pinning rule', icon: 'pin', limit: inSearch.value ? 'search_pins' : 'collection_pins' },
  { key: 'rules', title: 'Merchandising rule', icon: 'sliders-horizontal', limit: inSearch.value ? 'search_rules' : 'collection_rules' },
  { key: 'promo', title: 'Promo card', icon: 'tags', limit: inSearch.value ? 'search_promos' : 'collection_promos' },
] satisfies { key: TabKey; title: string; icon: string; limit: MerchLimit }[]).map(({ limit, ...item }) =>
  (store.roomFor(limit) ? item : { ...item, disabled: true, subtitle: limitSentence(limit) })))
const searchPinning = ref<InstanceType<typeof SearchPinning> | null>(null)
const searchRules = ref<InstanceType<typeof SearchRules> | null>(null)
const promoCards = ref<InstanceType<typeof MerchPromoCards> | null>(null)

/** A collection's pinning and rules have their own pages; the rest is made on its tab. */
async function add(key: string) {
  if (!inSearch.value && key === 'pinning') return router.push(pinningRoute('new'))
  if (!inSearch.value && key === 'rules') return router.push(ruleRoute('new'))
  // The tab is in the address: its list is on the page once the navigation has finished.
  await router.replace({ query: { ...route.query, tab: key } })
  await nextTick()
  const tab: Record<TabKey, { create: () => void } | null> = { pinning: searchPinning.value, rules: searchRules.value, promo: promoCards.value }
  tab[key as TabKey]?.create()
}

/* ── Pinning tab ──────────────────────────────────────────────── */
const pinningHeaders = [
  { title: 'Collection', key: 'collection', sortable: false },
  { title: 'Pinned products', key: 'count', align: 'end' as const, sortable: false, width: 160, hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, align: 'end' as const, sortable: false, width: 64 },
]
const { visibleHeaders: pinningVisibleHeaders, isVisible: pinningColumnShows } = useResponsiveTableHeaders(pinningHeaders)

const pinningRows = computed(() =>
  store.pinningRuleList.map((rule) => ({
    id: rule.id,
    collection: store.collectionName(rule.collectionId),
    count: rule.pinnedProductIds.length,
    toCheck: links.liveOnly ? 0 : store.pinsToCheck(rule),
    updatedAt: rule.updatedAt,
  })),
)

function openPinning(id: string) {
  router.push(pinningRoute(id))
}

/* ── Rules tab ────────────────────────────────────────────────── */
const ruleHeaders = [
  { title: 'Status', key: 'status', sortable: false, width: 110 },
  { title: 'Rule', key: 'name', sortable: false },
  { title: 'Collections', key: 'collections', sortable: false, hideBelow: 'sm' as const },
  { title: 'Updated', key: 'updatedAt', align: 'end' as const, sortable: false, width: 140, hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, align: 'end' as const, sortable: false, width: 64 },
]
const { visibleHeaders: ruleVisibleHeaders, isVisible: ruleColumnShows } = useResponsiveTableHeaders(ruleHeaders)

function ruleCollectionsLabel(rule: MerchRule) {
  const names = rule.collectionIds.map(store.collectionName)
  if (names.length <= 2) return names.join(' · ')
  return `${names.slice(0, 2).join(' · ')} +${names.length - 2} more`
}

function openRule(id: string) {
  router.push(ruleRoute(id))
}

/* ── Row click (both tables) ──────────────────────────────────── */
function handleRowClick(event: MouseEvent, open: () => void) {
  const target = event.target as HTMLElement | null
  if (target?.closest('button, a, .v-overlay')) return
  open()
}

/* ── Delete confirms ──────────────────────────────────────────── */
const confirmAction = ref<{ title: string; body: string; perform: () => void } | null>(null)

function deletePinning(row: { id: string; collection: string }) {
  confirmAction.value = {
    title: `Delete pinning for “${row.collection}”?`,
    body: 'Pinned positions will be removed. Products stay in the collection.',
    perform: () => store.deletePinningRule(row.id),
  }
}

function deleteRule(rule: MerchRule) {
  confirmAction.value = {
    title: `Delete “${rule.name}”?`,
    body: 'Product ordering in the affected collections reverts to default ranking.',
    perform: () => store.deleteMerchRule(rule.id),
  }
}

function performConfirm() {
  confirmAction.value?.perform()
  confirmAction.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Default Merchandising"
      :subtitle="`${countLabel(pinCount, 'pinning rule')} · ${countLabel(ruleCount, 'merchandising rule')} · ${inSearch ? 'search results on' : 'collections on'} ${store.activeStore.domain}`"
    >
      <template #actions>
        <MpSplitButton label="Add new rule" icon="plus" emphasis="prominent" :items="addItems" @select="add" />
      </template>
      <template #tabs>
        <MpFilterTabs v-model="activeTab" :tabs="tabs" aria-label="Default merchandising sections" />
      </template>
    </MpPageHeader>

    <!-- Search's rules and the promo cards bring their own. -->
    <MerchNotUsedNote v-if="!inSearch && activeTab !== 'promo'" :what="activeTab === 'rules' ? 'merchandising rules' : 'collection pins'" />

    <MerchLimitNote v-if="!inSearch && activeTab !== 'promo'" :limit="activeTab === 'rules' ? 'collection_rules' : 'collection_pins'" />

    <!-- Search: each tab is that list's own page, without its header -->
    <SearchPinning v-if="inSearch && activeTab === 'pinning'" ref="searchPinning" embedded />
    <SearchRules v-else-if="inSearch && activeTab === 'rules'" ref="searchRules" embedded />

    <!-- Pinning tab -->
    <v-card v-else-if="activeTab === 'pinning'" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <v-data-table
        :headers="pinningVisibleHeaders"
        :items="pinningRows"
        item-value="id"
        hover
        density="comfortable"
        :items-per-page="15"
        class="flex-grow-1 dm-table"
        @click:row="(e: MouseEvent, { item }: { item: { id: string } }) => handleRowClick(e, () => openPinning(item.id))"
      >
        <template #item.collection="{ item }">
          <span class="text-body-2 font-weight-medium" :class="{ 'text-break': !pinningColumnShows('count') }">{{ item.collection }}</span>
          <div v-if="item.toCheck" class="dm-check text-caption">{{ item.toCheck }} {{ item.toCheck === 1 ? 'pin needs' : 'pins need' }} a look</div>
          <!-- What has no room for its own column is said here. -->
          <div v-if="!pinningColumnShows('count')" class="text-caption text-medium-emphasis">{{ item.count }} {{ item.count === 1 ? 'pinned product' : 'pinned products' }}</div>
        </template>
        <template #item.count="{ item }">
          <span class="text-body-2 x-strong">{{ item.count }}</span>
        </template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Pinning rule actions" :item-label="item.collection">
            <MpMenuItem icon="pin" title="Edit pins" @click="openPinning(item.id)" />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="deletePinning(item)" />
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
            emphasis="prominent"
            illustration="empty-generic"
            title="No pinning rules yet"
            description="Pin products to fixed positions at the top of a collection."
            action-label="Add pinning rule"
            action-icon="plus"
            @action="router.push(pinningRoute('new'))"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Merchandising rules tab -->
    <v-card v-else-if="activeTab === 'rules'" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <v-data-table
        :headers="ruleVisibleHeaders"
        :items="store.merchRuleList"
        item-value="id"
        hover
        density="comfortable"
        :items-per-page="15"
        class="flex-grow-1 dm-table"
        @click:row="(e: MouseEvent, { item }: { item: MerchRule }) => handleRowClick(e, () => openRule(item.id))"
      >
        <template #item.status="{ item }">
          <MpStatusChip :status="item.active ? 'Active' : 'Inactive'" type="general" size="sm" />
        </template>
        <template #item.name="{ item }">
          <span class="text-body-2 font-weight-medium" :class="{ 'text-break': !ruleColumnShows('collections') }">{{ item.name }}</span>
          <!-- What has no room for its own column is said here. -->
          <div v-if="!ruleColumnShows('collections')" class="text-caption text-medium-emphasis">{{ ruleCollectionsLabel(item) }}</div>
          <div v-if="!ruleColumnShows('updatedAt')" class="text-caption text-medium-emphasis">Updated {{ item.updatedAt }}</div>
        </template>
        <template #item.collections="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ ruleCollectionsLabel(item) }}</span>
        </template>
        <template #item.updatedAt="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ item.updatedAt }}</span>
        </template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Merchandising rule actions" :item-label="item.name">
            <MpMenuItem icon="pencil" title="Edit" @click="openRule(item.id)" />
            <MpMenuItem
              :icon="item.active ? 'circle-pause' : 'circle-play'"
              :title="item.active ? 'Disable' : 'Enable'"
              @click="store.toggleMerchRuleActive(item.id)"
            />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="deleteRule(item)" />
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState
            emphasis="prominent"
            illustration="empty-generic"
            title="No merchandising rules yet"
            description="Create rules to control product ranking, boost specific products, or apply business logic."
            action-label="Add merchandising rule"
            action-icon="plus"
            @action="router.push(ruleRoute('new'))"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Promo cards tab (both scopes) -->
    <MerchPromoCards v-else ref="promoCards" embedded :scope="scope" />

    <!-- Confirm dialog -->
    <MpConfirmDialog
      :model-value="!!confirmAction"
      :title="confirmAction?.title ?? ''"
      :message="confirmAction?.body ?? ''"
      confirm-label="Delete"
      danger
      @update:model-value="confirmAction = null"
      @confirm="performConfirm"
    />
  </div>
</template>

<style scoped>
.dm-check {
  color: var(--warn-ink);
}

/* Vuetify has no semibold weight utility. */
.x-strong {
  font-weight: var(--mp-fontWeight-semibold);
}

.dm-table :deep(tbody tr) {
  cursor: pointer;
}

.dm-table :deep(thead th) {
  white-space: nowrap;
}
</style>
