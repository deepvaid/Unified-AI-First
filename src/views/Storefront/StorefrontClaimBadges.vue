<script setup lang="ts">
import type { ClaimBadge } from '@/storefront/productContent'
import StorefrontAnchor from './StorefrontAnchor.vue'

// A product's claim badges ("Vegan", "Third-party tested") as small chips, each a
// link to its section of the store's Quality and testing page, which says what the
// claim means. The chips take the theme's custom badge colour and the ink picked
// for it. A list, named for the product, so a screen reader hears how many there are.

defineProps<{
  badges: ClaimBadge[]
  /** The list's name: "Unwind badges". */
  label: string
}>()
</script>

<template>
  <ul v-if="badges.length" class="sf-claims" :aria-label="label">
    <li v-for="badge in badges" :key="badge.id">
      <StorefrontAnchor :href="badge.href" class="sf-claim">{{ badge.label }}</StorefrontAnchor>
    </li>
  </ul>
</template>

<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. Each chip sets its own
 * text colour: the theme derives one that reads on its fill. */
.sf-claims {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* At least 24px tall, so a finger finds it. Two classes deep, so the storefront's own link colour does not win. */
.sf-claims .sf-claim {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--sf-badge-custom, #f0f0f0);
  color: var(--sf-on-badge-custom, #121011);
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
  white-space: nowrap;
}

.sf-claims .sf-claim:hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.sf-claim:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}
</style>
