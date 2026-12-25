<script setup lang="ts">
import { computed, useId } from 'vue'

/**
 * DemoTourCard — the card of a guided tour (src/tour/tour.ts). It offers the tour, then names
 * each step as the visitor is taken from page to page, and closes with where to go next.
 *
 * Not a modal: nothing is dimmed, focus stays where it was and the page works under it. The
 * host docks it at the bottom of the window (`DemoTourHost`); the card itself only draws.
 * A step change is announced politely. It can be shrunk to a pill, out of the page's way.
 */
const props = withDefaults(defineProps<{
  /** `offer`: before the tour starts. `step`: on a step. `closing`: after the last one. */
  mode: 'offer' | 'step' | 'closing'
  /** "B2B tour". */
  tourName: string
  title: string
  body: string
  /** "3 of 7", on a step. */
  count?: string
  /** Whose screen the step is on: "Storefront" or "Admin". */
  actor?: string
  side?: string
  /** What the tour did for the visitor on this step ("You are signed in as …"). */
  note?: string
  /** Shrunk to its pill. */
  small?: boolean
  /** The first step: there is nothing to go back to. */
  first?: boolean
  /** The last step: the next button finishes the tour. */
  last?: boolean
  /** The visitor left the step's page: the card says so and offers the way back to it. */
  away?: boolean
}>(), {
  count: '',
  side: '',
  note: '',
  small: false,
  first: false,
  last: false,
  away: false,
})

const emit = defineEmits<{
  start: []
  /** "Not now", on the offer. */
  decline: []
  back: []
  next: []
  /** The step's own page again, after going elsewhere. */
  return: []
  /** Shrink to the pill (`true`) or open again. */
  resize: [small: boolean]
  /** End the tour: the card goes away. */
  end: []
  /** A place to go after the tour. */
  explore: [where: 'dashboard' | 'da-vinci' | 'whats-new']
}>()

const titleId = useId()
const bodyId = useId()

/** "B2B tour · 3 of 7 · Admin". */
const eyebrow = computed(() => [props.tourName, props.mode === 'step' ? props.count : '', props.mode === 'step' ? props.side : ''].filter(Boolean).join(' · '))
/** What a screen reader hears when the step changes. */
const announcement = computed(() => (props.mode === 'offer' ? '' : `${eyebrow.value}. ${props.actor || ''} ${props.title}. ${props.body} ${props.note}`.trim()))
</script>

<template>
  <div class="demo-tour">
    <p class="d-sr-only" aria-live="polite">{{ announcement }}</p>

    <!-- Shrunk: one pill that opens the card again. -->
    <button
      v-if="small"
      type="button"
      class="demo-tour__pill"
      :aria-label="`${eyebrow}: ${title}. Open the tour card`"
      @click="emit('resize', false)"
    >
      <v-icon size="16" aria-hidden="true">route</v-icon>
      <span>{{ mode === 'step' ? `${actor || tourName} · ${count}` : tourName }}</span>
      <v-icon size="16" aria-hidden="true">chevron-up</v-icon>
    </button>

    <section
      v-else
      class="demo-tour__card mp-enter"
      role="region"
      :aria-labelledby="titleId"
      :aria-describedby="bodyId"
    >
      <div class="demo-tour__head">
        <p class="demo-tour__eyebrow">
          <v-icon size="14" aria-hidden="true">route</v-icon>
          {{ eyebrow }}
          <v-chip v-if="actor" size="x-small" color="primary" class="flex-shrink-0">{{ actor }}</v-chip>
        </p>
        <div class="demo-tour__tools">
          <v-btn
            v-if="mode !== 'offer'"
            icon="chevron-down"
            variant="text"
            size="small"
            aria-label="Shrink the tour card"
            @click="emit('resize', true)"
          />
          <v-btn
            icon="x"
            variant="text"
            size="small"
            :aria-label="mode === 'offer' ? 'Not now' : 'End the tour'"
            @click="mode === 'offer' ? emit('decline') : emit('end')"
          />
        </div>
      </div>

      <p :id="titleId" class="demo-tour__title">{{ title }}</p>
      <p :id="bodyId" class="demo-tour__body">{{ away && mode === 'step' ? 'You left this step’s page. Go back to it, or carry on with the next step.' : body }}</p>
      <p v-if="note" class="demo-tour__note">
        <v-icon size="16" aria-hidden="true">info</v-icon>
        <span>{{ note }}</span>
      </p>

      <div v-if="mode === 'offer'" class="demo-tour__actions">
        <v-btn color="primary" variant="flat" class="demo-tour__btn" @click="emit('start')">Start the {{ tourName }}</v-btn>
        <v-btn variant="text" class="demo-tour__btn" @click="emit('decline')">Not now</v-btn>
      </div>

      <div v-else-if="mode === 'step'" class="demo-tour__actions">
        <v-btn v-if="away" variant="outlined" class="demo-tour__btn" @click="emit('return')">Return to this step</v-btn>
        <v-btn v-else variant="text" class="demo-tour__btn" :disabled="first" @click="emit('back')">Back</v-btn>
        <v-btn color="primary" variant="flat" class="demo-tour__btn demo-tour__btn--main" @click="emit('next')">
          {{ last ? 'Finish' : 'Next' }}
        </v-btn>
      </div>

      <div v-else class="demo-tour__actions demo-tour__actions--stack">
        <v-btn color="primary" variant="flat" class="demo-tour__btn" prepend-icon="layout-dashboard" @click="emit('explore', 'dashboard')">Open the dashboard</v-btn>
        <v-btn variant="outlined" class="demo-tour__btn" prepend-icon="mic" @click="emit('explore', 'da-vinci')">Talk to Da Vinci</v-btn>
        <v-btn variant="outlined" class="demo-tour__btn" prepend-icon="sparkles" @click="emit('explore', 'whats-new')">See what’s new</v-btn>
        <v-btn variant="text" class="demo-tour__btn" @click="emit('back')">Back to the last step</v-btn>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* The app's popover surface (as the coachmark), whatever page is under it: the storefront's
   own theme does not reach it. Every painted part sets its own text colour. */
.demo-tour__card {
  width: min(var(--mp-component-coachmark-width), calc(100vw - 2 * var(--mp-space-12)));
  padding: var(--mp-space-16);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-component-menu-radius);
  background: var(--surface-overlay);
  color: var(--on-surface);
  box-shadow: var(--elevation-overlay);
  font-family: var(--mp-fontFamily-base, inherit);
  text-align: start;
}

.demo-tour__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8);
  /* The two icon buttons sit in the card's corner, not inset by their own padding. */
  margin: calc(-1 * var(--mp-space-8)) calc(-1 * var(--mp-space-8)) 0 0;
}

.demo-tour__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.4;
}

.demo-tour__tools {
  display: flex;
  flex: none;
}

.demo-tour__title {
  margin: var(--mp-space-4) 0 0;
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.4;
}

.demo-tour__body {
  margin: var(--mp-space-4) 0 0;
  font-size: var(--mp-fontSize-13);
  line-height: 1.5;
}

.demo-tour__note {
  display: flex;
  gap: var(--mp-space-6);
  margin: var(--mp-space-8) 0 0;
  padding: var(--mp-space-8);
  border-radius: var(--mp-component-chip-radius);
  background: var(--accent-container);
  color: var(--accent-on-container);
  font-size: var(--mp-fontSize-13);
  line-height: 1.4;
}

.demo-tour__note .v-icon {
  flex: none;
  margin-top: var(--mp-space-2);
}

.demo-tour__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  margin-top: var(--mp-space-12);
}

.demo-tour__actions--stack {
  flex-direction: column;
}

/* Someone on a phone: every button is a full touch target. */
.demo-tour__actions .demo-tour__btn {
  height: var(--mp-component-coachmark-touchTarget);
}

.demo-tour__btn--main {
  flex: 1;
}

.demo-tour__pill {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-8);
  min-height: var(--mp-component-coachmark-touchTarget);
  padding: 0 var(--mp-space-16);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-full);
  background: var(--surface-overlay);
  color: var(--on-surface);
  box-shadow: var(--elevation-overlay);
  font-family: var(--mp-fontFamily-base, inherit);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  cursor: pointer;
}

.demo-tour__pill:focus-visible {
  outline: 2px solid var(--accent-default);
  outline-offset: 2px;
}
</style>
