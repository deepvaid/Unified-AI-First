<script setup lang="ts">
// "Organise", as live (docs/current-app/specs/gift-card-product-new.md): tax category, material, brand,
// tags, collection and category. Cancel and ✕ close; Save hands the values to the card and closes.
import { reactive, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { BRAND_ITEMS, CATEGORY_ITEMS, COLLECTIONS, TAX_CATEGORIES, type OrganisationValues } from '../../../products/[productId]/data'

const open = defineModel<boolean>({ required: true })
const values = defineModel<OrganisationValues>('values', { required: true })
const draft = reactive<OrganisationValues>({ ...values.value })

watch(open, (isOpen) => {
  if (isOpen) Object.assign(draft, values.value)
})

function save() {
  values.value = { ...draft }
  open.value = false
}
</script>

<template>
  <MpDialog v-model="open" title="Organise" size="sm">
    <MpFormGrid>
      <v-select v-model="draft.taxCategory" :items="TAX_CATEGORIES" label="Tax Category" />
      <v-text-field v-model="draft.material" label="Material" />
      <v-select v-model="draft.brand" :items="BRAND_ITEMS" label="Brand" />
      <v-text-field v-model="draft.tags" label="Tags" />
      <v-select v-model="draft.collection" :items="COLLECTIONS" label="Collection" />
      <v-select v-model="draft.category" :items="CATEGORY_ITEMS" label="Category" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
    </template>
  </MpDialog>
</template>
