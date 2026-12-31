<script setup lang="ts">
import { computed } from 'vue'
import type { FunnelStep } from '@/partners/maropost'

// How many apps or customers got at least as far as each stage, and which share of the stage before went on. The bars
// are drawn against the first stage.

const props = defineProps<{
  steps: FunnelStep[]
  /** What the first stage counts: "All submissions". */
  first: string
}>()

const top = computed(() => props.steps[0]?.count ?? 0)
</script>

<template>
  <ol class="partner-funnel">
    <li v-for="step in steps" :key="step.stage" class="partner-funnel__step">
      <span class="partner-funnel__stage">{{ step.stage }}</span>
      <span class="mp-kpi-value">{{ step.count }}</span>
      <span class="partner-funnel__bar" aria-hidden="true"><span :style="{ width: top ? `${(step.count / top) * 100}%` : '0%' }" /></span>
      <span class="partner-funnel__share">{{ step.share === null ? first : `${step.share}% of the stage before` }}</span>
    </li>
  </ol>
</template>

<style scoped>
.partner-funnel {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: var(--mp-space-20) var(--mp-space-16);
  margin: 0;
  padding: var(--mp-space-8) 0 0;
  list-style: none;
}

.partner-funnel__step {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
}

.partner-funnel__stage {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
}

.partner-funnel__bar {
  height: var(--mp-space-8);
  overflow: hidden;
  border-radius: var(--mp-radius-full);
  background: var(--surface-secondary);
}

.partner-funnel__bar > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--accent-default);
}

.partner-funnel__share {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
