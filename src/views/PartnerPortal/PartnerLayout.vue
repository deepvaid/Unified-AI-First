<script setup lang="ts">
// The partner's side of the partner portal: its pages in the shared frame, with the company and its tier at the top.
// /partners is the portal as it will be; /partners-today leaves out what today's does not have, and says so.
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpBanner from '@/components/MpBanner.vue'
import MpNotificationsMenu from '@/components/MpNotificationsMenu.vue'
import PartnerTierChip from '@/components/partners/PartnerTierChip.vue'
import CompanyMenu from './CompanyMenu.vue'
import PartnerHelp from './PartnerHelp.vue'
import PortalFrame from './PortalFrame.vue'
import { PORTAL_HOME, pageAt, partnerMenu } from '@/partners/menu'
import { partnerIndex } from '@/partners/search'
import { yourApps } from '@/partners/suspension'
import { pageKey } from '@/router/pageKey'
import { useAccountAccess } from '@/stores/useAccountAccess'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'

const route = useRoute()
const router = useRouter()
const network = usePartnerNetwork()
const portal = usePartnerPortal()
const access = useAccountAccess()
const menu = computed(() => partnerMenu(portal.company, portal.todayOnly))
const index = computed(() => (portal.todayOnly ? undefined : partnerIndex(portal.company, network.recordOf(portal.company.id), portal.locked, access.rowsOf(portal.company.id))))
const feed = computed(() => portal.news.map((one) => ({ id: one.id, title: one.text, time: calendarDay(one.date), read: one.read, to: one.to })))
const helping = ref(false)
/** The pages something is sent to Maropost from. */
const SENDS = ['PartnerApps', 'PartnerApp', 'PartnerThemes', 'PartnerTheme', 'PartnerProfile', 'PartnerReferrals', 'PartnerMerchants', 'PartnerAccounts']
/** Why nothing can be sent, above the page. Earnings says what a suspension means for money. */
const line = computed(() => {
  const { company, suspended } = portal
  const page = String(route.name)
  const why = { label: 'See why', to: { name: 'PartnerHome' } }
  if (suspended && page === 'PartnerEarnings' && portal.statements.some((one) => one.total)) {
    const stopped = suspended.stops && yourApps(network.recordOf(company.id))
    return { ...why, text: `${company.name} is suspended. ${stopped ? 'Your apps do not earn meanwhile' : 'You go on earning'}, and payouts wait until you are active again.` }
  }
  // Your tier sends nothing, but what it asks for cannot be done while it is suspended.
  if (!portal.locked || !(SENDS.includes(page) || (suspended && page === 'PartnerTier'))) return null
  return suspended
    ? { ...why, text: `${company.name} is suspended. You can still prepare everything, but nothing can be sent to Maropost.` }
    : { text: 'Sign the partner agreement first. Until then you can look around and prepare, but nothing can be sent to Maropost.', label: 'Read and sign', to: { name: 'PartnerSettings', query: { tab: 'agreement' } } }
})

// The address alone says which of the two portals this is. A page this partner does not have opens Home.
function settle() {
  if (!route.path.startsWith(PORTAL_HOME)) return
  portal.todayOnly = !!route.params.today
  const page = pageAt(route.path)
  if (page?.shown && !page.shown(portal.company)) void router.replace({ name: 'PartnerHome' })
}
settle()
onBeforeUnmount(router.afterEach((_to, _from, failure) => { if (!failure) settle() }))
</script>

<template>
  <PortalFrame :menu="menu" :place="portal.company.name" :index="index">
    <template #start>
      <CompanyMenu />
      <PartnerTierChip v-if="!portal.todayOnly" :tier="portal.company.tier" class="pp-tier" :to="{ name: 'PartnerTier' }" :aria-label="`Tier: ${portal.company.tier}. See what it gives you`" />
    </template>
    <template #actions>
      <MpNotificationsMenu size="40" :feed="feed" @read="portal.readNews($event)" @read-all="portal.readNews()" />
      <v-btn v-if="!portal.todayOnly" variant="text" class="text-none pp-help" aria-label="Help" @click="helping = true"><v-icon size="18" aria-hidden="true">circle-help</v-icon><span class="pp-help__word">Help</span></v-btn>
    </template>
    <template v-if="portal.todayOnly" #strip>
      <MpBanner icon="history">
        <strong>Today’s portal</strong>, redrawn to compare. It only has what partners have now.
        <template #actions><v-btn variant="outlined" size="small" class="text-none" :to="{ params: { today: '' }, query: route.query }">See this page in the new portal</v-btn></template>
      </MpBanner>
    </template>
    <MpAlert v-if="line" live="off" class="mb-5">
      {{ line.text }}
      <template #actions><v-btn variant="outlined" size="small" class="text-none" :active="false" :to="line.to">{{ line.label }}</v-btn></template>
    </MpAlert>
    <!-- Before the page: Vuetify puts an earlier drawer in front, and Help is asked for over a page's own. -->
    <PartnerHelp :key="portal.company.id" v-model="helping" />
    <router-view :key="`${portal.company.id}-${pageKey}`" />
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
