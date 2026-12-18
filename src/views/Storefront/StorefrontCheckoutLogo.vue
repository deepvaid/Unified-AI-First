<script setup lang="ts">
import { computed, inject } from 'vue'
import type { LogoAlignment } from '@/storefront/checkoutSettings'
import StorefrontAnchor from './StorefrontAnchor.vue'
import { STOREFRONT } from './storefrontContext'

// The store's logo on its checkout, where the checkout builder puts it (the header, the
// order summary or the top of the form): the picture the merchant uploaded there, else the
// store's own wordmark. It leads back to the store.
// P4-8 — out of system on purpose: see StorefrontLayout.vue.

const props = withDefaults(defineProps<{
  /** The checkout's own logo; empty for the store's wordmark. */
  image?: string
  alignment?: LogoAlignment
}>(), { image: '', alignment: 'start' })

const storefront = inject(STOREFRONT)!
const chrome = computed(() => storefront.chrome.value)
</script>

<template>
  <div class="sf-co-logo" :class="[`sf-co-logo--${props.alignment}`, { 'sf-co-logo--sections': storefront.sectionsDrawing.value }]">
    <StorefrontAnchor href="/" class="sf-co-logo__link" :aria-label="`${chrome.wordmark}, back to the store`">
      <img v-if="props.image" :src="props.image" alt="" class="sf-co-logo__image">
      <template v-else>
        <v-icon v-if="chrome.wordmarkIcon" size="28" aria-hidden="true">{{ chrome.wordmarkIcon }}</v-icon>
        <span>{{ chrome.wordmark }}</span>
      </template>
    </StorefrontAnchor>
  </div>
</template>

<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. */
.sf-co-logo {
  display: flex;
  min-width: 0;
}

.sf-co-logo--start { justify-content: flex-start; }
.sf-co-logo--center { justify-content: center; }
.sf-co-logo--end { justify-content: flex-end; }

/* The wordmark as the header always drew it (StorefrontHeader's .sf-logo). */
.sf-co-logo__link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: inherit;
  font-weight: 800;
  font-size: 20px;
  letter-spacing: 1px;
  white-space: nowrap;
  text-decoration: none !important;
}

/* On a theme with the sections drawing: in the heading face and case, as on every other page. */
.sf-co-logo--sections .sf-co-logo__link {
  font-family: var(--sf-heading-font, system-ui);
  font-weight: var(--sf-heading-weight, 800);
  font-size: 28px;
  letter-spacing: 0;
  text-transform: var(--sf-heading-case, none);
}

.sf-co-logo__image {
  display: block;
  max-width: 200px;
  max-height: 48px;
  object-fit: contain;
}
</style>
