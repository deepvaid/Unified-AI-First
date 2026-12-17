<script setup lang="ts">
// "Add New Contact", as live (docs/current-app/specs/gift-card-create.md): email, first and last name,
// a phone with its country, company. Cancel and ✕ close; Save closes (nothing is created).
import { reactive, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

const open = defineModel<boolean>({ required: true })
const COUNTRY_CODES: string[] = ['Australia (+61)', 'Canada (+1)', 'New Zealand (+64)', 'United Kingdom (+44)', 'United States (+1)']
const form = reactive({ email: '', firstName: '', lastName: '', country: 'Australia (+61)', phone: '', company: '' })

watch(open, (isOpen) => {
  if (isOpen) Object.assign(form, { email: '', firstName: '', lastName: '', country: 'Australia (+61)', phone: '', company: '' })
})
</script>

<template>
  <MpDialog v-model="open" title="Add New Contact" size="sm">
    <MpFormGrid>
      <v-text-field v-model="form.email" label="Email*" />
      <v-text-field v-model="form.firstName" label="First Name*" />
      <v-text-field v-model="form.lastName" label="Last Name" />
      <v-select v-model="form.country" :items="COUNTRY_CODES" label="Country" />
      <v-text-field v-model="form.phone" label="Phone" />
      <v-text-field v-model="form.company" label="Company" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Save</v-btn>
    </template>
  </MpDialog>
</template>
