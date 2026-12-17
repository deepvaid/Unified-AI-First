<script setup lang="ts">
// Account Configuration — live /commerce/:accountId/settings/account-configuration
// (docs/current-app/specs/settings-account-config.md). Three cards, each a section heading over its
// fields on one three-column grid; Cancel and Update at the top right. Update leaves the values as
// typed; Cancel puts them back.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const settingsPath = cur(`/accounts/${String(route.params.accountId)}/settings`)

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
  <CurPage title="Account Configuration" eyebrow="Settings · Account Configuration" subtitle="Manage your account settings and preferences." :back-to="settingsPath">
    <template #actions>
      <v-btn variant="outlined" @click="cancel">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="update">Update</v-btn>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Order Configuration" description="Specify the order number prefix, sequence number, and restocking fees for returns." />
      <div class="cur-config-grid">
        <v-text-field v-model="form.prefix" label="Order Prefix" />
        <v-text-field v-model="form.sequence" label="Order Sequence Number" />
        <v-text-field v-model="form.fee" label="Restocking Fee" prefix="$" />
      </div>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Unit System" />
      <MpFormGrid :cols="2">
        <v-select v-model="form.weight" :items="WEIGHT_UNITS" label="Default Weight Unit" />
        <v-select v-model="form.dimension" :items="DIMENSION_UNITS" label="Default Dimension Unit" />
      </MpFormGrid>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Language" description="Choose the language used across Commerce Backoffice. This preference follows you when you switch accounts." />
      <div class="cur-config-grid">
        <v-select v-model="form.language" :items="LANGUAGES" label="Preferred Language" />
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
/* Live sets Order Configuration three across; Language takes the first of the same three columns, so
   the two cards' fields line up. The gap is the form grid's. */
.cur-config-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-component-field-groupGap);
  align-items: start;
}
</style>
