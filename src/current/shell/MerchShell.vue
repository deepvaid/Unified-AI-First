<script setup lang="ts">
// A store's Merchandising, the target app's way (as a web store's admin is drawn, shell/StoreShell.vue):
// the new Merchandising UI's first-wave menu as a rail beside the page, with the store's name, live's
// store switcher and "Switch to main" back to the store selection. Switching store keeps the section.
// The menu is the product owner's (review of 17 Dec 2026): Analytics is the Overview's tabs, and what
// the first wave does not have (Page Redirects, Blacklisting, Banners, Content) is not listed.
// docs/current-app/specs/merchandising-unified.md
import { computed, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpSectionRail from '@/components/MpSectionRail.vue'
import { CURRENT_ACCOUNT_ID, cur } from '../paths'
import { RAIL_ROOT } from '../kit/railShell'
import { WEB_STORES, storeDomain, webStore } from '../kit/stores'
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
const store = computed(() => webStore(route.params.storeId))
const stores = computed(() => cur(`/merchandise/${accountId.value}/stores`))
const storePath = (number: number, at: string) => `${stores.value}/${number}/${at}`
provide(RAIL_ROOT, { title: computed(() => 'Merchandising'), path: stores })

const names = router.getRoutes().map((r) => String(r.name ?? '')).filter((name) => name.startsWith(`cur:${MERCH_ROUTE}/`))
const covers = (at: string) => names.filter((name) => {
  const path = name.slice(`cur:${MERCH_ROUTE}/`.length)
  return path === at || path.startsWith(`${at}/`)
})
const MATCH = new Map(MENU.flatMap((group) => group.items.map((item) => [item.at, covers(item.at)])))

const groups = computed(() => MENU.map((group) => ({
  title: group.title,
  items: group.items.map((item) => ({
    slug: item.at,
    label: item.label,
    icon: item.icon,
    to: storePath(store.value?.number ?? 0, item.at),
    match: MATCH.get(item.at),
  })),
})))

const host = (url: string) => url.replace(/^https?:\/\//, '')
const others = computed(() => WEB_STORES.filter((s) => s !== store.value).map((s) => ({ id: String(s.number), label: s.title, caption: host(storeDomain(s)), icon: 'store' })))
/** The same section of the other store; a rule being edited is the first store's own, so it goes to the list. */
function switchTo(id: string) {
  const here = MENU.flatMap((group) => group.items).find((item) => MATCH.get(item.at)?.includes(String(route.name)))
  router.push(storePath(Number(id), here?.at ?? 'home'))
}
</script>

<template>
  <RailFrame v-if="store">
    <template #rail>
      <MpSectionRail
        ariaLabel="Merchandising navigation"
        :back-to="stores"
        back-label="Switch to main"
        :identity="{ name: store.title, caption: host(storeDomain(store)), icon: 'store' }"
        :switcher-options="others"
        switcher-label="Switch store"
        :groups="groups"
        @switch="switchTo"
      />
    </template>
    <!-- A store's page is that store's: switching store starts it afresh. -->
    <div :key="store.number"><slot /></div>
  </RailFrame>
  <v-card v-else flat border rounded="lg">
    <MpEmptyState icon="store" title="Store not found" description="There is no store with this number." action-label="Merchandising stores" :heading-level="1" @action="router.push(stores)" />
  </v-card>
</template>
