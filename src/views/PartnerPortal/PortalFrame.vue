<script setup lang="ts">
// The frame of the partner's side and of Maropost's side: a menu of its own, a top bar and the app's content
// frame. Their routes are `fullPage`, so App.vue draws none of the merchant's chrome; the drawer and the bar
// register with App's layout from inside its v-main, as the replica at /current does.
import { ref, watch } from 'vue'
import { useDisplay } from 'vuetify'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import MpHeader from '@/components/layout/MpHeader.vue'
import PartnerUserMenu from './PartnerUserMenu.vue'
import PlacesMenu from './PlacesMenu.vue'
import PortalSearch from './PortalSearch.vue'
import { useKeepClickedField } from '@/composables/useKeepClickedField'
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
  /** From edge to edge, above the page: what this visit is. */
  strip?(): unknown
  /** Before the user menu. */
  actions?(): unknown
}>()

useKeepClickedField()
const { mobileNavOpen, toggle } = useMobileNav()

// Narrow windows show the menu as icons and phones lay it over the page, as in App.vue. The choice is
// kept for this visit only, so it never changes the merchant app's own.
const { width, smAndDown } = useDisplay()
const drawer = ref(true)
const rail = ref(width.value < 1180)
/** Folded by the window and not by hand: it opens again with the window. */
let byWindow = rail.value
watch(() => width.value < 1180, (narrow) => {
  if (narrow && !rail.value) rail.value = byWindow = true
  else if (!narrow && byWindow) rail.value = byWindow = false
})
function foldByHand(on: boolean) {
  // The menu tells of every change, also the window's.
  if (on === rail.value) return
  rail.value = on
  byWindow = false
}
watch(() => width.value < 768, (phone) => { drawer.value = !phone })
</script>

<template>
  <AppSidebar v-model="drawer" :rail="rail" :temporary="smAndDown" :menu="menu" @update:rail="foldByHand" />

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
      <PlacesMenu />
    </template>
    <template #end><PartnerUserMenu :place="place" /></template>
  </MpHeader>

  <div id="portal-page" tabindex="-1" class="mp-content-frame">
    <div v-if="$slots.strip" class="portal-strip"><slot name="strip" /></div>
    <v-container fluid class="mp-main-shell"><slot /></v-container>
  </div>
</template>

<style scoped lang="scss">
@use '../../styles/appbar-parts';

/* Clips its corners without being a scroller, so a bar at the foot of a long form stays in sight.
   Where "Skip to main content" (App.vue) leads, it stops under the bar, not behind it. */
.mp-content-frame {
  overflow: clip;
  scroll-margin-top: calc(var(--mp-layout-appbarHeight) + var(--mp-space-4));
}

/* It stays in sight down a long page. On a phone it is too tall for that. */
@media (min-width: 600px) {
  .portal-strip {
    position: sticky;
    inset-block-start: var(--mp-layout-appbarHeight);
    z-index: var(--mp-zIndex-stickyHeader);
  }
}

.portal-start {
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
  min-width: 0;
  /* Clear of the button that folds the menu, which sits on the bar's edge. */
  margin-inline-start: var(--mp-space-8);
}

/* A narrow phone: seven buttons side by side, each with its own space inside. */
@media (max-width: 400px) {
  .portal-start {
    margin-inline-start: 0;
  }

  :deep(.mp-appbar-shell) {
    gap: 0;
    padding-inline: var(--mp-space-8) !important; /* over the utility on the element */
  }
}
</style>
