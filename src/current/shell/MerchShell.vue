<script setup lang="ts">
// A store's Merchandising, the target app's way (as a web store's admin is drawn, shell/StoreShell.vue):
// the new Merchandising UI's first-wave menu as a rail beside the page, with the store's name, live's
// store switcher and "Switch to main" back to the store selection. Switching store keeps the section.
// The menu is the product owner's (review of 17 Dec 2026): Analytics is the Overview's tabs, and what
// the first wave does not have (Page Redirects, Blacklisting, Content, Filters, Colour mapping) is not
// listed. The pages are the target app's own Merchandising screens (pages/merchandise/stores/[storeId]/):
// this shell tells them which sales channel the store is and gives them the replica's addresses.
// docs/current-app/specs/merchandising-unified.md
import { computed, onBeforeUnmount, provide, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpSectionRail from '@/components/MpSectionRail.vue'
import { provideMerchLinks } from '@/composables/useMerchLinks'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { CURRENT_ACCOUNT_ID, cur } from '../paths'
import { RAIL_ROOT } from '../kit/railShell'
import MerchLocked from '@/components/merchandising/MerchLocked.vue'
import MerchSessionBanner from '@/components/merchandising/MerchSessionBanner.vue'
import { DEFAULTS_PAGES, includes, PAGE_FEATURES } from '@/plg/merchandising'
import { useMerchStores } from '../kit/merchStores'
import RailFrame from './RailFrame.vue'

const MERCH_ROUTE = 'merchandise/:accountId/stores/:storeId'
/** Live's menu. `at` is the address under the store; a page below it keeps the item lit. */
const MENU: { title?: string; items: { label: string; icon: string; at: string }[] }[] = [
  { items: [{ label: 'Overview', icon: 'house', at: 'home' }] },
  {
    title: 'Search',
    items: [
      { label: 'Default Merchandising', icon: 'pin', at: 'search/default-merchandising' },
      { label: 'Search Preview', icon: 'scan-search', at: 'search/preview' },
      { label: 'Synonyms', icon: 'repeat', at: 'search/synonyms' },
    ],
  },
  {
    title: 'Smart Collections',
    items: [
      { label: 'Collections', icon: 'layers', at: 'smart-collections/collections' },
      { label: 'Default Merchandising', icon: 'pin', at: 'smart-collections/default-merchandising' },
      { label: 'Collection Campaigns', icon: 'calendar-range', at: 'smart-collections/campaigns' },
    ],
  },
  { title: 'Recommendations', items: [{ label: 'Recommendation Engines', icon: 'sparkles', at: 'recommendations/engines' }] },
  { title: 'Fields and Filters', items: [{ label: 'Data Preview', icon: 'table-properties', at: 'fields-and-filters/data-preview' }] },
]

const route = useRoute()
const router = useRouter()
const accountId = computed(() => String(route.params.accountId ?? CURRENT_ACCOUNT_ID))
const all = useMerchStores()
const store = computed(() => all.value.find((entry) => entry.id === String(route.params.storeId)))
const stores = computed(() => cur(`/merchandise/${accountId.value}/stores`))
const storePath = (id: string, at: string) => `${stores.value}/${id}/${at}`
provide(RAIL_ROOT, { title: computed(() => 'Merchandising'), path: stores })

// The target's screens show the store's own sales channel, and their links stay in the replica.
/** A target Merchandising route → its address under the store (a `:name` is that route's param). */
const PAGES: Record<string, string> = {
  MerchandisingChannelOverview: 'home',
  MerchandisingChannelSearchDefaults: 'search/default-merchandising',
  MerchandisingChannelSearchPinEdit: 'search/default-merchandising/pinning/:pinId',
  MerchandisingChannelSearchPreview: 'search/preview',
  MerchandisingChannelSynonyms: 'search/synonyms',
  MerchandisingChannelCollections: 'smart-collections/collections',
  MerchandisingChannelCollectionEdit: 'smart-collections/collections/edit/:collectionId',
  MerchandisingChannelDefaults: 'smart-collections/default-merchandising',
  MerchandisingChannelPinning: 'smart-collections/default-merchandising/pinning/:ruleId',
  MerchandisingChannelRuleEdit: 'smart-collections/default-merchandising/merch-rule/:ruleId',
  MerchandisingChannelCampaigns: 'smart-collections/campaigns',
  MerchandisingChannelCampaignEdit: 'smart-collections/campaigns/:campaignId/edit',
  MerchandisingChannelRecommendations: 'recommendations/engines',
  MerchandisingChannelEngineEdit: 'recommendations/engines/:engineId/edit',
  MerchandisingChannelDataPreview: 'fields-and-filters/data-preview',
}
const merchandising = useMerchandisingStore()
const salesChannels = useSalesChannelsStore()
const channelId = computed(() => store.value?.channelId ?? '')
watch(channelId, (id) => merchandising.setActiveChannel(id), { immediate: true })
onBeforeUnmount(() => { if (merchandising.activeChannelId === channelId.value) merchandising.setActiveChannel('') })
provideMerchLinks({
  // The account the channel belongs to in the target app, which is where its screens look it up.
  accountId: computed(() => salesChannels.channels.find((channel) => channel.id === channelId.value)?.accountId ?? accountId.value),
  channelId,
  liveOnly: true,
  // A page the first wave does not have opens the Overview.
  to: (name, params = {}, query) => ({
    path: storePath(store.value?.id ?? '', (PAGES[name] ?? 'home').replace(/:(\w+)/g, (_, key: string) => params[key] ?? '')),
    query,
  }),
})

const names = router.getRoutes().map((r) => String(r.name ?? '')).filter((name) => name.startsWith(`cur:${MERCH_ROUTE}/`))
const covers = (at: string) => names.filter((name) => {
  const path = name.slice(`cur:${MERCH_ROUTE}/`.length)
  return path === at || path.startsWith(`${at}/`)
})
const MATCH = new Map(MENU.flatMap((group) => group.items.map((item) => [item.at, covers(item.at)])))

// What the store's package leaves out has a crown in the menu, and its page gives way to what has it
// (as MerchandisingLayout does in the target app). The replica's own stores have everything.
const TARGET_OF = new Map(Object.entries(PAGES).map(([name, at]) => [`cur:${MERCH_ROUTE}/${at}`, name]))
const lockedFeature = (name: string | undefined) => {
  const feature = name ? PAGE_FEATURES[name] : undefined
  return feature && !includes(merchandising.planFor(channelId.value), feature) ? feature : null
}
const page = computed(() => TARGET_OF.get(String(route.name)))
const locked = computed(() => lockedFeature(page.value))
const defaultsPage = computed(() => DEFAULTS_PAGES[page.value ?? ''])

const groups = computed(() => MENU.map((group) => ({
  title: group.title,
  items: group.items.map((item) => ({
    slug: item.at,
    label: item.label,
    icon: item.icon,
    to: storePath(store.value?.id ?? '', item.at),
    match: MATCH.get(item.at),
    locked: !!lockedFeature(TARGET_OF.get(`cur:${MERCH_ROUTE}/${item.at}`)),
  })),
})))

const others = computed(() => all.value.filter((s) => s.id !== store.value?.id).map((s) => ({ id: s.id, label: s.title, caption: s.domain, icon: 'store' })))
/** The same section of the other store; a rule being edited is the first store's own, so it goes to the list. */
function switchTo(id: string) {
  const here = MENU.flatMap((group) => group.items).find((item) => MATCH.get(item.at)?.includes(String(route.name)))
  router.push(storePath(id, here?.at ?? 'home'))
}
</script>

<template>
  <RailFrame v-if="store">
    <template #rail>
      <MpSectionRail
        ariaLabel="Merchandising navigation"
        :back-to="stores"
        back-label="Switch to main"
        :identity="{ name: store.title, caption: store.domain, icon: 'store' }"
        :switcher-options="others"
        switcher-label="Switch store"
        :groups="groups"
        @switch="switchTo"
      />
    </template>
    <!-- A store's page is that store's: switching store starts it afresh. -->
    <div :key="store.id">
      <MerchSessionBanner class="mb-5" />
      <MerchLocked
        v-if="locked"
        :feature="locked"
        :title="defaultsPage ? 'Default merchandising' : undefined"
        :kept="merchandising.keptOf(defaultsPage ?? [locked], channelId)"
        :heading-level="1"
      />
      <slot v-else />
    </div>
  </RailFrame>
  <v-card v-else flat border rounded="lg">
    <MpEmptyState icon="store" title="Store not found" description="There is no store with this number." action-label="Merchandising stores" :heading-level="1" @action="router.push(stores)" />
  </v-card>
</template>
