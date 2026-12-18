<script setup lang="ts">
// Add Shipping Condition, as live (docs/current-app/specs/settings-shipping-settings.md › New Custom
// Shipping): the rate's name, charge, location, zone, channel and method; Conditions; Details with
// Delivery Time and Notes. Save stores nothing; Cancel puts the values back.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { LOCATIONS, SALES_CHANNELS, SHIPPING_METHODS, SHIPPING_ZONES } from './data'

const open = defineModel<boolean>({ required: true })

const blank = () => ({
  rateName: '',
  charge: '',
  location: null as string | null,
  zone: null as string | null,
  channel: null as string | null,
  method: null as string | null,
  weightMin: '',
  weightMax: '',
  priceMin: '',
  priceMax: '',
  minDays: '',
  maxDays: '',
  notes: '',
})
const form = ref(blank())
watch(open, (isOpen) => {
  if (isOpen) form.value = blank()
})
</script>

<template>
  <MpDialog v-model="open" title="Add Shipping Condition" subtitle="Fill in the details for the new shipping option." size="md">
    <MpFormGrid :cols="2">
      <v-text-field v-model="form.rateName" label="Shipping Rate Name*" />
      <v-text-field v-model="form.charge" label="Delivery Charge" type="number" />
      <v-select v-model="form.location" :items="LOCATIONS" label="Location*" />
      <v-select v-model="form.zone" :items="SHIPPING_ZONES" label="Shipping Zone*" />
      <v-select v-model="form.channel" :items="SALES_CHANNELS" label="Sales Channel*" />
      <v-select v-model="form.method" :items="SHIPPING_METHODS" label="Shipping Method*" />
    </MpFormGrid>
    <MpFormSection title="Conditions" />
    <MpFormGrid :cols="2">
      <v-text-field v-model="form.weightMin" label="Weight Min" type="number" />
      <v-text-field v-model="form.weightMax" label="Weight Max" type="number" />
      <v-text-field v-model="form.priceMin" label="Price Min" type="number" />
      <v-text-field v-model="form.priceMax" label="Price Max" type="number" />
    </MpFormGrid>
    <MpFormSection title="Details" description="Delivery Time" />
    <MpFormGrid :cols="2">
      <v-text-field v-model="form.minDays" label="Min days" type="number" />
      <v-text-field v-model="form.maxDays" label="Max days" type="number" />
      <v-textarea v-model="form.notes" label="Notes" rows="3" class="mp-form-grid__full" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Save</v-btn>
    </template>
  </MpDialog>
</template>
