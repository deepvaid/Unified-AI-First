<script setup lang="ts">
// Settings · Sending Domains · New Domain — live new-domain page (docs/current-app/specs/settings-sending-domains.md). Next waits for a domain; Back returns
// to the list. Nothing is saved.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpProgressCard from '@/components/MpProgressCard.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const domain = ref('')
</script>

<template>
  <CurPage title="What's your domain name?" eyebrow="Settings · Sending Domains · New Domain" :back-to="cur(`/accounts/${accountId}/settings/sending-domains`)">
    <MpProgressCard :done="7" :total="16" title="Onboarding: Set up your sending domain" caption="You're completing this task as part of Connect with Your Customers onboarding process" actionLabel="View all tasks" :to="cur(`/accounts/${accountId}/onboarding`)" />
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <p class="text-medium-emphasis">Set up and verify your sending domain for a better sending reputation and higher deliverability. To learn more, see <a class="mp-link" href="#" @click.prevent>Set Up and Manage Sending Domains</a></p>
      <v-text-field v-model="domain" label="Domain Name *"  />
      <MpAlert tone="info" live="off">Sending domain must be verified to send emails.</MpAlert>
      <div class="d-flex ga-2">
        <v-btn variant="outlined" :to="cur(`/accounts/${accountId}/settings/sending-domains`)">Back</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!domain.trim()">Next</v-btn>
      </div>
    </v-card>
  </CurPage>
</template>
