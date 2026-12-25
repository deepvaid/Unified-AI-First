<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useDisplay, useLayout } from 'vuetify'
import { useCopilotStore } from '@/stores/useCopilot'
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
 * On the Da Vinci page an offered tour is that page's own button, so the card waits. It also waits
 * where it would lie on Da Vinci's message box, at the foot of the window: on the full conversation,
 * on the Da Vinci page below desktop, and on a phone while Da Vinci is open over the page.
 */
const tour = useDemoTourStore()
const nav = useDemoTourNav()
const route = useRoute()
const { mainRect } = useLayout()
onMounted(() => nav.tidy())
const { width, mdAndDown } = useDisplay()
const copilot = useCopilotStore()

/** The plans page has its packages at the start and the order at the end, and checkout its form: there it sits over the order. */
const ORDER_AT_END = new Set(['Plans', 'Checkout'])
const atEnd = computed(() => !!route.meta.minimalChrome || ORDER_AT_END.has(String(route.name)))
// Narrower than an upright tablet, the card and Da Vinci's drawer do not fit side by side.
const narrow = computed(() => width.value < 744)
const waits = computed(() => route.name === 'DaVinciCopilot'
  || (route.name === 'DaVinciExperience' && (tour.isOffered || mdAndDown.value))
  || (narrow.value && copilot.isOpen))
const shown = computed(() => !!tour.progress && !waits.value)
// A tour started from Da Vinci there: its drawer makes way for the first step.
watch(() => tour.progress, (progress) => {
  if (progress && narrow.value) copilot.close()
})
/** The card goes with its button: the keyboard goes on to the page. */
async function end() {
  await nav.end()
  if (tour.progress) return // They stay on a page with changes to save, and the tour with them.
  document.getElementById('main-content')?.focus({ preventScroll: true })
}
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
      @decline="end"
      :away="nav.away.value"
      @back="nav.back"
      @next="nav.next"
      @return="nav.returnToStep"
      @resize="tour.resize"
      @end="end"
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

/* A wizard's buttons are fixed to the foot of the window: the card sits above them, as steps ask to press them. */
body:has(.mp-wizard-shell__foot) .demo-tour-host {
  inset-block-end: calc(var(--mp-space-16) + var(--mp-space-80));
}

/* The menu open over the page (a phone, an upright tablet) is as tall as the window: the card would lie on
   its last modules, so it waits until the menu closes. */
body:has(.mp-sidebar.v-navigation-drawer--temporary.v-navigation-drawer--active) .demo-tour-host {
  visibility: hidden;
}
</style>
