<script setup lang="ts">
import { computed } from 'vue'
import { swatchesOf, type Brand } from '@/storeMaker/brand'
import { brandVars } from './brandVars'

/**
 * DvBrandCard — a brand Da Vinci made, on one card: the name set in the brand's own lettering on
 * its own color, the other colors beside it, and what the brand stands for in three lines. Shown in
 * the conversation each time the brand changes; `size="sm"` is the board alone, for the brief panel.
 */
const props = withDefaults(defineProps<{
  brand: Brand
  /** 'sm': the board alone. 'md': the board, what it stands for, and the way to the brand book. */
  size?: 'sm' | 'md'
}>(), { size: 'md' })

const emit = defineEmits<{
  /** "Open the brand book". */
  open: []
}>()

/** The colors beside the name: the brand's own is the board itself, and the page is the card. */
const beside = computed(() => swatchesOf(props.brand).filter((swatch) => ['pop', 'soft', 'ink'].includes(swatch.job)))
const facts = computed(() => [
  { label: 'For', value: props.brand.audience },
  { label: 'Feel', value: props.brand.feel },
  { label: 'Lettering', value: props.brand.headingFont === props.brand.bodyFont ? props.brand.headingFont : `${props.brand.headingFont}, with ${props.brand.bodyFont} for text` },
])
</script>

<template>
  <article class="dv-brand-card" :class="`dv-brand-card--${size}`" :style="brandVars(brand)" :aria-label="`The ${brand.name} brand`">
    <div class="dv-brand-card__board">
      <div class="dv-brand-card__sign">
        <p class="dv-brand-card__name">{{ brand.name }}</p>
        <p v-if="size === 'md'" class="dv-brand-card__tagline">{{ brand.tagline }}</p>
      </div>
      <ul class="dv-brand-card__colors" aria-label="Colors">
        <li v-for="swatch in beside" :key="swatch.job" :class="`dv-brand-card__color--${swatch.job}`">
          <span :class="{ 'd-sr-only': size === 'sm' }">{{ swatch.name }}</span>
        </li>
      </ul>
    </div>
    <template v-if="size === 'md'">
      <dl class="dv-brand-card__facts">
        <div v-for="fact in facts" :key="fact.label">
          <dt>{{ fact.label }}</dt>
          <dd>{{ fact.value }}</dd>
        </div>
      </dl>
      <footer class="dv-brand-card__foot">
        <v-btn variant="text" size="small" append-icon="arrow-right" class="dv-brand-card__open" @click="emit('open')">Open the brand book</v-btn>
      </footer>
    </template>
  </article>
</template>

<style scoped>
.dv-brand-card {
  container-type: inline-size;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
}

/* The board: the name on the brand's color, its other colors stacked beside it like paint chips. */
.dv-brand-card__board {
  display: grid;
  grid-template-columns: minmax(0, 1fr) min(28%, var(--mp-component-brandBoard-chipWidth));
  min-height: var(--mp-component-brandBoard-minHeight);
}

.dv-brand-card__sign {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: var(--mp-space-8);
  min-width: 0;
  padding: var(--mp-component-card-padding);
  background: var(--bk-main);
  color: var(--bk-on-main);
}

.dv-brand-card__name {
  margin: 0;
  font-family: var(--bk-heading);
  font-size: clamp(var(--mp-fontSize-32), 7cqi, var(--mp-fontSize-48));
  font-weight: var(--bk-heading-weight);
  line-height: 1.02;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
  text-wrap: balance;
}

.dv-brand-card__tagline {
  margin: 0;
  font-family: var(--bk-body);
  font-size: var(--mp-fontSize-15);
  line-height: var(--mp-lineHeight-normal);
  text-wrap: pretty;
}

.dv-brand-card__colors {
  display: grid;
  grid-template-rows: 2fr 1.3fr 1fr;
  margin: 0;
  padding: 0;
  list-style: none;
  font-family: var(--bk-body);
  font-size: var(--mp-fontSize-12);
  line-height: 1.25;
}

.dv-brand-card__colors li {
  display: flex;
  align-items: flex-end;
  min-width: 0;
  padding: var(--mp-space-8) var(--mp-space-10);
}

.dv-brand-card__color--pop {
  background: var(--bk-pop);
  color: var(--bk-on-pop);
}

.dv-brand-card__color--soft {
  background: var(--bk-soft);
  color: var(--bk-ink);
}

.dv-brand-card__color--ink {
  background: var(--bk-ink);
  color: var(--bk-on-ink);
}

.dv-brand-card__facts {
  display: grid;
  gap: var(--mp-space-10);
  margin: 0;
  padding: var(--mp-component-card-padding) var(--mp-component-card-padding) var(--mp-space-8);
}

.dv-brand-card__facts > div {
  display: grid;
  grid-template-columns: var(--mp-space-64) minmax(0, 1fr);
  gap: var(--mp-space-12);
  align-items: baseline;
}

.dv-brand-card__facts dt {
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
  line-height: 1.5;
}

.dv-brand-card__facts dd {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  line-height: var(--mp-lineHeight-normal);
}

.dv-brand-card__foot {
  padding: 0 var(--mp-space-8) var(--mp-space-10);
}

/* The board alone, in the brief panel. */
.dv-brand-card--sm {
  border-radius: var(--mp-radius-12);
}

.dv-brand-card--sm .dv-brand-card__board {
  grid-template-columns: minmax(0, 1fr) var(--mp-component-brandBoard-chipWidthCompact);
  min-height: var(--mp-component-brandBoard-minHeightCompact);
}

.dv-brand-card--sm .dv-brand-card__sign {
  padding: var(--mp-space-12);
}

.dv-brand-card--sm .dv-brand-card__name {
  font-size: var(--mp-fontSize-20);
}
</style>
