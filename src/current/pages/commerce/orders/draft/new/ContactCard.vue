<script setup lang="ts">
// The Contact card of a draft order, as live (docs/current-app/specs/draft-order-new.md): a contact
// search, "OR" and "+ Create New contact", which opens the Add New Contact dialog. Nothing saves.
import { ref } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

const dialogOpen = ref(false)
const email = ref('')
const firstName = ref('')
const lastName = ref('')
const dialCode = ref('+61')
const phone = ref('')
const company = ref('')
const DIAL_CODES: string[] = ['+61', '+1', '+44', '+64', '+91']
const NO_CONTACTS: string[] = []

function close() {
  dialogOpen.value = false
  email.value = firstName.value = lastName.value = phone.value = company.value = ''
  dialCode.value = '+61'
}
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset">
    <h2 class="mp-section-title mb-4">Contact</h2>
    <div class="d-flex align-center ga-4">
      <!-- No label and no message line, as live: a search with its placeholder only. -->
      <v-autocomplete
        :items="NO_CONTACTS"
        class="dc-search"
        placeholder="Search existing contact"
        aria-label="Search existing contact"
        prepend-inner-icon="search"
        no-data-text="loading…"
        hide-details
      />
      <span class="font-weight-bold">OR</span>
      <v-btn variant="outlined" prepend-icon="plus" @click="dialogOpen = true">Create New contact</v-btn>
    </div>
  </v-card>

  <MpDialog v-model="dialogOpen" title="Add New Contact" size="md" @close="close">
    <MpFormGrid :cols="2">
      <v-text-field v-model="email" label="Email *" class="mp-form-grid__full" />
      <v-text-field v-model="firstName" label="First Name *" />
      <v-text-field v-model="lastName" label="Last Name" />
      <!-- Code and Phone share one cell, spaced as the grid spaces its fields. -->
      <div class="d-flex ga-4">
        <v-select v-model="dialCode" :items="DIAL_CODES" label="Code" class="dc-dial" />
        <v-text-field v-model="phone" label="Phone" />
      </div>
      <v-text-field v-model="company" label="Company" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="text" @click="close">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="close">Save</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped>
.dc-search {
  flex: 0 1 70%;
}

.dc-dial {
  flex: 0 0 auto;
  width: 40%;
}
</style>
