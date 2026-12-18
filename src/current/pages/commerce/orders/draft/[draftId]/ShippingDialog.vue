<script setup lang="ts">
// Add Shipping, as live (docs/current-app/specs/draft-order-detail.md): rates (none on this account),
// a custom price or free shipping. Apply closes it; nothing is saved.
import { ref } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })
const choice = ref('rates')
</script>

<template>
  <MpDialog v-model="open" title="Add Shipping" size="sm">
    <v-radio-group v-model="choice" hide-details aria-label="Add Shipping">
      <v-radio label="Shipping Rates" value="rates" />
      <p v-if="choice === 'rates'" class="text-body-2 font-weight-bold text-center my-4">
        No shipping methods are available for this order. Check the services turned on in your Shipping settings.
      </p>
      <v-radio label="Custom Price" value="custom" />
      <v-radio label="Free Shipping" value="free" />
    </v-radio-group>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Apply</v-btn>
    </template>
  </MpDialog>
</template>
