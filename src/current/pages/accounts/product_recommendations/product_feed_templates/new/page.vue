<script setup lang="ts">
// New Product Feed Template — live /accounts/:accountId/product_recommendations/product_feed_templates/new
// (docs/current-app/specs/product-recommendations.md › New Product Feed Template): a preview on the
// left, the template's settings on the right.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/product_recommendations`)

const PREVIEW = [0, 1, 2].map((i) => ({ name: `{{products[${i}].name}}`, price: `\${{products[${i}].price}}` }))
const FEEDS: string[] = []

const preview = ref(false)
const device = ref<'desktop' | 'mobile'>('desktop')
const name = ref('')
const method = ref<'feed' | 'manual'>('feed')
const feed = ref<string | null>(null)
const rows = ref(1)
const columns = ref(3)
const includeImage = ref(true)
const includeName = ref(true)
const includePrice = ref(true)
const includeButton = ref(true)
const buttonText = ref('')
const textColor = ref('')
const backgroundColor = ref('')
</script>

<template>
  <CurPage title="New Product Feed Template" eyebrow="My Product Recommendations · New Product Feed Template" :back-to="listPath">
    <template #actions>
      <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :to="listPath">Save</v-btn>
    </template>

    <div class="layout">
      <div class="d-flex flex-column ga-4">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <div class="d-flex align-center ga-1">
            <v-switch v-model="preview" label="Preview Products" hide-details />
            <v-icon icon="info" size="small" aria-label="About previewing products" />
          </div>
          <div class="d-flex ga-1 mb-4">
            <v-btn icon="monitor" size="small" :variant="device === 'desktop' ? 'tonal' : 'text'" aria-label="Desktop" @click="device = 'desktop'" />
            <v-btn icon="smartphone" size="small" :variant="device === 'mobile' ? 'tonal' : 'text'" aria-label="Mobile" @click="device = 'mobile'" />
          </div>
          <div class="preview">
            <v-card v-for="p in PREVIEW" :key="p.name" flat border rounded="lg" class="mp-card-inset d-flex flex-column align-center ga-2">
              <v-icon icon="image" size="x-large" aria-hidden="true" />
              <strong class="text-truncate w-100 text-center">{{ p.name }}</strong>
              <span class="text-body-2">{{ p.price }}</span>
              <v-btn color="primary" variant="flat">Buy Now</v-btn>
            </v-card>
          </div>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-3">
          <h2 class="text-h6">Unlock the full power of Merchandising Cloud</h2>
          <div>
            <strong>Boost sales with personalized recommendations</strong>
          </div>
          <div>
            <strong>Save time with automation</strong>
          </div>
          <div>
            <strong>Unlock smart filtering</strong>
          </div>
          <div>
            <strong>Customize to your brand</strong>
          </div>
          <div><v-btn color="primary" variant="flat">Book a Demo</v-btn></div>
        </v-card>
      </div>

      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpFormGrid>
          <v-text-field v-model="name" label="Product Feed Template Name *" />
          <MpFormField label="Choose a method of adding products:">
            <div class="d-flex ga-2">
              <v-btn :variant="method === 'feed' ? 'tonal' : 'outlined'" prepend-icon="layers" @click="method = 'feed'">Product Feed</v-btn>
              <v-btn :variant="method === 'manual' ? 'tonal' : 'outlined'" prepend-icon="mouse-pointer-click" @click="method = 'manual'">Manual Selection</v-btn>
            </div>
          </MpFormField>
          <v-select v-model="feed" :items="FEEDS" label="Product Feed *" />
        </MpFormGrid>

        <MpFormSection title="Block layout" />
        <div class="d-flex flex-column ga-3">
          <div class="stepper">
            <span>Rows</span>
            <div class="d-flex align-center ga-2">
              <v-btn icon="minus" variant="outlined" size="small" aria-label="Fewer rows" :disabled="rows <= 1" @click="rows--" />
              <span class="stepper__value">{{ rows }}</span>
              <v-btn icon="plus" variant="outlined" size="small" aria-label="More rows" @click="rows++" />
            </div>
          </div>
          <div class="stepper">
            <span>Columns</span>
            <div class="d-flex align-center ga-2">
              <v-btn icon="minus" variant="outlined" size="small" aria-label="Fewer columns" :disabled="columns <= 1" @click="columns--" />
              <span class="stepper__value">{{ columns }}</span>
              <v-btn icon="plus" variant="outlined" size="small" aria-label="More columns" :disabled="columns >= 3" @click="columns++" />
            </div>
          </div>
        </div>

        <MpFormSection title="Product layout" />
        <div class="d-flex flex-column">
          <v-checkbox v-model="includeImage" label="Include Product Image" hide-details />
          <v-checkbox v-model="includeName" label="Include Product Name" hide-details />
          <v-checkbox v-model="includePrice" label="Include Product Price" hide-details />
          <v-checkbox v-model="includeButton" label="Include Button" hide-details />
        </div>

        <MpFormSection title="Button styling" />
        <MpFormGrid>
          <v-text-field v-model="buttonText" label="Text" />
          <v-text-field v-model="textColor" label="Text Color" />
          <v-text-field v-model="backgroundColor" label="Background Color" />
        </MpFormGrid>
      </v-card>
    </div>
  </CurPage>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: var(--mp-space-16);
  align-items: start;
}
.preview {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-space-16);
}
.stepper {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.stepper__value {
  min-width: var(--mp-space-24);
  text-align: center;
}
</style>
