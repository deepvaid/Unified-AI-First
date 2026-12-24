<script setup lang="ts">
import { computed, ref } from 'vue'
import type { RankedProduct } from '@/merchandising/searchPreview'
import type { MerchProduct } from '@/stores/useMerchandising'

// Search the store from its Merchandising overview: type what a shopper would, and see the first
// products they get, a pinned one marked. The same order as Search preview, which says why.

const props = defineProps<{
  /** The store's own top queries. The first is searched to begin with. */
  suggestions: string[]
  resultsFor: (query: string) => RankedProduct<MerchProduct>[]
}>()

const SHOWN = 4
// Clearing the field leaves it null.
const typed = ref<string | null>(props.suggestions[0] ?? '')
const query = computed(() => (typed.value ?? '').trim())
const found = computed(() => (query.value ? props.resultsFor(query.value) : []))
const summary = computed(() => {
  if (!query.value) return 'Type a search to see what shoppers get.'
  if (!found.value.length) return `Nothing found for “${query.value}”.`
  return found.value.length > SHOWN ? `First ${SHOWN} of ${found.value.length} products` : `${found.value.length} ${found.value.length === 1 ? 'product' : 'products'}`
})
const priceOf = (product: MerchProduct) => product.priceLabel ?? `$${product.price.toLocaleString('en-US')}`
</script>

<template>
  <div>
    <!-- hide-details: a query box, not a form field. It has nothing to validate. -->
    <v-text-field v-model="typed" placeholder="Search as a shopper would" aria-label="Search this store" prepend-inner-icon="search" clearable hide-details />
    <div v-if="suggestions.length" class="try__ideas">
      <v-chip v-for="term in suggestions" :key="term" size="small" variant="tonal" role="button" :color="term === query ? 'primary' : undefined" :aria-pressed="term === query" @click="typed = term">{{ term }}</v-chip>
    </div>
    <p class="try__summary" role="status">{{ summary }}</p>
    <ol class="try__results">
      <li v-for="row in found.slice(0, SHOWN)" :key="row.product.id">
        <img :src="row.product.image" alt="">
        <span class="try__name">{{ row.product.title }}<span v-if="row.pinnedTo" class="try__pin"><v-icon size="14">pin</v-icon>Pinned</span></span>
        <span class="try__price">{{ priceOf(row.product) }}</span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.try__ideas {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  margin-top: var(--mp-space-12);
}

.try__summary {
  margin: var(--mp-space-16) 0 var(--mp-space-4);
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}

.try__results {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--mp-fontSize-13);
}

.try__results li {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
  padding-block: var(--mp-space-6);
}

.try__results img {
  flex: none;
  width: var(--mp-space-40);
  height: var(--mp-space-40);
  border-radius: var(--mp-radius-8);
  object-fit: cover;
}

.try__name {
  flex: 1;
  min-width: 0;
  font-weight: var(--mp-fontWeight-medium);
}

.try__pin {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-4);
  margin-inline-start: var(--mp-space-8);
  font-weight: var(--mp-fontWeight-regular);
  white-space: nowrap;
  color: var(--accent-default);
}

.try__price {
  font-variant-numeric: tabular-nums;
  color: var(--on-surface-muted);
}
</style>
