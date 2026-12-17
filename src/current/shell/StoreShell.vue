<script setup lang="ts">
// A web store's admin, the target app's way (the product owner's ask, 17 Dec 2026): live's store menu
// (Themes … Store Settings, in live's order, its Campaigns group open) as a rail beside the page,
// with the store's name and number, live's store switcher and "Switch to main" back to Sales
// Channels. Switching store keeps the section. Read on UAT 17 Dec 2026, account 2000290.
import { computed, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpSectionRail from '@/components/MpSectionRail.vue'
import { CURRENT_ACCOUNT_ID, cur } from '../paths'
import { RAIL_ROOT } from '../kit/railShell'
import { WEB_STORES, webStore } from '../kit/stores'
import RailFrame from './RailFrame.vue'

const STORE_ROUTE = 'commerce/:accountId/stores/:storeId'
/** Live's menu. `at` is the address under the store; a page below it keeps the item lit. */
const MENU: { title?: string; items: { label: string; icon: string; at: string; not?: string }[] }[] = [
  {
    items: [
      { label: 'Themes', icon: 'palette', at: 'themes' },
      { label: 'Pages', icon: 'file-text', at: 'pages' },
      { label: 'Blogs', icon: 'newspaper', at: 'blogs' },
      { label: 'Policies', icon: 'scroll-text', at: 'policies' },
      { label: 'Navigation', icon: 'network', at: 'navigation' },
    ],
  },
  {
    title: 'Campaigns',
    items: [
      { label: 'Storefront Campaigns', icon: 'megaphone', at: 'campaigns', not: 'campaigns/templates' },
      { label: 'Page Templates', icon: 'layout-template', at: 'campaigns/templates' },
    ],
  },
  {
    items: [
      { label: 'Assets', icon: 'images', at: 'assets' },
      { label: 'Integrations', icon: 'puzzle', at: 'integrations' },
      { label: 'Store Settings', icon: 'settings', at: 'settings' },
    ],
  },
]

const route = useRoute()
const router = useRouter()
const accountId = computed(() => String(route.params.accountId ?? CURRENT_ACCOUNT_ID))
const store = computed(() => webStore(route.params.storeId))
const channels = computed(() => cur(`/commerce/${accountId.value}/sales-channel`))
const storePath = (number: number, at: string) => cur(`/commerce/${accountId.value}/stores/${number}/${at}`)
provide(RAIL_ROOT, {
  title: computed(() => store.value?.title ?? ''),
  path: computed(() => (store.value ? cur(`/commerce/${accountId.value}/stores/${store.value.number}`) : channels.value)),
})

const names = router.getRoutes().map((r) => String(r.name ?? '')).filter((name) => name.startsWith(`cur:${STORE_ROUTE}/`))
const covers = (at: string, not?: string) => names.filter((name) => {
  const path = name.slice(`cur:${STORE_ROUTE}/`.length)
  const under = (root: string) => path === root || path.startsWith(`${root}/`)
  return under(at) && !(not && under(not))
})
const MATCH = new Map(MENU.flatMap((group) => group.items.map((item) => [item.at, covers(item.at, item.not)])))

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

const others = computed(() => WEB_STORES.filter((s) => s !== store.value).map((s) => ({ id: String(s.number), label: s.title, caption: `#${s.number}`, icon: 'store' })))
/** The same section of the other store; a page below one is the first store's own, so it goes to its list. */
function switchTo(id: string) {
  const here = MENU.flatMap((group) => group.items).find((item) => MATCH.get(item.at)?.includes(String(route.name)))
  router.push(storePath(Number(id), here?.at ?? 'settings/general'))
}
</script>

<template>
  <RailFrame v-if="store">
    <template #rail>
      <MpSectionRail
        ariaLabel="Store navigation"
        :back-to="channels"
        back-label="Switch to main"
        :identity="{ name: store.title, caption: `#${store.number}`, icon: 'store' }"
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
    <MpEmptyState icon="store" title="Store not found" description="There is no web store with this number." action-label="Sales Channels" :heading-level="1" @action="router.push(channels)" />
  </v-card>
</template>
