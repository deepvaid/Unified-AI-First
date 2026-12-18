<script setup lang="ts">
// New sales channel (step 1) — live /commerce/:accountId/sales-channel/new (docs/current-app/specs/sales-channel-new.md).
// Newer layout: eyebrow and title, then one form straight on the page: Name | Description, the channel
// type select, and for Sell on Marketplace a loading bar and five radio cards. Cancel and Save / Continue.
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const router = useRouter()
const listPath = cur(`/commerce/${String(route.params.accountId)}/sales-channel`)

const TYPES = [
  { title: 'Web Store', value: 'web' },
  { title: 'Sell On Marketplace', value: 'marketplace' },
]
const MARKETPLACES: string[] = ['Amazon US', 'TikTok US', 'Amazon AU', 'eBay AU', 'Temu AU']

const name = ref('')
const description = ref('')
const type = ref('web')
const marketplace = ref<string | null>(null)
const loading = ref(false)

// Live shows a thin loading bar while the marketplace options arrive.
let timer: ReturnType<typeof setTimeout> | undefined
watch(type, (value) => {
  clearTimeout(timer)
  loading.value = value === 'marketplace'
  if (loading.value) timer = setTimeout(() => (loading.value = false), 900)
})

function done() {
  router.push(listPath)
}
</script>

<template>
  <CurPage title="New sales channel" eyebrow="Sales Channels · New">
    <MpFormGrid :cols="2">
      <v-text-field v-model="name" label="Name *" />
      <v-text-field v-model="description" label="Description" />
      <v-select v-model="type" :items="TYPES" label="Sales Channel *" class="mp-form-grid__full">
        <template #selection="{ item }">{{ item.value === 'marketplace' ? 'Sell on Marketplace' : item.title }}</template>
      </v-select>
      <p v-if="type === 'web'" class="mp-form-grid__full text-body-2 text-medium-emphasis">
        Creates a Maropost storefront channel. Name and save – you stay in Maropost.
      </p>
      <template v-else>
        <MpFormField label="Marketplace" required class="mp-form-grid__full">
          <p class="text-body-2 text-medium-emphasis mb-2">Cresco is already enabled. Choose Amazon, eBay or Temu.</p>
          <v-progress-linear v-if="loading" indeterminate color="primary" aria-label="Loading marketplaces" />
          <v-radio-group v-else v-model="marketplace" hide-details>
            <div class="cur-marketplaces">
              <v-card v-for="option in MARKETPLACES" :key="option" flat border rounded="lg" class="mp-card-inset--compact">
                <v-radio :label="option" :value="option" />
              </v-card>
            </div>
          </v-radio-group>
        </MpFormField>
      </template>
    </MpFormGrid>

    <div class="d-flex ga-3">
      <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="done">{{ type === 'web' ? 'Save' : 'Continue to add products' }}</v-btn>
    </div>
  </CurPage>
</template>

<style scoped>
.cur-marketplaces {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-space-16);
  width: 100%;
}
</style>
