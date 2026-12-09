<script setup lang="ts">
import { computed } from 'vue'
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
 * checkout has its form down that edge and nothing at the other, so there it sits at the end.
 * On the Da Vinci page an offered tour is that page's own button, so the card waits.
 */
const tour = useDemoTourStore()
const nav = useDemoTourNav()
const route = useRoute()
const { mainRect } = useLayout()

const atEnd = computed(() => !!route.meta.minimalChrome)
const shown = computed(() => !!tour.progress && !(tour.isOffered && route.name === 'DaVinciExperience'))
const mode = computed(() => (tour.progress?.status === 'offered' ? 'offer' : tour.progress?.status === 'finished' ? 'closing' : 'step'))
const title = computed(() => (mode.value === 'offer' ? `Take the ${tour.tour!.name}` : mode.value === 'closing' ? tour.tour!.closing.title : tour.step!.title))
const body = computed(() => (mode.value === 'offer' ? tour.tour!.pitch : mode.value === 'closing' ? tour.tour!.closing.body : tour.step!.body))
</script>

<template>
  <div v-if="shown" class="demo-tour-host" :class="{ 'demo-tour-host--end': atEnd }" :style="{ '--demo-tour-start': `${mainRect.left}px` }">
    <DemoTourCard
      :mode="mode"
      :tour-name="tour.tour!.name"
      :title="title"
      :body="body"
      :count="tour.count"
      :side="tour.step?.side"
      :note="mode === 'step' ? tour.note : ''"
      :small="tour.progress!.small"
      :first="tour.progress!.step === 0"
      :last="tour.progress!.step === tour.tour!.steps.length - 1"
      @start="nav.start"
      @decline="tour.end"
      @back="nav.back"
      @next="nav.next"
      @resize="tour.resize"
      @end="tour.end"
      @explore="nav.explore"
    />
  </div>
</template>

<style scoped>
/* Above the page and its bulk bar, under menus, dialogs and toasts. */
.demo-tour-host {
  position: fixed;
  inset-block-end: var(--mp-space-16);
  inset-inline-start: calc(var(--demo-tour-start, 0px) + var(--mp-space-16));
  z-index: calc(var(--mp-zIndex-navSidebarTogglePill) + 1);
  max-width: calc(100vw - 2 * var(--mp-space-12));
}

.demo-tour-host--end {
  inset-inline: auto var(--mp-space-16);
}

@media (max-width: 600px) {
  .demo-tour-host,
  .demo-tour-host--end {
    inset-block-end: var(--mp-space-12);
    inset-inline: var(--mp-space-12) auto;
  }
}
</style>
