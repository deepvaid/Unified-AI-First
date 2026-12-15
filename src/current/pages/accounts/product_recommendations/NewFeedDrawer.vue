<script setup lang="ts">
// The New Product Feed drawer, as live (docs/current-app/specs/product-recommendations.md › New Product Feed).
import { ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { BRANDS } from '../../../../business/catalogue'

const BRAND_ITEMS: string[] = [...BRANDS]
const NONE: string[] = []
const TYPES: string[] = ['Best Sellers']
const DAYS: string[] = ['Last 5 days', 'Last 10 days', 'Last 30 days']
const SORTS: string[] = ['Random', 'Price Low to High', 'Price High to Low']

const open = defineModel<boolean>({ required: true })
const name = ref('')
const active = ref(true)
const inStock = ref(true)
const approved = ref(true)
const source = ref<string | null>(null)
const store = ref<string | null>(null)
const brand = ref<string | null>(null)
const categories = ref('all')
const type = ref('Best Sellers')
const days = ref('Last 5 days')
const sort = ref<string | null>(null)
</script>

<template>
  <MpDrawerWrapper v-model="open" title="New Product Feed" size="md">
    <a class="mp-link" href="#" @click.prevent>Want to learn more about Product Feeds?</a>
    <MpFormGrid>
      <v-text-field v-model="name" label="Product Feed Name *" />
    </MpFormGrid>
    <div class="d-flex flex-column">
      <v-switch v-model="active" label="Active products only" hide-details />
      <v-switch v-model="inStock" label="In Stock products only" hide-details />
      <v-switch v-model="approved" label="Approved for Webstore products only" hide-details />
    </div>
    <MpFormGrid>
      <v-select v-model="source" :items="NONE" label="Source *" />
      <v-select v-model="store" :items="NONE" label="Store Name *" />
      <v-select v-model="brand" :items="BRAND_ITEMS" label="Brand" />
    </MpFormGrid>
    <MpFormSection title="Filter categories" />
    <MpFormField label="Filter categories">
      <v-radio-group v-model="categories" hide-details aria-label="Filter categories">
        <v-radio label="Show all categories" value="all" />
        <v-radio label="Limit to specific categories" value="limit" />
        <v-radio label="Exclude specific categories" value="exclude" />
      </v-radio-group>
    </MpFormField>
    <MpFormSection title="Recommendations type" />
    <MpFormGrid :cols="2">
      <v-select v-model="type" :items="TYPES" aria-label="Recommendations type" hide-details />
      <v-select v-model="days" :items="DAYS" aria-label="Period" hide-details />
    </MpFormGrid>
    <MpFormSection title="Sort by" />
    <MpFormGrid>
      <v-select v-model="sort" :items="SORTS" aria-label="Sort by" hide-details />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Create</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
