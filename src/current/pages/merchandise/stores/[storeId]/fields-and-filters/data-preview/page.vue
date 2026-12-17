<script setup lang="ts">
// Merchandising › Data Preview — live …/fields-and-filters/data-preview
// (docs/current-app/specs/merchandising-unified.md). Live's page is its title, a search and a sort
// button; its store has no products, so what a product looks like there was not seen. The store's
// products are listed as the design system's read-only product cards.
import { computed, ref } from 'vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import MerchProductCard from '@/components/merchandising/MerchProductCard.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import { PRODUCT_SORTS, sortProducts, useMerchPage, type ProductSort } from '../../../merch'

const { merch, trail } = useMerchPage()
const search = ref('')
const sort = ref<ProductSort>('popularity')
const products = computed(() => {
  const text = search.value.trim().toLowerCase()
  return sortProducts(merch.products.filter((p) => !text || p.title.toLowerCase().includes(text)), sort.value)
})
</script>

<template>
  <CurPage title="Data Preview" :breadcrumb="trail('Fields and Filters', 'Data Preview')">
    <div class="d-flex align-center justify-space-between ga-3">
      <!-- Named by its placeholder, as live's is; no message line. -->
      <v-text-field v-model="search" class="preview-search" placeholder="Search" aria-label="Search" prepend-inner-icon="search" hide-details clearable />
      <v-menu>
        <template #activator="{ props: menu }">
          <v-btn v-bind="menu" icon="arrow-down-wide-narrow" variant="outlined" aria-label="Sort products" :disabled="!merch.products.length" />
        </template>
        <v-list role="menu" aria-label="Sort products">
          <MpMenuItem v-for="choice in PRODUCT_SORTS" :key="choice.value" :title="choice.title" :active="sort === choice.value" @click="sort = choice.value" />
        </v-list>
      </v-menu>
    </div>
    <div v-if="products.length" class="preview-grid">
      <MerchProductCard v-for="product in products" :key="product.id" :product="product" :interactive="false" />
    </div>
    <v-card v-else flat border rounded="lg">
      <MpEmptyState icon="search" title="No Results Found" :heading-level="2" />
    </v-card>
  </CurPage>
</template>

<style scoped>
.preview-search {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
  min-width: var(--mp-component-toolbar-searchMinWidth);
}

.preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-toolbar-titleMinWidth), 1fr));
  gap: var(--mp-space-12);
}
</style>
