<script setup lang="ts">
// Settings · SMS Link Tracking Domains · New Domain — live new-domain page (docs/current-app/specs/settings-sms-link-tracking-domains.md). Next waits for a domain; Back returns
// to the list. Nothing is saved.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const domain = ref('')
</script>

<template>
  <CurPage title="What's your SMS link tracking domain?" eyebrow="Settings · SMS Link Tracking Domains · New Domain" :back-to="cur(`/accounts/${accountId}/settings/sms-link-tracking-domains`)">
    
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <p class="text-medium-emphasis">Set up and verify your link tracking domain for a better sending reputation and higher deliverability using a subdomain.</p>
      <v-text-field v-model="domain" label="SMS Link Tracking Domain *" hint="Enter a subdomain of your sending domain. Do not set up link tracking with a root domain as it can overwrite DNS records and affect website hosting servers." persistent-hint />
      <MpAlert tone="info" live="off">SMS link tracking domain must be verified to track clicks.</MpAlert>
      <div class="d-flex ga-2">
        <v-btn variant="outlined" :to="cur(`/accounts/${accountId}/settings/sms-link-tracking-domains`)">Back</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!domain.trim()">Next</v-btn>
      </div>
    </v-card>
  </CurPage>
</template>
