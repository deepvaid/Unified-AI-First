<script setup lang="ts">
// A product's prices by quantity, drawn as steps down from its usual price: each bar is as tall as the price it stands
// for, so a deal reads at a glance and a step that is hardly cheaper looks it. Small, it is a mark in a row and says
// nothing to a screen reader: the row has the words. The figures are worked out in src/b2b/quantity.ts.
import { computed } from 'vue'
import { breaksOf } from '@/b2b/quantity'
import type { ItemTerms } from '@/b2b/quantity'
import { parseDecimal, zero } from '@/maropay/money'
import { formatStorePrice } from '@/storefront/price'

const props = withDefaults(defineProps<{
  terms: ItemTerms
  size?: 'sm' | 'md'
  /** The store's way of writing an amount ("sv-SE"). */
  locale?: string
}>(), { size: 'md', locale: undefined })

const money = (price: string) => formatStorePrice(parseDecimal(price, props.terms.currency) ?? zero(props.terms.currency), props.locale)
const steps = computed(() => breaksOf(props.terms))
const top = computed(() => Math.max(Number(props.terms.usual), ...steps.value.map(({ price }) => Number(price)), 0.01))
const tall = (price: string) => ({ height: `${Math.max(6, Math.round((Number(price) / top.value) * 100))}%` })
</script>

<template>
  <div v-if="size === 'sm'" class="steps steps--sm" aria-hidden="true">
    <span class="steps__bar steps__bar--usual" :style="tall(terms.usual)" />
    <span v-for="step in steps.slice(0, 5)" :key="step.from" class="steps__bar" :style="tall(step.price)" />
  </div>
  <ol v-else class="steps steps--md" aria-label="What one costs">
    <li class="steps__col">
      <span class="steps__price steps__price--usual">{{ money(terms.usual) }}</span>
      <span class="steps__well"><span class="steps__bar steps__bar--usual" :style="tall(terms.usual)" /></span>
      <span class="steps__from">Usual price</span>
    </li>
    <li v-for="(step, index) in steps" :key="index" class="steps__col">
      <span class="steps__price">{{ money(step.price) }}</span>
      <span class="steps__well"><span class="steps__bar" :style="tall(step.price)" /></span>
      <span class="steps__from">From {{ step.from }}</span>
    </li>
  </ol>
</template>

<style scoped lang="scss">
.steps {
  display: flex;
  align-items: flex-end;
  margin: 0;
  padding: 0;
  list-style: none;
}

.steps--sm {
  flex: none;
  gap: var(--mp-space-2);
  width: var(--mp-space-48);
  height: var(--mp-space-28);
}

.steps--sm .steps__bar {
  flex: 1 1 0;
}

.steps--md {
  gap: var(--mp-space-8);
}

.steps__col {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-4);
}

.steps__well {
  display: flex;
  align-items: flex-end;
  height: var(--mp-space-80);
}

.steps__bar {
  display: block;
  width: 100%;
  border-radius: var(--mp-radius-4) var(--mp-radius-4) 0 0;
  background: var(--accent-default);
  transition: height var(--mp-motion-duration-fast) ease;
}

.steps--md .steps__bar {
  border-top: 2px solid var(--accent-default);
  background: var(--accent-container);
}

.steps .steps__bar--usual {
  border-top-color: var(--border-default);
  background: var(--surface-secondary);
}

.steps--sm .steps__bar--usual {
  background: var(--border-default);
}

.steps__price {
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.steps__price--usual {
  color: var(--text-muted);
  font-weight: 500;
}

.steps__from {
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
  border-top: 1px solid var(--border-subtle);
  padding-top: var(--mp-space-4);
}

@media (prefers-reduced-motion: reduce) {
  .steps__bar {
    transition: none;
  }
}
</style>
