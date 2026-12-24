<script setup lang="ts">
import { computed } from 'vue'
import MpIllustration from '@/components/MpIllustration.vue'

// The product being written, as a shopper will meet it: its tile in the shop, filling in as the
// form does. An empty part shows where it will go, so the merchant sees what is still missing.

export interface PreviewOption {
  name: string
  values: string[]
  /** A colour per value: the option shows as swatches. */
  swatches?: Record<string, string>
}

const props = defineProps<{
  title: string
  subtitle?: string
  description?: string
  image?: string
  /** "From $49.00"; empty until there is a price. */
  price?: string
  options?: PreviewOption[]
  /** Where it will be sold. */
  storeName?: string
}>()

const SHOWN = 5
const shownOptions = computed(() => (props.options ?? []).filter((option) => option.values.length).slice(0, 3))
const swatchOf = (option: PreviewOption, value: string) => option.swatches?.[value]
</script>

<template>
  <figure class="shop-preview">
    <figcaption class="shop-preview__caption"><v-icon size="16">eye</v-icon>What shoppers see{{ storeName ? ` in ${storeName}` : '' }}</figcaption>
      <!-- A shop is light whatever the admin's theme. -->
      <div class="shop-preview__tile mp-force-light">
        <div class="shop-preview__media" :class="{ 'shop-preview__media--filled': image }">
          <img v-if="image" :src="image" :alt="title ? `Main picture of ${title}` : 'Main picture'">
          <div v-else class="shop-preview__empty">
            <MpIllustration name="empty-products" size="sm" />
            <span>Your main picture</span>
          </div>
        </div>
        <div class="shop-preview__body">
          <strong class="shop-preview__title" :class="{ 'shop-preview--missing': !title }">{{ title || 'Product title' }}</strong>
          <span v-if="subtitle" class="shop-preview__muted">{{ subtitle }}</span>
          <span class="shop-preview__price" :class="{ 'shop-preview--missing': !price }">{{ price || 'Price' }}</span>
          <div v-for="option in shownOptions" :key="option.name" class="shop-preview__option" :aria-label="`${option.name}: ${option.values.join(', ')}`" role="img">
            <template v-for="value in option.values.slice(0, SHOWN)" :key="value">
              <span v-if="swatchOf(option, value)" class="shop-preview__swatch" :style="{ background: swatchOf(option, value) }" />
              <span v-else class="shop-preview__value">{{ value }}</span>
            </template>
            <span v-if="option.values.length > SHOWN" class="shop-preview__muted">+{{ option.values.length - SHOWN }}</span>
          </div>
          <p v-if="description" class="shop-preview__description">{{ description }}</p>
          <span class="shop-preview__cart" aria-hidden="true">Add to cart</span>
        </div>
      </div>
  </figure>
</template>

<style scoped>
.shop-preview {
  margin: 0;
}

.shop-preview__tile {
  overflow: hidden;
  border-radius: var(--mp-radius-16);
  background: var(--surface-primary);
  color: var(--on-surface);
  box-shadow: 0 0 0 1px var(--border-subtle);
}

.shop-preview__media {
  display: grid;
  place-items: center;
  aspect-ratio: 4 / 3;
  background: var(--surface-sunken);
}

/* A picture gets the square a shop's grid gives it. It is taken out of the flow, or a tall one would stretch the box. */
.shop-preview__media--filled {
  position: relative;
  aspect-ratio: 1;
}

.shop-preview__media img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.shop-preview__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-8);
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}

.shop-preview__body {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
  padding: var(--mp-space-16);
}

.shop-preview__title {
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-snug);
  overflow-wrap: anywhere;
}

.shop-preview__muted,
.shop-preview__description,
.shop-preview__caption {
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}

.shop-preview__price {
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
}

.shop-preview--missing {
  font-weight: var(--mp-fontWeight-regular);
  color: var(--on-surface-muted);
}

.shop-preview__option {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-6);
}

.shop-preview__swatch {
  width: var(--mp-space-20);
  height: var(--mp-space-20);
  border-radius: var(--mp-radius-full);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--on-surface) 20%, transparent);
}

.shop-preview__value {
  padding: var(--mp-space-2) var(--mp-space-8);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-full);
  font-size: var(--mp-fontSize-12);
}

.shop-preview__description {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.shop-preview__cart {
  height: var(--mp-component-control-height);
  margin-top: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
  background: var(--ink-panel-bg);
  color: var(--ink-panel-fg);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-component-control-height);
  text-align: center;
}

.shop-preview__caption {
  display: flex;
  align-items: center;
  gap: var(--mp-space-6);
  margin-bottom: var(--mp-space-8);
}
</style>
