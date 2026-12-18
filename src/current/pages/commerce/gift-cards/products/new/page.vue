<script setup lang="ts">
// Create gift card product, live /commerce/:accountId/gift-cards/products/new?from=gift_cards
// (docs/current-app/specs/gift-card-product-new.md). Left: the product, denominations, media, SEO and
// custom fields; right: status, sales channels & templates, Organise. Nothing is saved: Save and
// Cancel go back to the Gift Cards list.
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import type { OrganisationValues } from '../../../products/[productId]/data'
import EditSalesChannelsDialog from '../../../products/[productId]/EditSalesChannelsDialog.vue'
import OrganiseDialog from './OrganiseDialog.vue'

const route = useRoute()
const listPath = cur(`/commerce/${String(route.params.accountId)}/gift-cards`)

const form = reactive({ title: '', subtitle: '', description: '', discountable: false, seoTitle: '', seoDescription: '', handle: '' })
const STATUSES: string[] = ['Draft', 'Published']
const status = ref('Draft')
let nextId = 2
const denominations = ref<{ id: number; amount: string }[]>([{ id: 1, amount: '' }])
const addDenomination = () => denominations.value.push({ id: nextId++, amount: '' })
const removeDenomination = (id: number) => {
  denominations.value = denominations.value.filter((d) => d.id !== id)
}

const organisation = ref<OrganisationValues>({ taxCategory: null, material: '', brand: null, tags: '', collection: null, category: null })
const organiseRows = computed(() => [
  { label: 'Tax Category', value: organisation.value.taxCategory ?? '' },
  { label: 'Material', value: organisation.value.material },
  { label: 'Brand', value: organisation.value.brand ?? '' },
  { label: 'Tags', value: organisation.value.tags },
  { label: 'Collections', value: organisation.value.collection ?? '' },
  { label: 'Categories', value: organisation.value.category ?? '' },
])
const open = reactive({ channels: false, organise: false })
</script>

<template>
  <CurPage title="Create gift card product" eyebrow="Gift Cards · Create Gift Card Product" :back-to="listPath">
    <template #actions>
      <v-btn variant="text" :to="listPath">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :to="listPath">Save</v-btn>
    </template>

    <div class="cur-gcp">
      <div class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Gift card product" description="Add the information customers will see when purchasing this gift card." />
          <MpFormGrid>
            <v-text-field v-model="form.title" label="Title*" />
            <v-text-field v-model="form.subtitle" label="Subtitle" />
            <MpRichTextArea v-model="form.description" label="Description" />
            <v-switch v-model="form.discountable" label="Discountable" hint="When unchecked discounts will not be applied to this product." persistent-hint />
          </MpFormGrid>
          <v-divider class="my-6" />
          <MpSectionHeader title="Denominations*" description="Add the values customers can choose when purchasing this gift card." />
          <div class="d-flex flex-column ga-3">
            <div v-for="row in denominations" :key="row.id" class="d-flex align-center ga-2">
              <v-text-field v-model="row.amount" label="Amount" suffix="AUD" />
              <v-btn icon="minus" variant="outlined" aria-label="Remove denomination" @click="removeDenomination(row.id)" />
            </div>
            <div><v-btn variant="outlined" @click="addDenomination">Add Denominations</v-btn></div>
          </div>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader
            title="Media"
            description="Please note the suggested file size is upto 20MB and the expected extensions are: PNG, JPG, GIF, JPEG, WEBP."
          />
          <div class="cur-gcp__drop">
            <span class="text-body-1">Drag and Drop</span>
            <span class="text-body-2 text-medium-emphasis">or</span>
            <v-btn variant="outlined">Add Media</v-btn>
          </div>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="SEO Settings" />
          <MpFormGrid>
            <v-text-field v-model="form.seoTitle" label="Title" />
            <v-text-field v-model="form.seoDescription" label="Meta Description" />
            <v-text-field v-model="form.handle" label="URL handle*" prefix="/" />
          </MpFormGrid>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Custom Fields" description="Edit to add more custom fields to this product">
            <template #actions>
              <v-btn icon="pencil" variant="text" aria-label="Edit custom fields" />
            </template>
          </MpSectionHeader>
        </v-card>
      </div>

      <div class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Product Status" />
          <v-select v-model="status" :items="STATUSES" aria-label="Product Status" hide-details />
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Sales channels & templates">
            <template #actions>
              <v-btn icon="plus" variant="text" aria-label="Edit sales channels" @click="open.channels = true" />
            </template>
          </MpSectionHeader>
          <p class="text-body-2 text-medium-emphasis mb-0">No sales channels selected. Click edit to assign channels and templates.</p>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Organise">
            <template #actions>
              <v-btn icon="pencil" variant="text" aria-label="Edit organisation" @click="open.organise = true" />
            </template>
          </MpSectionHeader>
          <MpListRow v-for="row in organiseRows" :key="row.label" :title="row.label" :meta="row.value" variant="divided" />
        </v-card>
      </div>
    </div>

    <EditSalesChannelsDialog v-model="open.channels" unticked />
    <OrganiseDialog v-model="open.organise" v-model:values="organisation" />
  </CurPage>
</template>

<style scoped lang="scss">
.cur-gcp {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  align-items: start;
  gap: var(--mp-space-24);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .cur-gcp {
    grid-template-columns: minmax(0, 1fr);
  }
}

.cur-gcp__drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-8);
  padding: var(--mp-space-32);
  border: 1px dashed var(--border-default, currentColor);
  border-radius: var(--mp-component-card-radius);
}
</style>
