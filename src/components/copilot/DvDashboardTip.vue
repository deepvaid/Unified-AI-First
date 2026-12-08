<script setup lang="ts">
import { useId } from 'vue'

/**
 * DvDashboardTip — "New here?": points a first-time visitor on the Da Vinci page at "Go to dashboard",
 * the way into the application itself. A coachmark, not a modal: nothing is dimmed, focus stays where it
 * was, and the page goes on working under it.
 *
 * It hangs under its anchor: place it straight after the control it points at, inside a
 * `position: relative` wrapper around the two, so its buttons are the next Tab stops after that control.
 * It stays in the page whether open or not, because the polite live region has to be there before the
 * words arrive for a screen reader to say them.
 */
defineProps<{
  /** Whether the tip is showing. The host decides when, and remembers that it was seen. */
  open: boolean
}>()

const emit = defineEmits<{
  /** "Open dashboard". */
  openDashboard: []
  /** "Got it". */
  dismiss: []
}>()

const titleId = useId()
const bodyId = useId()
</script>

<template>
  <div class="dv-dashboard-tip">
    <p class="d-sr-only" aria-live="polite">
      {{ open ? 'New here? Want to see the main application? Open dashboard is the next button.' : '' }}
    </p>
    <div
      v-if="open"
      class="dv-dashboard-tip__card mp-enter"
      role="dialog"
      aria-modal="false"
      :aria-labelledby="titleId"
      :aria-describedby="bodyId"
    >
      <p :id="titleId" class="dv-dashboard-tip__title">New here?</p>
      <p :id="bodyId" class="dv-dashboard-tip__body">
        Want to see the main application? Click here to open the dashboard.
      </p>
      <div class="dv-dashboard-tip__actions">
        <v-btn color="primary" variant="flat" class="dv-dashboard-tip__btn" @click="emit('openDashboard')">
          Open dashboard
        </v-btn>
        <v-btn variant="text" class="dv-dashboard-tip__btn" @click="emit('dismiss')">Got it</v-btn>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Hangs under the wrapper it shares with its anchor, its end edge on the anchor's. */
.dv-dashboard-tip {
  position: absolute;
  inset-block-start: calc(100% + var(--mp-component-coachmark-offset));
  inset-inline-end: 0;
  z-index: 1;
}

/* The app's popover surface (see the global menu rule), with an arrow. */
.dv-dashboard-tip__card {
  position: relative;
  width: min(var(--mp-component-coachmark-width), calc(100vw - 2 * var(--mp-space-12)));
  padding: var(--mp-space-16);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-component-menu-radius);
  background: var(--surface-overlay);
  color: var(--on-surface);
  box-shadow: var(--elevation-overlay);
  text-align: start;
}

/* The arrow: a square turned on its corner, showing the two edges that meet at the top. */
.dv-dashboard-tip__card::before {
  content: '';
  position: absolute;
  top: calc(var(--mp-component-coachmark-arrowSize) / -2 - 1px);
  inset-inline-end: var(--mp-space-48);
  width: var(--mp-component-coachmark-arrowSize);
  height: var(--mp-component-coachmark-arrowSize);
  border: 1px solid var(--border-default);
  border-right: 0;
  border-bottom: 0;
  background: var(--surface-overlay);
  transform: rotate(45deg);
}

.dv-dashboard-tip__title {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.4;
}

.dv-dashboard-tip__body {
  margin: var(--mp-space-4) 0 var(--mp-space-12);
  font-size: var(--mp-fontSize-13);
  line-height: 1.5;
}

.dv-dashboard-tip__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
}

/* A first-time visitor on a phone: both buttons are a full touch target. */
.dv-dashboard-tip__actions .dv-dashboard-tip__btn {
  height: var(--mp-component-coachmark-touchTarget);
}

@media (max-width: 560px) {
  .dv-dashboard-tip__card {
    padding: var(--mp-space-12);
  }

  .dv-dashboard-tip__body {
    margin-bottom: var(--mp-space-8);
  }
}
</style>
