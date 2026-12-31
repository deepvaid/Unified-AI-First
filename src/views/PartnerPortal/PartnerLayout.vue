<script setup lang="ts">
// The partner's side of the partner portal (/partners): its pages in the shared frame, with the company and its
// tier at the top. `?view=today` shows only what today's portal has, `?view=future` everything.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpNotificationsMenu from '@/components/MpNotificationsMenu.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerHelp from './PartnerHelp.vue'
import PortalFrame from './PortalFrame.vue'
import { PORTAL_HOME, pageAt, partnerMenu } from '@/partners/menu'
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

watch(() => route.query.view, (view) => {
  if (view !== 'today' && view !== 'future') return
  portal.setTodayOnly(view === 'today')
  void router.replace({ query: { ...route.query, view: undefined } })
}, { immediate: true })

// A link to a page this partner does not have, or today's portal does not have, opens Home.
watch(() => [route.path, portal.todayOnly] as const, ([path, todayOnly]) => {
  const page = pageAt(path)
  if (page && ((page.shown && !page.shown(portal.company)) || (todayOnly && page.isNew))) void router.replace(PORTAL_HOME)
}, { immediate: true })
</script>

<template>
  <PortalFrame :menu="menu" :place="portal.company.name" :index="index">
    <template #start>
      <PartnerMark :look="portal.company.look" size="sm" />
      <span class="pp-company">{{ portal.company.name }}</span>
      <v-chip v-if="!portal.todayOnly" size="small" variant="tonal" color="primary" prepend-icon="award" class="flex-shrink-0">Tier: {{ portal.company.tier }}</v-chip>
    </template>
    <template #actions>
      <MpNotificationsMenu size="40" :feed="feed" @read="portal.readNews($event)" @read-all="portal.readNews()" />
      <v-btn v-if="!portal.todayOnly" variant="text" class="text-none pp-help" aria-label="Help" @click="helping = true"><v-icon size="18" aria-hidden="true">circle-help</v-icon><span class="pp-help__word">Help</span></v-btn>
    </template>
    <MpAlert v-if="portal.locked && route.name !== 'PartnerSettings'" live="off" class="mb-5">
      Sign the partner agreement first. Until then you can look around and prepare, but nothing can be sent to Maropost.
      <template #actions><v-btn variant="outlined" size="small" class="text-none" :to="{ name: 'PartnerSettings', query: { tab: 'agreement' } }">Read and sign</v-btn></template>
    </MpAlert>
    <router-view :key="`${portal.company.id}-${pageKey}`" />
    <PartnerHelp :key="portal.company.id" v-model="helping" />
  </PortalFrame>
</template>

<style scoped>
.pp-company {
  overflow: hidden;
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pp-help__word {
  margin-inline-start: var(--mp-space-8);
}

/* On a phone there is room for the company's mark and its tier; its name is in the menu under your own. */
@media (max-width: 600px) {
  .pp-company,
  .pp-help__word {
    display: none;
  }

  .pp-help {
    min-width: var(--mp-component-control-height);
    padding-inline: var(--mp-space-8);
  }
}
</style>
