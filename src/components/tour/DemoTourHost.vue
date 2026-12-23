<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useLayout } from 'vuetify'
import { useDemoTourNav, useDemoTourStore } from '@/stores/useDemoTour'
import DemoTourCard from './DemoTourCard.vue'

/**
 * DemoTourHost — docks the tour card at the bottom of the window, on every page, and wires
 * it to the tour (src/stores/useDemoTour.ts). Mounted once, in App.vue.
 *
 * The card sits at the start edge of the page's own area: clear of the admin's sidebar, the
 * store's chat button and the copilot drawer, which are at the sides it is not on. A store's
 * checkout has its form down that edge and nothing at the other, so there it sits at the end,
 * still clear of the drawer.
 * On the Da Vinci page an offered tour is that page's own button, so the card waits.
 */
const tour = useDemoTourStore()
const nav = useDemoTourNav()
const route = useRoute()
const { mainRect } = useLayout()
onMounted(() => nav.tidy())

/** The plans page has its packages at the start and the order at the end, and checkout its form: there it sits over the order. */
const ORDER_AT_END = new Set(['Plans', 'Checkout'])
const atEnd = computed(() => !!route.meta.minimalChrome || ORDER_AT_END.has(String(route.name)))
const shown = computed(() => !!tour.progress && !(tour.isOffered && route.name === 'DaVinciExperience'))
const mode = computed(() => (tour.progress?.status === 'offered' ? 'offer' : tour.progress?.status === 'finished' ? 'closing' : 'step'))
const title = computed(() => (mode.value === 'offer' ? `Take the ${tour.tour!.name}` : mode.value === 'closing' ? tour.tour!.closing.title : tour.step!.title))
const actor = computed(() => {
  if (!tour.step || (tour.tour?.id !== 'company' && tour.tour?.id !== 'b2b')) return ''
  if (tour.step.id === 'store') return 'Visitor'
  if (tour.step.side === 'Admin') return 'Merchant'
  if (tour.step.review === 'rejected') return 'Greg · Applicant'
  if (tour.step.review) return tour.step.review === 'approval' ? 'Nina · Admin' : 'Nina · Applicant'
  return tour.buyerLabel || 'Buyer'
})
const body = computed(() => (mode.value === 'offer' ? tour.tour!.pitch : mode.value === 'closing' ? tour.tour!.closing.body : tour.step!.body))
</script>

<template>
  <div v-if="shown" class="demo-tour-host" :class="{ 'demo-tour-host--end': atEnd }" :style="{ '--demo-tour-start': `${mainRect.left}px`, '--demo-tour-end': `${mainRect.right}px` }">
    <DemoTourCard
      :mode="mode"
      :tour-name="tour.tour!.name"
      :title="title"
      :body="body"
      :count="tour.count"
      :side="actor ? '' : tour.step?.side"
      :actor="actor"
      :note="mode === 'step' ? tour.note : ''"
      :small="tour.progress!.small"
      :first="tour.progress!.step === 0"
      :last="tour.progress!.step === tour.tour!.steps.length - 1"
      @start="nav.start"
      @decline="nav.end"
      @back="nav.back"
      @next="nav.next"
      @resize="tour.resize"
      @end="nav.end"
      @explore="nav.explore"
    />
  </div>
</template>

<style scoped>
/* Above the page and its bulk bar, under menus, dialogs and toasts. */
.demo-tour-host {
  position: fixed;
  inset-block-end: calc(var(--mp-space-16) + var(--sf-bottom-bar, 0px));
  inset-inline-start: calc(var(--demo-tour-start, 0px) + var(--mp-space-16));
  z-index: calc(var(--mp-zIndex-navSidebarTogglePill) + 1);
  max-width: calc(100vw - 2 * var(--mp-space-12));
}

.demo-tour-host--end {
  inset-inline: auto calc(var(--demo-tour-end, 0px) + var(--mp-space-16));
}

@media (max-width: 600px) {
  .demo-tour-host,
  .demo-tour-host--end {
    inset-block-end: calc(var(--mp-space-12) + var(--sf-bottom-bar, 0px));
    inset-inline: var(--mp-space-12) auto;
  }
}

/* A page's bulk bar takes the foot of the window while rows are selected: the card moves up. */
body:has(.mp-floating-bulk-bar.is-visible) .demo-tour-host {
  inset-block: var(--mp-space-12) auto;
}
</style>
