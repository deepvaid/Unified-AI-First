<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import type { Brand } from '@/storeMaker/brand'
import { brandVars } from './brandVars'

/**
 * DvStoreOpened — the store is open: its name on its own color, with the two ways on from here,
 * the store as shoppers see it and its page in Maropost. Shown once in the conversation, after Launch.
 */
defineProps<{
  brand: Brand
  /** The store's address, without a scheme. */
  domain: string
  /** The storefront, for a new tab. */
  storeHref: string
  /** The store's page in Maropost. */
  manageTo: RouteLocationRaw
}>()
</script>

<template>
  <article class="dv-store-opened" :style="brandVars(brand)" :aria-label="`${brand.name} is open`">
    <div class="dv-store-opened__sign">
      <span class="dv-store-opened__open">Open</span>
      <p class="dv-store-opened__name">{{ brand.name }}</p>
      <p class="dv-store-opened__address">{{ domain }}</p>
    </div>
    <footer class="dv-store-opened__ways">
      <v-btn variant="text" size="small" append-icon="arrow-up-right" :href="storeHref" target="_blank" rel="noopener">Visit the store</v-btn>
      <v-btn variant="text" size="small" append-icon="arrow-right" :to="manageTo">Run the store</v-btn>
    </footer>
  </article>
</template>

<style scoped>
.dv-store-opened {
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.dv-store-opened__sign {
  display: grid;
  gap: var(--mp-space-8);
  justify-items: start;
  padding: var(--mp-component-card-padding);
  background: var(--bk-main);
  color: var(--bk-on-main);
}

/* A shop door's sign: the one thing on the card in the accent color. */
.dv-store-opened__open {
  padding: var(--mp-space-4) var(--mp-space-12);
  border-radius: var(--bk-corner);
  background: var(--bk-pop);
  color: var(--bk-on-pop);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
}

.dv-store-opened__name {
  margin: 0;
  font-family: var(--bk-heading);
  font-size: var(--mp-fontSize-32);
  font-weight: var(--bk-heading-weight);
  line-height: 1.1;
  overflow-wrap: anywhere;
}

.dv-store-opened__address {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  overflow-wrap: anywhere;
}

.dv-store-opened__ways {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-4);
  padding: var(--mp-space-8);
}
</style>
