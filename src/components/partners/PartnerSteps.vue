<script setup lang="ts">
// Where something stands on its way, from top to bottom: an app through its review, a referral on its
// way to becoming a customer. A step is done, the one it is at, still to come, or where it stopped.
// `appSteps` and `referralSteps` (src/partners/steps.ts) make them.

import type { PartnerStep } from '@/partners/steps'

defineProps<{ steps: PartnerStep[] }>()

const SAID: Record<PartnerStep['state'], string> = { done: 'done', current: 'now', todo: 'not yet', stopped: 'needs attention' }
</script>

<template>
  <ol class="partner-steps">
    <li v-for="step in steps" :key="step.title" class="partner-steps__step" :class="`is-${step.state}`" :aria-current="step.state === 'current' || step.state === 'stopped' ? 'step' : undefined">
      <span class="partner-steps__disc" aria-hidden="true">
        <v-icon v-if="step.state === 'done'" size="14">check</v-icon>
        <v-icon v-else-if="step.state === 'stopped'" size="14">triangle-alert</v-icon>
      </span>
      <div class="partner-steps__body">
        <div class="partner-steps__head">
          <span class="partner-steps__title">{{ step.title }}<span class="d-sr-only">, {{ SAID[step.state] }}</span></span>
          <span v-if="step.when" class="partner-steps__when">{{ step.when }}</span>
        </div>
        <p v-if="step.detail" class="partner-steps__detail">{{ step.detail }}</p>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.partner-steps {
  margin: 0;
  padding: 0;
  font-size: var(--mp-fontSize-14);
  list-style: none;
}

.partner-steps__step {
  position: relative;
  display: flex;
  gap: var(--mp-space-12);
  padding-bottom: var(--mp-space-20);
}

.partner-steps__step:last-child {
  padding-bottom: 0;
}

/* The line to the next step, from under the disc. */
.partner-steps__step:not(:last-child)::before {
  content: '';
  position: absolute;
  top: var(--mp-space-24);
  bottom: 0;
  left: 11px;
  width: 2px;
  background: var(--border-default);
}

.partner-steps__step.is-done:not(:last-child)::before {
  background: var(--accent-default);
}

.partner-steps__disc {
  display: inline-grid;
  z-index: 1;
  flex: none;
  place-items: center;
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  border: 2px solid var(--border-default);
  border-radius: var(--mp-radius-full);
  background: var(--surface-primary);
  color: var(--on-surface-muted);
}

.is-done .partner-steps__disc {
  border-color: var(--accent-default);
  background: var(--accent-default);
  color: var(--accent-on);
}

.is-current .partner-steps__disc {
  border-color: var(--accent-default);
  box-shadow: inset 0 0 0 4px var(--surface-primary);
  background: var(--accent-default);
}

.is-stopped .partner-steps__disc {
  border-color: var(--neg);
  background: var(--neg);
  color: var(--on-neg);
}

.partner-steps__body {
  flex: 1 1 auto;
  min-width: 0;
}

.partner-steps__head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 var(--mp-space-12);
  min-height: var(--mp-space-24);
  align-items: center;
}

.partner-steps__title {
  min-width: 0;
  font-weight: var(--mp-fontWeight-medium);
  overflow-wrap: break-word;
}

.is-todo .partner-steps__title {
  color: var(--on-surface-muted);
  font-weight: var(--mp-fontWeight-regular);
}

.partner-steps__when,
.partner-steps__detail {
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  overflow-wrap: break-word;
}
</style>
