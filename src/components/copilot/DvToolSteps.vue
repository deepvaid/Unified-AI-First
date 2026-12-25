<script setup lang="ts">
import { computed, ref } from 'vue'

export interface DvToolStep {
  label: string
  icon?: string
  status?: 'pending' | 'running' | 'done'
}

const props = withDefaults(
  defineProps<{
    steps: DvToolStep[]
    /** Start expanded. */
    defaultOpen?: boolean
  }>(),
  {
    defaultOpen: false,
  },
)

const open = ref(props.defaultOpen)

/** Still at work: the steps themselves are shown, with nothing to open. */
const anyRunning = computed(() => props.steps.some((s) => s.status === 'running'))
</script>

<template>
  <div v-if="steps.length" class="dv-toolsteps">
    <button
      v-if="!anyRunning"
      type="button"
      class="dv-toolsteps__toggle"
      :aria-expanded="open"
      @click="open = !open"
    >
      How I got this
      <v-icon size="14" class="dv-toolsteps__chevron">{{ open ? 'chevron-up' : 'chevron-down' }}</v-icon>
    </button>

    <ul v-if="open || anyRunning" class="dv-toolsteps__list">
      <li
        v-for="(step, idx) in steps"
        :key="`${idx}-${step.label}`"
        class="dv-toolsteps__step"
        :class="`dv-toolsteps__step--${step.status ?? 'done'}`"
      >
        <span class="dv-toolsteps__step-icon" aria-hidden="true">
          <span v-if="step.status === 'running'" class="dv-toolsteps__dot"></span>
          <v-icon v-else size="14">{{ step.status === 'done' || !step.status ? 'check' : (step.icon ?? 'wrench') }}</v-icon>
        </span>
        {{ step.label }}
      </li>
    </ul>
  </div>
</template>

<style scoped>
.dv-toolsteps {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
}

.dv-toolsteps__toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-4);
  align-self: flex-start;
  min-height: var(--mp-space-24);
  padding: 0;
  border: none;
  border-radius: var(--mp-radius-4);
  background: transparent;
  font-size: var(--mp-fontSize-12);
  color: rgb(var(--v-theme-on-surface-variant));
  cursor: pointer;
  transition: color 120ms ease;
}

.dv-toolsteps__toggle:hover {
  color: rgb(var(--v-theme-on-surface));
}

.dv-toolsteps__toggle:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.dv-toolsteps__chevron {
  opacity: 0.7;
}

.dv-toolsteps__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
}

.dv-toolsteps__step {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  font-size: var(--mp-fontSize-12);
  color: rgb(var(--v-theme-on-surface-variant));
}

.dv-toolsteps__step--running {
  color: rgb(var(--v-theme-on-surface));
  font-weight: 500;
}

.dv-toolsteps__step--pending {
  opacity: 0.55;
}

.dv-toolsteps__step-icon {
  display: inline-grid;
  place-items: center;
  width: var(--mp-space-20);
  height: var(--mp-space-20);
  flex-shrink: 0;
}

.dv-toolsteps__step--done .dv-toolsteps__step-icon {
  color: var(--dv-accent);
}

.dv-toolsteps__dot {
  width: var(--mp-space-8);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
  background: var(--dv-accent);
  animation: dvToolStepPulse 1.2s ease-in-out infinite;
}

@keyframes dvToolStepPulse {
  0%, 100% { opacity: 0.5; transform: scale(0.9); }
  50% { opacity: 1; transform: scale(1.1); }
}

@media (prefers-reduced-motion: reduce) {
  .dv-toolsteps__dot {
    animation: none;
  }
}
</style>
