<script setup lang="ts">
// The partner's side of the partner portal (/partners): its pages in the shared frame, with the company and its
// tier at the top. `?view=today` shows only what today's portal has, `?view=future` everything.
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpNotificationsMenu from '@/components/MpNotificationsMenu.vue'
import PartnerTierChip from '@/components/partners/PartnerTierChip.vue'
import CompanyMenu from './CompanyMenu.vue'
import PartnerHelp from './PartnerHelp.vue'
import PortalFrame from './PortalFrame.vue'
import { NEW_ROUTES, PORTAL_HOME, pageAt, partnerMenu } from '@/partners/menu'
import { partnerIndex } from '@/partners/search'
import { pageKey } from '@/router/pageKey'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'

const route = useRoute()
const router = useRouter()
const network = usePartnerNetwork()
const portal = usePartnerPortal()
const menu = computed(() => partnerMenu(portal.company, portal.todayOnly))
const index = computed(() => (portal.todayOnly ? undefined : partnerIndex(portal.company, network.recordOf(portal.company.id), portal.locked)))
const feed = computed(() => portal.news.map((one) => ({ id: one.id, title: one.text, time: calendarDay(one.date), read: one.read, to: one.to })))
const helping = ref(false)
/** Home's first step says it, and Settings is where it is signed. */
const TELLS_TO_SIGN = ['PartnerHome', 'PartnerSettings']

// Each step in the browser's history, once it is there. `?view=` asks for one of the two portals, and a step keeps the
// one it was seen in, so Back from today's portal is back in the future one. A page that is new leaves today's portal,
// which has no such page. One this partner does not have opens Home.
function settle() {
  if (!route.path.startsWith(PORTAL_HOME)) return
  const { view, ...query } = route.query
  const asked = view ?? history.state?.partnerView
  if (asked) portal.setTodayOnly(asked === 'today')
  if (portal.todayOnly && NEW_ROUTES.includes(String(route.name))) portal.setTodayOnly(false)
  history.replaceState({ ...history.state, partnerView: portal.todayOnly ? 'today' : 'future' }, '')
  const page = pageAt(route.path)
  if (page?.shown && !page.shown(portal.company)) void router.replace(PORTAL_HOME)
  else if (view !== undefined) void router.replace({ query })
}
settle()
onBeforeUnmount(router.afterEach((_to, _from, failure) => { if (!failure) settle() }))
</script>

<template>
  <PortalFrame :menu="menu" :place="portal.company.name" :index="index">
    <template #start>
      <CompanyMenu />
      <v-chip v-if="portal.todayOnly" size="small" variant="outlined" prepend-icon="history" class="pp-tier flex-shrink-0">Today’s portal</v-chip>
      <PartnerTierChip v-else :tier="portal.company.tier" class="pp-tier" :to="{ name: 'PartnerTier' }" :aria-label="`Tier: ${portal.company.tier}. See what it gives you`" />
    </template>
    <template #actions>
      <MpNotificationsMenu size="40" :feed="feed" @read="portal.readNews($event)" @read-all="portal.readNews()" />
      <v-btn v-if="!portal.todayOnly" variant="text" class="text-none pp-help" aria-label="Help" @click="helping = true"><v-icon size="18" aria-hidden="true">circle-help</v-icon><span class="pp-help__word">Help</span></v-btn>
    </template>
    <MpAlert v-if="portal.locked && !TELLS_TO_SIGN.includes(String(route.name))" live="off" class="mb-5">
      Sign the partner agreement first. Until then you can look around and prepare, but nothing can be sent to Maropost.
      <template #actions><v-btn variant="outlined" size="small" class="text-none" :to="{ name: 'PartnerSettings', query: { tab: 'agreement' } }">Read and sign</v-btn></template>
    </MpAlert>
    <!-- Before the page: Vuetify puts an earlier drawer in front, and Help is asked for over a page's own. -->
    <PartnerHelp :key="portal.company.id" v-model="helping" />
    <!-- Not before `view` is out of the address (settle), or that change closes what `open` or `new` has opened. -->
    <router-view v-if="!('view' in route.query)" :key="`${portal.company.id}-${pageKey}`" />
  </PortalFrame>
</template>

<style scoped>
.pp-help__word {
  margin-inline-start: var(--mp-space-8);
}

/* A narrow bar has no room for them: the tier is under Home's title there. */
@media (max-width: 760px) {
  .pp-tier,
  .pp-help__word {
    display: none;
  }

  .pp-help {
    min-width: var(--mp-component-control-height);
    padding-inline: var(--mp-space-8);
  }
}
</style>
