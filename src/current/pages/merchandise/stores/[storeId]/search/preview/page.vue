<script setup lang="ts">
// Merchandising › Search › Search Preview — live …/search/preview
// (docs/current-app/specs/merchandising-unified.md › Search Preview). A search field, then the
// store's products as a shopper's search would list them for the query, each with its rank; a
// product opens the panel that says why it is there (ProductPanel.vue). Before anything is typed
// the products are listed for an empty query. The ranking stands in for the search engine's
// (data.ts) and reads the store's own search rules and synonyms, so a rule or a synonym made in the
// replica shows here.
import { computed, ref } from 'vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import { useMerchPage } from '../../../merch'
import { synonymsOf, useStoreSynonyms } from '../synonyms/data'
import { rankProducts, type RankedProduct } from './data'
import ProductPanel from './ProductPanel.vue'

const { store, merch, trail, at } = useMerchPage()
const synonyms = useStoreSynonyms(store.key, merch)

// Clearing the field leaves it null.
const search = ref<string | null>('')
const query = computed(() => (search.value ?? '').trim())
const results = computed(() => rankProducts(merch, query.value, synonymsOf(synonyms.rows, query.value)))

const SUGGESTED = [
  'Add synonyms or redirects for this query',
  'Create a search merchandising rule to surface related products',
  'Review your catalog for missing product tags',
]

const opened = ref<RankedProduct | null>(null)
const panel = ref(false)
function open(row: RankedProduct) {
  opened.value = row
  panel.value = true
}
</script>

<template>
  <CurPage title="Search Preview" :breadcrumb="trail('Search', 'Search Preview')">
    <!-- Named by its placeholder, as live's is; no message line. -->
    <v-text-field v-model="search" class="preview-search" placeholder="Search" aria-label="Search" prepend-inner-icon="search" hide-details clearable />

    <div v-if="query && results.length" class="text-body-2 text-medium-emphasis" role="status">
      {{ results.length }} {{ results.length === 1 ? 'result' : 'results' }} for <span class="font-weight-medium text-high-emphasis">{{ query }}</span>
    </div>

    <div v-if="results.length" class="preview-grid">
      <v-card v-for="row in results" :key="row.product.id" flat border rounded="lg" class="result">
        <div class="result__media">
          <v-img :src="row.product.image" alt="" :aspect-ratio="1" cover>
            <template #placeholder>
              <div class="d-flex align-center justify-center h-100"><v-icon size="20" class="text-medium-emphasis">image</v-icon></div>
            </template>
          </v-img>
          <span class="result__rank"><span class="d-sr-only">Rank </span>{{ row.rank }}</span>
        </div>
        <div class="result__body">
          <!-- The card's one control: its name opens the panel, and its hit area is the whole card. -->
          <button type="button" class="result__open text-body-2 font-weight-medium" @click="open(row)">{{ row.product.title }}</button>
          <div class="d-flex align-center ga-2">
            <span class="text-body-2 font-weight-bold" :class="{ 'text-error': row.product.compareAt }">{{ row.product.priceLabel ?? `$${row.product.price}` }}</span>
            <s v-if="row.product.compareAt" class="text-caption text-medium-emphasis">{{ row.product.compareAtLabel ?? `$${row.product.compareAt}` }}</s>
          </div>
          <div v-if="row.pinnedTo" class="d-flex align-center ga-1 text-caption font-weight-medium text-primary">
            <v-icon size="14">pin</v-icon>Pinned to position {{ row.pinnedTo }}
          </div>
          <dl class="mp-label-value result__facts">
            <div><dt>ID</dt><dd>{{ row.product.id }}</dd></div>
            <div><dt>Stock</dt><dd>{{ row.product.qty.toLocaleString('en-US') }}</dd></div>
            <div><dt>Clicks</dt><dd>{{ row.clicks.toLocaleString('en-US') }}</dd></div>
            <div><dt>Purchases</dt><dd>{{ row.purchases.toLocaleString('en-US') }}</dd></div>
          </dl>
        </div>
      </v-card>
    </div>

    <v-card v-else-if="query" flat border rounded="lg" class="mp-card-inset d-flex flex-column align-center">
      <MpEmptyState
        icon="search-x"
        :title="`No search preview available for ${query}`"
        :description="`No products match ${query} query in your catalog. Consider adding products with relevant titles and tags, or check for typos in the search term.`"
        :heading-level="2"
      />
      <div class="text-body-2">
        <div class="font-weight-medium mb-2">Suggested actions:</div>
        <ul class="preview-suggested text-medium-emphasis">
          <li v-for="action in SUGGESTED" :key="action">{{ action }}</li>
        </ul>
      </div>
    </v-card>

    <ProductPanel v-model="panel" :row="opened" :query="query" :rulesTo="at('search/default-merchandising')" />
  </CurPage>
</template>

<style scoped>
.preview-search {
  flex: 0 0 auto;
  max-width: var(--mp-component-state-measureWide);
}

.preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-card-gridMin), 1fr));
  gap: var(--mp-space-12);
}

.result {
  position: relative;
  display: flex;
  flex-direction: column;
}

.result:hover {
  border-color: var(--border-hover);
}

.result:has(.result__open:focus-visible) {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.result__media {
  position: relative;
  background: var(--surface-secondary);
  color: var(--on-surface);
}

.result__rank {
  position: absolute;
  bottom: var(--mp-space-8);
  left: var(--mp-space-8);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--mp-component-chip-height-md);
  height: var(--mp-component-chip-height-md);
  padding-inline: var(--mp-space-6);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-full);
  background: var(--surface-primary);
  color: var(--on-surface);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-bold);
  font-variant-numeric: tabular-nums;
}

.result__body {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  padding: var(--mp-component-card-paddingCompact);
}

.result__open {
  text-align: start;
  color: inherit;
  cursor: pointer;
}

/* The whole card opens the panel; the ring is drawn on the card. */
.result__open::after {
  content: '';
  position: absolute;
  inset: 0;
}

.result__open:focus-visible {
  outline: none;
}

.result__facts {
  gap: var(--mp-space-8) var(--mp-space-16);
  padding-top: var(--mp-space-8);
  border-top: 1px solid var(--border-subtle);
}

.preview-suggested {
  padding-inline-start: var(--mp-space-20);
}
</style>
