<script setup lang="ts">
import { computed } from 'vue'
import { useCommerceStore } from '@/stores/useCommerce'
import { productPicture } from '@/utils/productPicture'
import DvAnswerCard from './DvAnswerCard.vue'

const props = defineProps<{
  type: 'email' | 'product' | 'blog' | 'sms'
  title: string
  content: string
  /** The catalogue product a product draft is for: its picture leads the card, and the host opens that product. */
  productId?: number
}>()

const emit = defineEmits<{
  copy: []
  /** Copies the draft and opens the page it belongs on: the product editor, or email content. */
  use: []
}>()

const KIND = { email: 'Email', product: 'Product description', blog: 'Blog post', sms: 'SMS message' }

const commerce = useCommerceStore()
const picture = computed(() => {
  const product = props.productId == null ? undefined : commerce.products.find((entry) => entry.id === props.productId)
  return product && productPicture(product)
})
</script>

<template>
  <DvAnswerCard :title="title" :meta="KIND[type]">
    <template v-if="picture" #lead><img :src="picture" alt="" class="content-card__picture"></template>

    <!-- Focusable, so a long draft can be scrolled from the keyboard. -->
    <div tabindex="0" role="group" :aria-label="title" class="content-card__text">{{ content }}</div>

    <!-- The main button names where the draft goes: it copies it and opens that page. -->
    <template #actions>
      <v-btn color="primary" variant="flat" size="small" @click="emit('use')">{{ type === 'product' ? 'Open product editor' : 'Open email content' }}</v-btn>
      <v-btn variant="outlined" size="small" @click="emit('copy')">Copy</v-btn>
    </template>
  </DvAnswerCard>
</template>

<style scoped>
.content-card__picture {
  display: block;
  width: var(--mp-space-40);
  height: var(--mp-space-40);
  border-radius: var(--mp-radius-8);
  object-fit: cover;
}

.content-card__text {
  max-height: var(--mp-component-preview-widgetHeight-sm);
  overflow-y: auto;
  line-height: var(--mp-lineHeight-loose);
  white-space: pre-line;
}

.content-card__text:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
</style>
