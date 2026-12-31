<script setup lang="ts">
// The frame of the partner's side and of Maropost's side: a menu of its own, a top bar and the app's content
// frame. Their routes are `fullPage`, so App.vue draws none of the merchant's chrome; the drawer and the bar
// register with App's layout from inside its v-main, as the replica at /current does.
import { ref, watch } from 'vue'
import { useDisplay } from 'vuetify'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import MpHeader from '@/components/layout/MpHeader.vue'
import PartnerUserMenu from './PartnerUserMenu.vue'
import PortalSearch from './PortalSearch.vue'
import { useMobileNav } from '@/composables/useMobileNav'
import type { SidebarMenu } from '@/navigation/appMenu'
import type { SearchIndex } from '@/partners/search'

defineProps<{
  menu: SidebarMenu
  /** Where you are, under your name in the user menu. */
  place: string
  /** What the search finds. Absent: there is no search, as in today's portal. */
  index?: SearchIndex
}>()
defineSlots<{
  /** The page. */
  default(): unknown
  /** At the start of the bar: whose side it is. */
  start(): unknown
  /** Before the user menu. */
  actions?(): unknown
}>()

const { mobileNavOpen, toggle } = useMobileNav()

// Narrow windows show the menu as icons and phones lay it over the page, as in App.vue. The choice is
// kept for this visit only, so it never changes the merchant app's own.
const { width, smAndDown } = useDisplay()
const drawer = ref(true)
const rail = ref(width.value < 1180)
watch(width, (now, before) => {
  if (before >= 1180 && now < 1180) rail.value = true
  if (now < 768 && before >= 768) drawer.value = false
  if (now >= 768 && before < 768) drawer.value = true
})
</script>

<template>
  <AppSidebar v-model="drawer" :rail="rail" :temporary="smAndDown" :menu="menu" @update:rail="rail = $event" />

  <MpHeader>
    <template #start>
      <button
        type="button"
        class="appbar-hamburger-btn"
        aria-label="Open navigation menu"
        aria-controls="app-sidebar"
        :aria-expanded="mobileNavOpen"
        @click="toggle()"
      >
        <v-icon size="20">menu</v-icon>
      </button>
      <div class="portal-start"><slot name="start" /></div>
    </template>
    <template #actions>
      <PortalSearch v-if="index" :index="index" />
      <slot name="actions" />
    </template>
    <template #end><PartnerUserMenu :place="place" /></template>
  </MpHeader>

  <div class="mp-content-frame">
    <v-container fluid class="mp-main-shell"><slot /></v-container>
  </div>
</template>

<style scoped lang="scss">
@use '../../styles/appbar-parts';

.portal-start {
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
  min-width: 0;
}
</style>
