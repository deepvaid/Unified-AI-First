<script setup lang="ts">
// Import Orders (CSV) — live /commerce/:accountId/orders/import/new/csv, step 1 only
// (docs/current-app/specs/order-import-logs.md). Eyebrow and the back link to Import Logs, then the
// step card. Next stays off until a file is added.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import { cur } from '../../../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)

const STEPS: string[] = ['Upload File', 'Mapping', 'Update Option', 'Import']
const file = ref<string | null>(null)
</script>

<template>
  <CurPage title="Import Orders (CSV)" eyebrow="Sales Orders · New Import" :back-to="cur(`/commerce/${accountId}/orders/import`)">
    <v-card flat border rounded="lg" class="mp-card-inset--spacious cio-card">
      <div class="cio-body d-flex flex-column ga-4">
        <MpWizardSteps :steps="STEPS" :current="1" />
        <h2 class="mp-section-title">Upload File</h2>
        <p class="text-body-2">
          To add new files, upload from your computer or drag and drop them into the box below. Please note the maximum file size is 150MB and the expected extension is CSV.
        </p>
        <div class="cio-drop d-flex flex-column align-center justify-center ga-2">
          <div class="text-body-1 font-weight-bold">Drag and Drop</div>
          <div class="text-body-2">or</div>
          <v-btn variant="outlined" @click="file = 'orders.csv'">Add File</v-btn>
          <div v-if="file" class="text-body-2">{{ file }}</div>
        </div>
        <div class="d-flex flex-column ga-1">
          <div class="d-flex align-center ga-2 text-body-2">
            Make your import easy, download our order import template
            <a class="mp-link d-inline-flex align-center ga-1" href="#" @click.prevent>Order Sample Template.CSV<v-icon icon="download" size="small" /></a>
          </div>
          <p class="text-caption text-medium-emphasis">
            Use one CSV row per line item. Repeat order_number (and header fields) on each row so lines group under the same order. The sample includes ORD-1001 with two line items to show this pattern.
          </p>
        </div>
        <div class="d-flex ga-2">
          <v-btn variant="outlined" :to="cur(`/commerce/${accountId}/orders/import`)">Cancel</v-btn>
          <v-btn color="primary" variant="flat" :disabled="!file">Next</v-btn>
        </div>
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.cio-card {
  display: flex;
  justify-content: center;
}

.cio-body {
  width: 100%;
  max-width: 60%;
}

.cio-drop {
  border: 1px dashed var(--border-strong);
  border-radius: var(--mp-radius-8);
  padding: var(--mp-space-32);
}
</style>
