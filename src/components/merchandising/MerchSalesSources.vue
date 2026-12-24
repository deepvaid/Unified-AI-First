<script setup lang="ts">
import { computed } from 'vue'

// Where a store's sales came from: one bar cut to each source's part, and the sources under it in
// words and money. The words carry it; the bar is hidden from assistive tech.

export interface SalesSource {
  label: string
  amount: number
  /** "$19,822" */
  value: string
  /** A token: `var(--accent-default)`. */
  color: string
}

const props = defineProps<{ sources: SalesSource[] }>()

const total = computed(() => props.sources.reduce((sum, source) => sum + source.amount, 0))
</script>

<template>
  <div>
    <div class="sources__bar" aria-hidden="true">
      <span v-for="source in sources" :key="source.label" :style="{ flexBasis: `${(source.amount / total) * 100}%`, background: source.color }" />
    </div>
    <ul class="sources__list" aria-label="Where this store’s sales came from">
      <li v-for="source in sources" :key="source.label">
        <span class="sources__dot" :style="{ background: source.color }" aria-hidden="true" />
        <span>{{ source.label }}</span>
        <strong>{{ source.value }}</strong>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.sources__bar {
  display: flex;
  gap: var(--mp-space-2);
  height: var(--mp-space-8);
}

.sources__bar span {
  min-width: var(--mp-space-4);
  border-radius: var(--mp-radius-4);
}

.sources__list {
  margin: var(--mp-space-12) 0 0;
  padding: 0;
  list-style: none;
  font-size: var(--mp-fontSize-13);
}

.sources__list li {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  min-height: var(--mp-space-28);
}

.sources__list strong {
  margin-inline-start: auto;
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
}

.sources__dot {
  width: var(--mp-space-8);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
}
</style>
