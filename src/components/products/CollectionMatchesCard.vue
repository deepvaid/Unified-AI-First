<script setup lang="ts">
import { computed } from 'vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpListRow from '@/components/MpListRow.vue'
import type { Product } from '@/stores/useCommerce'
import { productPicture } from '@/utils/productPicture'

// The products an automated collection's conditions let in right now, beside the conditions while
// they are edited (Products › Collections). The page works the list out (useCollectionProducts).

const props = defineProps<{
  products: Product[]
  /** No condition has a value yet, so there is nothing to match. */
  waiting: boolean
  accountId: string
}>()

const said = computed(() => {
  if (props.waiting) return 'Give a condition a value to see which products match.'
  const n = props.products.length
  return n ? `${n} ${n === 1 ? 'product matches' : 'products match'} these conditions.` : 'No product matches these conditions.'
})
</script>

<template>
  <v-card flat border rounded="lg" class="cmc">
    <MpFormSection title="Matching now" :description="said" aria-live="polite" />
    <div v-if="products.length" class="cmc__list">
      <MpListRow
        v-for="product in products"
        :key="product.id"
        variant="divided"
        :subtitle="product.sku"
        :meta="`$${(parseFloat(product.price) || 0).toFixed(2)}`"
      >
        <template #lead>
          <v-avatar size="40" rounded="lg" class="border">
            <v-img v-if="productPicture(product)" :src="productPicture(product)" alt="" cover />
            <v-icon v-else size="16" class="text-medium-emphasis">image</v-icon>
          </v-avatar>
        </template>
        <template #title>
          <RouterLink :to="{ name: 'ProductEdit', params: { accountId, productId: product.id } }" class="mp-link">{{ product.name }}</RouterLink>
        </template>
      </MpListRow>
    </div>
  </v-card>
</template>

<style scoped>
.cmc {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  padding: var(--mp-component-card-padding);
}

/* A long list scrolls in the card: the conditions stay beside it. */
.cmc__list {
  max-height: var(--mp-component-state-minHeightProminent);
  margin-inline-end: calc(-1 * var(--mp-component-card-paddingCompact));
  padding-inline-end: var(--mp-component-card-paddingCompact);
  overflow-y: auto;
}
</style>
