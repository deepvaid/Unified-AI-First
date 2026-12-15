<script setup lang="ts">
// The Edit Product drawer, as live (docs/current-app/specs/product-recommendations.md › Edit Product).
import { computed, ref, watch } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { CATEGORIES } from '../../../../business/catalogue'
import type { CatalogRow } from './data'

const CATEGORY_ITEMS: string[] = [...CATEGORIES]
const open = defineModel<boolean>({ required: true })
const props = defineProps<{ row: CatalogRow | null }>()

const name = ref('')
const price = ref('0')
const imageUrl = ref('')
const storeUrl = ref('')
const category = ref<string | null>(null)
const description = ref('')

watch(open, (isOpen) => {
  if (!isOpen) return
  name.value = props.row?.name ?? ''
  price.value = '0'
  imageUrl.value = ''
  storeUrl.value = ''
  category.value = null
  description.value = ''
})

const required = (message: string) => (v: string) => !!v.trim() || message
const valid = computed(() => !!name.value.trim() && !!price.value.trim() && !!storeUrl.value.trim())
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Edit Product" size="md">
    <MpAlert tone="warning" live="off">
      You are about to edit your product catalog. If you make any changes, then be aware that any edits you make will be overwritten at the next catalog sync.
    </MpAlert>
    <dl class="mp-label-value mp-label-value--inline">
      <dt>Item ID</dt>
      <dd>{{ row?.id }}</dd>
      <dt>Source</dt>
      <dd />
    </dl>
    <MpFormGrid>
      <v-text-field v-model="name" label="Name *" :rules="[required('Name is required')]" />
      <v-text-field v-model="price" label="Price *" :rules="[required('Price is required')]" />
      <v-text-field v-model="imageUrl" label="Image URL" />
      <v-text-field v-model="storeUrl" label="Store URL *" :rules="[required('Store URL is required')]" />
      <v-select v-model="category" :items="CATEGORY_ITEMS" label="Category" hint="Choose a category from the list." persistent-hint />
      <v-textarea v-model="description" label="Description" :rows="3" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!valid" @click="open = false">Save</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
