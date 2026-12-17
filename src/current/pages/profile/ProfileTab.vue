<script setup lang="ts">
// User Profile › Profile: the two-column form (names, the read-only email with its check, the phone
// with its hint) and Save Changes under it. Live's button is on from the start; it stores nothing.
import { ref } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { PROFILE } from './data'

const form = ref({ ...PROFILE })
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-6">
    <MpFormGrid :cols="2">
      <v-text-field v-model="form.firstName" label="First Name *" />
      <v-text-field v-model="form.lastName" label="Last Name *" />
      <v-text-field :model-value="form.email" label="Email *" readonly class="mp-field-readonly">
        <template #append-inner>
          <v-icon color="success" icon="circle-check" aria-hidden="true" />
        </template>
      </v-text-field>
      <v-text-field v-model="form.phone" label="Phone Number" hint="Include country code, e.g. +1XXXXXXXXXX" persistent-hint />
    </MpFormGrid>
    <div>
      <v-btn color="primary" variant="flat">Save Changes</v-btn>
    </div>
  </v-card>
</template>
