<script setup lang="ts">
import { computed } from 'vue'
import type { FunnelStep } from '@/partners/maropost'

// How many apps or customers got at least as far as each stage, a row each, and which share of the stage before that
// is. The bars are drawn against the first stage.

const props = defineProps<{ steps: FunnelStep[] }>()

const top = computed(() => props.steps[0]?.count ?? 0)
</script>

<template>
  <ol class="partner-funnel">
    <li v-for="(step, index) in steps" :key="step.stage">
      <span>{{ step.stage }}</span>
      <span class="partner-funnel__bar" aria-hidden="true"><span :style="{ width: top ? `${(step.count / top) * 100}%` : '0%' }" /></span>
      <strong>{{ step.count }}</strong>
      <span class="partner-funnel__share">{{ step.share === null || !steps[index - 1]!.count ? '' : `${step.share}% of ${steps[index - 1]!.count}` }}</span>
    </li>
  </ol>
</template>

<style scoped>
.partner-funnel {
  display: grid;
  grid-template-columns: max-content minmax(var(--mp-space-40), 1fr) max-content max-content;
  gap: var(--mp-space-14) var(--mp-space-12);
  margin: 0;
  padding: 0;
  font-size: var(--mp-fontSize-14);
  font-variant-numeric: tabular-nums;
  list-style: none;
}

.partner-funnel li {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: center;
}

.partner-funnel strong {
  font-weight: var(--mp-fontWeight-semibold);
  text-align: end;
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
