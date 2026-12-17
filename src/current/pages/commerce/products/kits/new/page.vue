<script setup lang="ts">
// New Kit, step 1 of 3 — live /commerce/:accountId/products/kits/new (docs/current-app/specs/kit-new.md).
// Eyebrow and the back link to Products, the title, a card with the stepper and General Information,
// then Kit Components: a list card of products and variants with the table toolbar's search. Only step 1 was captured: Continue and Save as Draft go back to the list.
import { reactive } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import { money } from '../../../../../kit/seed'
import { cur } from '../../../../../paths'
import { componentRows } from './data'

const route = useRoute()
const listPath = cur(`/commerce/${String(route.params.accountId)}/products`)

const form = reactive({ title: '', sku: '', subtitle: '', url: '', description: '' })

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'SKU', key: 'sku', sortable: false },
  { title: 'In-Stock', key: 'stock', sortable: false, align: 'end' as const },
  { title: 'Unit Price', key: 'price', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="New Kit" eyebrow="Products · New Kit" :back-to="listPath">
    <v-card flat border rounded="lg" class="mp-card-inset cur-kit">
      <MpWizardSteps :steps="['Add Product', 'Kit Setup', 'Settings']" :current="1" />

      <section>
        <MpSectionHeader title="General Information" description="Select the products you want to kit" />
        <MpFormGrid :cols="2">
          <v-text-field v-model="form.title" label="Title *" />
          <v-text-field v-model="form.sku" label="SKU" />
          <v-text-field v-model="form.subtitle" label="Subtitle" />
          <v-text-field v-model="form.url" label="Product URL" append-inner-icon="info" />
          <MpRichTextArea v-model="form.description" label="Description" class="mp-form-grid__full" />
        </MpFormGrid>
      </section>
    </v-card>

    <CurTable :headers="headers" :items="componentRows" title="Kit Components" searchable search-placeholder="Search..." empty-text="No data available">
      <template #item.name="{ item }">
        <div class="d-flex align-center ga-3">
          <v-avatar rounded="lg" size="28" color="surface-variant"><v-icon icon="package" size="16" /></v-avatar>
          <span class="mp-link">{{ item.name }}</span>
        </div>
      </template>
      <template #item.stock="{ item }">{{ item.stock.toLocaleString('en-US') }}</template>
      <template #item.price="{ item }">{{ money(item.price) }}</template>
    </CurTable>

    <div class="d-flex align-center ga-2">
      <v-btn variant="text" :to="listPath">Cancel</v-btn>
      <v-btn variant="outlined" color="primary" :to="listPath">Save as Draft</v-btn>
      <v-btn color="primary" variant="flat" :to="listPath">Continue</v-btn>
    </div>
  </CurPage>
</template>

<style scoped>
.cur-kit {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}
</style>
