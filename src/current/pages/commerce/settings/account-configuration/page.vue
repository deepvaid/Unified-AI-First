<script setup lang="ts">
// Account Configuration — live /commerce/:accountId/settings/account-configuration
// (docs/current-app/specs/settings-account-config.md). Three cards; Cancel and Update at the top
// right. Update leaves the values as typed; Cancel puts them back.
import { ref } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import CurPage from '../../../../kit/CurPage.vue'

const WEIGHT_UNITS: string[] = ['Kilogram (kg)', 'Gram (g)', 'Pound (lb)', 'Ounce (oz)']
const DIMENSION_UNITS: string[] = ['Centimetres (cm)', 'Meters (m)', 'Inches (in)', 'Feet (ft)']
const LANGUAGES: string[] = ['English', 'Deutsch', 'Français', 'Italiano', 'Español', 'Polski', 'Svenska']

const initial = () => ({
  prefix: '',
  sequence: '922',
  fee: '0.00',
  weight: 'Kilogram (kg)',
  dimension: 'Centimetres (cm)',
  language: 'English',
})
const form = ref(initial())
const saved = ref(initial())

const update = () => { saved.value = { ...form.value } }
const cancel = () => { form.value = { ...saved.value } }
</script>

<template>
  <CurPage title="Account Configuration" eyebrow="Settings · Account Configuration" subtitle="Manage your account settings and preferences.">
    <template #actions>
      <v-btn variant="text" @click="cancel">Cancel</v-btn>
      <v-btn variant="outlined" @click="update">Update</v-btn>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <h2 class="text-subtitle-1 font-weight-bold">Order Configuration</h2>
      <p class="text-body-2 text-medium-emphasis mb-4">Specify the order number prefix, sequence number, and restocking fees for returns.</p>
      <v-row>
        <v-col cols="12" md="4"><v-text-field v-model="form.prefix" label="Order Prefix" /></v-col>
        <v-col cols="12" md="4"><v-text-field v-model="form.sequence" label="Order Sequence Number" /></v-col>
        <v-col cols="12" md="4"><v-text-field v-model="form.fee" label="Restocking Fee" prefix="$" /></v-col>
      </v-row>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <h2 class="text-subtitle-1 font-weight-bold mb-4">Unit System</h2>
      <MpFormGrid :cols="2">
        <v-select v-model="form.weight" :items="WEIGHT_UNITS" label="Default Weight Unit" />
        <v-select v-model="form.dimension" :items="DIMENSION_UNITS" label="Default Dimension Unit" />
      </MpFormGrid>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <h2 class="text-subtitle-1 font-weight-bold">Language</h2>
      <p class="text-body-2 text-medium-emphasis mb-4">Choose the language used across Commerce Backoffice. This preference follows you when you switch accounts.</p>
      <v-row>
        <v-col cols="12" md="4"><v-select v-model="form.language" :items="LANGUAGES" label="Preferred Language" /></v-col>
      </v-row>
    </v-card>
  </CurPage>
</template>
