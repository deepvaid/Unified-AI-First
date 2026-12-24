<script setup lang="ts">
// Channel Setup › Data preview: the products Merchandising holds for this channel, as its search
// and collections see them. Read only: the new Merchandising UI's "Fields and Filters › Data Preview".
import { computed, ref } from 'vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MerchProductCard from '@/components/merchandising/MerchProductCard.vue'
import { useMerchandisingStore, type MerchProduct } from '@/stores/useMerchandising'

const store = useMerchandisingStore()
const search = ref('')

const SORTS: { title: string; value: string; by: (a: MerchProduct, b: MerchProduct) => number }[] = [
  { title: 'Most popular', value: 'popularity', by: (a, b) => b.popularity - a.popularity },
  { title: 'Newest', value: 'newest', by: (a, b) => b.createdAt.localeCompare(a.createdAt) },
  { title: 'Title, A to Z', value: 'title', by: (a, b) => a.title.localeCompare(b.title) },
  { title: 'Price, high to low', value: 'price_desc', by: (a, b) => b.price - a.price },
  { title: 'Price, low to high', value: 'price_asc', by: (a, b) => a.price - b.price },
]
const sort = ref('popularity')

const products = computed(() => {
  const text = search.value.trim().toLowerCase()
  const by = SORTS.find((choice) => choice.value === sort.value)!.by
  return store.merchProductList.filter((product) => !text || product.title.toLowerCase().includes(text)).sort(by)
})
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader
      title="Data preview"
      :subtitle="`${store.merchProductList.length} products synced from ${store.activeStore.domain}`"
    />

    <!-- Chrome above a grid, not a form: named by placeholder and aria-label, one control tall. -->
    <div class="d-flex flex-wrap align-center justify-space-between ga-3">
      <v-text-field v-model="search" class="data-preview__search" placeholder="Search products" aria-label="Search products" prepend-inner-icon="search" hide-details clearable />
      <v-select v-model="sort" :items="SORTS" class="data-preview__sort" aria-label="Sort products" prepend-inner-icon="arrow-down-wide-narrow" hide-details />
    </div>

    <div v-if="products.length" class="data-preview__grid">
      <MerchProductCard v-for="product in products" :key="product.id" :product="product" :interactive="false" />
    </div>
    <v-card v-else flat border rounded="lg">
      <MpEmptyState
        :emphasis="search ? 'default' : 'prominent'"
        illustration="empty-products"
        icon="package-search"
        :title="search ? 'No products match your search' : 'No products synced yet'"
        :description="search ? 'Try a different name.' : 'Products appear here once this channel\'s catalogue has synced.'"
      />
    </v-card>
  </div>
</template>

<style scoped>
.data-preview__search {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
  min-width: var(--mp-component-toolbar-searchMinWidth);
}

.data-preview__sort {
  flex: 0 0 var(--mp-component-toolbar-searchMinWidth);
}

.data-preview__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-toolbar-titleMinWidth), 1fr));
  gap: var(--mp-space-12);
}
</style>
