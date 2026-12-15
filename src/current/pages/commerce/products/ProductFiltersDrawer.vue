<script setup lang="ts">
// The Filters drawer, as live (docs/current-app/specs/products.md › Filter).
import { ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { BRANDS, CATEGORIES } from '../../../../business/catalogue'
import { STATUS_ITEMS, TYPE_ITEMS, YES_NO } from './data'

const CATEGORY_ITEMS: string[] = [...CATEGORIES]

const open = defineModel<boolean>({ required: true })
const status = defineModel<string | null>('status', { default: null })
const emit = defineEmits<{ apply: [] }>()

const collection = ref<string | null>(null)
const type = ref<string | null>(null)
const brand = ref<string | null>(null)
const channel = ref<string | null>(null)
const min = ref('')
const max = ref('')
const kitted = ref<string | null>(null)
const gift = defineModel<string | null>('gift', { default: null })

function apply() {
  emit('apply')
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Filters" size="sm">
    <MpFormGrid>
      <v-select v-model="status" :items="STATUS_ITEMS" label="Product Status" clearable />
      <v-select v-model="collection" :items="CATEGORY_ITEMS" label="Product Collection" clearable />
      <v-select v-model="type" :items="TYPE_ITEMS" label="Product Type" clearable />
      <v-select v-model="brand" :items="BRANDS" label="Brand" clearable />
      <v-select v-model="channel" :items="['Online Store', 'POS']" label="Sales Channel" clearable />
    </MpFormGrid>
    <MpFormGrid :cols="2">
      <v-text-field v-model="min" label="Min Price" />
      <v-text-field v-model="max" label="Max Price" />
    </MpFormGrid>
    <MpFormGrid>
      <v-select v-model="kitted" :items="YES_NO" label="Kitted Product" clearable />
      <v-select v-model="gift" :items="YES_NO" label="Gift Card Product" clearable />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="apply">Apply</v-btn>
      <v-btn color="primary" variant="flat" @click="apply">Save Filter</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
