<script setup lang="ts">
// The shell of the replica of the current live app: the live menu in the sidebar, the live top bar,
// and the same content frame this app draws (App.vue). Its route is `fullPage`, so App.vue draws
// none of its own chrome here; the drawer and the bar register with App's v-app layout from inside
// its v-main, as MpDrawerWrapper's drawer does.
import { computed, onMounted, onUnmounted, provide, readonly, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useDisplay } from 'vuetify'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import CurrentAppBar from './CurrentAppBar.vue'
import MerchShell from './MerchShell.vue'
import PosShell from './PosShell.vue'
import SettingsShell from './SettingsShell.vue'
import StoreShell from './StoreShell.vue'
import { buildCurrentMenu } from '../nav/currentMenu'
import { provideServiceLinks } from '@/composables/useServiceLinks'
import { pageKey } from '@/router/pageKey'
import { CURRENT_SERVICE_LINKS } from '../kit/serviceLinks'
import PlgTrialBanner from '@/components/plg/PlgTrialBanner.vue'
import PlgTwoStepGate from '@/components/plg/PlgTwoStepGate.vue'
import { accountOnArrival, provideTrialAccount } from '../kit/trialAccount'
import { CURRENT_ACCOUNT } from './currentAccount'

const route = useRoute()
// The target's Service screens are shown here as they are: their links stay inside the replica.
provideServiceLinks(CURRENT_SERVICE_LINKS)
const accountId = ref(accountOnArrival())
watch(() => route.params.accountId, (id) => {
  if (id) accountId.value = String(id)
}, { immediate: true })
provide(CURRENT_ACCOUNT, readonly(accountId))
// An account someone signed up for: its plan, store and setup steps show here too.
const { account: trialAccount, setup } = provideTrialAccount(accountId)
const menu = computed(() => {
  const live = buildCurrentMenu(accountId.value)
  if (!trialAccount.value) return live
  // It has one dashboard: the row is a plain link to it.
  const groups = live.groups.map((group) => (group.id === 'dashboard' ? { ...group, items: [] } : group))
  return { ...live, groups, progress: live.progress && setup.value ? { ...live.progress, ...setup.value } : undefined }
})

// The live sidebar opens expanded. Narrow windows rail it and phones overlay it, as in App.vue;
// the choice is kept for this visit only, so it never changes this app's stored preference.
const { width, smAndDown } = useDisplay()
const drawer = ref(true)
const rail = ref(width.value < 1180)
watch(width, (w, prevW) => {
  if (prevW === undefined) return
  if (prevW >= 1180 && w < 1180) rail.value = true
  if (w < 768 && prevW >= 768) drawer.value = false
  if (w >= 768 && prevW < 768) drawer.value = true
})

// Let a section rail or docked Co-pilot use the space beside the page. Switch on entry
// and exit only, so a manual re-expand while the panel is open still works.
const shell = computed(() => route.meta.currentShell)
const dockOpen = ref(false)
let railBefore: boolean | null = null
watch(() => !!shell.value || (dockOpen.value && !smAndDown.value), (now, was) => {
  if (now && !was) {
    railBefore = rail.value
    rail.value = true
  } else if (!now && was) {
    if (railBefore === false && width.value >= 1180) rail.value = false
    railBefore = null
  }
}, { immediate: true })

// The live app's chrome: gray sidebar skin, studio shell, rounded content frame. Stamped on the
// document while the replica is on screen and put back on the way out, so a stored or
// account-chosen skin of this app never shows here and none leaks back.
const SHELL = { sidebar: 'gray', shell: 'studio', frame: 'on' } as const
let previous: Partial<Record<keyof typeof SHELL, string>> = {}
onMounted(() => {
  const root = document.documentElement
  previous = { sidebar: root.dataset.sidebar, shell: root.dataset.shell, frame: root.dataset.frame }
  Object.assign(root.dataset, SHELL)
})
onUnmounted(() => {
  const root = document.documentElement
  for (const key of Object.keys(SHELL) as (keyof typeof SHELL)[]) {
    if (previous[key] === undefined) delete root.dataset[key]
    else root.dataset[key] = previous[key]
  }
})
</script>

<template>
  <AppSidebar
    v-model="drawer"
    :rail="rail"
    :temporary="smAndDown"
    :menu="menu"
    @update:rail="rail = $event"
  />
  <CurrentAppBar v-model:dock-open="dockOpen" :account-id="accountId" />
  <template v-if="trialAccount">
    <PlgTrialBanner />
    <PlgTwoStepGate />
  </template>
  <div class="mp-content-frame" :class="{ 'cur-docked': dockOpen && !smAndDown }">
    <v-container fluid class="mp-main-shell">
      <SettingsShell v-if="shell === 'settings'"><router-view /></SettingsShell>
      <StoreShell v-else-if="shell === 'store'"><router-view /></StoreShell>
      <PosShell v-else-if="shell === 'pos'"><router-view /></PosShell>
      <MerchShell v-else-if="shell === 'merch'"><router-view :key="pageKey" /></MerchShell>
      <!-- A Journey editor owns one working copy, even on a history change of just the id. -->
      <router-view v-else :key="route.path.includes('/journeys') ? route.fullPath : undefined" />
    </v-container>
  </div>
</template>

<style scoped>
.cur-docked {
  container: docked-page / inline-size;
}
</style>
