<script setup lang="ts">
// New Product, step 1 of 3 — live /commerce/:accountId/products/new (docs/current-app/specs/product-new.md).
// Eyebrow and the back link to Products, the title, then the stepper, General Information, Media and
// Variants in one card and the buttons inline at the end. Only step 1 was captured: Continue and Save as Draft go back to the list.
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const listPath = cur(`/commerce/${String(route.params.accountId)}/products`)

const form = reactive({ title: '', sku: '', subtitle: '', url: '', description: '' })
const variants = ref(false)
const OPTION_TITLES: string[] = ['Color', 'Size', 'Material', 'Style']
const options = ref<{ id: number; title: string | null; values: string }[]>([{ id: 1, title: null, values: '' }])
let nextId = 2
const addOption = () => options.value.push({ id: nextId++, title: null, values: '' })
const removeOption = (id: number) => {
  options.value = options.value.filter((option) => option.id !== id)
}
// Live greys Save as Draft and Continue until every option has a title and values.
const blocked = computed(() => variants.value && (!options.value.length || options.value.some((o) => !o.title || !o.values.trim())))
</script>

<template>
  <CurPage title="New Product" eyebrow="Products · New Product" :back-to="listPath">
    <v-card flat border rounded="lg" class="mp-card-inset cur-new__card">
      <MpWizardSteps :steps="['Details', 'Organise', 'Variants']" :current="1" />

      <section>
        <MpSectionHeader title="General Information" description="To start selling, all you need is a name and a price." />
        <MpFormGrid :cols="2">
          <v-text-field v-model="form.title" label="Product Title *" />
          <v-text-field v-model="form.sku" label="SKU" />
          <v-text-field v-model="form.subtitle" label="Subtitle" />
          <v-text-field v-model="form.url" label="Product URL" />
          <MpRichTextArea v-model="form.description" label="Description" class="mp-form-grid__full" />
        </MpFormGrid>
      </section>

      <section>
        <MpSectionHeader title="Media" description="Please note the suggested file size is upto 20MB and the expected extensions are: PNG, JPG, GIF, JPEG, WEBP." />
        <div class="cur-new__drop">
          <span class="text-body-1">Drag and Drop</span>
          <span class="text-body-2 text-medium-emphasis">or</span>
          <v-btn variant="outlined">Add Media</v-btn>
        </div>
      </section>

      <section>
        <MpSectionHeader title="Variants" />
        <v-card flat border rounded="lg" class="mp-card-inset mp-card-inset--compact">
          <v-switch
            v-model="variants"
            label="Yes, this is a product with variants"
            hint="When unchecked, we will create a default variant for you"
            persistent-hint
          />
        </v-card>
        <template v-if="variants">
          <MpSectionHeader title="Product options" icon="info" :heading-level="3" />
          <MpFormGrid v-for="option in options" :key="option.id" class="cur-new__option">
            <div class="cur-new__option-row">
              <v-select v-model="option.title" :items="OPTION_TITLES" label="Option title" />
              <v-text-field v-model="option.values" label="Variations (comma separated)" />
              <v-btn icon="trash-2" variant="text" aria-label="Delete option" @click="removeOption(option.id)" />
            </div>
          </MpFormGrid>
          <v-btn variant="outlined" class="mt-4" @click="addOption">Add Option</v-btn>
        </template>
      </section>

      <div class="d-flex align-center ga-2">
        <v-btn variant="text" :to="listPath">Cancel</v-btn>
        <v-btn variant="outlined" color="primary" :disabled="blocked" :to="listPath">Save as Draft</v-btn>
        <v-btn color="primary" variant="flat" :disabled="blocked" :to="listPath">Continue</v-btn>
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.cur-new__card {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}

.cur-new__drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--mp-space-8);
  padding: var(--mp-space-32);
  border: 1px dashed var(--border-default, currentColor);
  border-radius: var(--mp-component-card-radius);
}

.cur-new__option-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) auto;
  align-items: start;
  gap: var(--mp-space-16);
}
</style>
