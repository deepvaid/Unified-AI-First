<script setup lang="ts">
import { computed } from 'vue'
import { useCommerceStore, type OrderLineItem } from '@/stores/useCommerce'
import type { JobPicture } from '@/davinci/jobs/card'
import { lineImage } from '@/views/Commerce/orderLines'

/**
 * DvProductPicture — a product's own picture at the head of a row in the conversation, looked up when it is
 * drawn: a kept conversation holds the product, never the picture. Decorative: the name stands beside it.
 */
const props = defineProps<JobPicture>()

const commerce = useCommerceStore()
const picture = computed(() => lineImage(commerce.products, { ...props, sku: props.sku ?? '' } as OrderLineItem))
</script>

<template>
  <span class="dv-product-picture">
    <v-img v-if="picture" :src="picture" alt="" cover />
    <v-icon v-else size="16">image</v-icon>
  </span>
</template>

<style scoped>
.dv-product-picture {
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-40);
  height: var(--mp-space-40);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-8);
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
}
</style>
