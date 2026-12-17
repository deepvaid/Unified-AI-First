<script setup lang="ts">
// Custom Domains · New — live /commerce/:accountId/settings/custom-domains/new (docs/current-app/specs/settings-custom-domains.md).
// Step 1 of the setup: the domain and the store to attach it to. Next does nothing.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpProgressCard from '@/components/MpProgressCard.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const domain = ref('')
const channel = ref<string | null>(null)
const CHANNELS: string[] = ['Scooter Village POS']
</script>

<template>
  <CurPage title="What's your domain name?" eyebrow="Settings · Custom Domains · New" :back-to="cur(`/commerce/${accountId}/settings/custom-domains`)">
    <MpProgressCard :done="7" :total="16" title="Onboarding: Connect your domain" caption="You're completing this task as part of Launch Your Store onboarding process" actionLabel="View all tasks" :to="cur(`/accounts/${accountId}/onboarding`)" />
    <v-card flat border rounded="lg" class="mp-card-inset cur-domain-card">
      <p class="text-medium-emphasis mb-4">Set up and verify your custom domain for storefront.</p>
      <MpFormGrid :cols="1">
        <v-text-field v-model="domain" label="Custom Domain" />
      </MpFormGrid>
      <MpSectionHeader title="Which store would you like to attach this domain?" class="mt-4" />
      <MpFormGrid :cols="1">
        <v-autocomplete v-model="channel" :items="CHANNELS" label="Select Sales Channel" />
      </MpFormGrid>
      <div class="d-flex ga-2 mt-4">
        <v-btn variant="outlined" :to="cur(`/commerce/${accountId}/settings/custom-domains`)">Cancel</v-btn>
        <v-btn color="primary" variant="flat" type="button">Next</v-btn>
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.cur-domain-card {
  max-width: var(--mp-component-dialog-width-sm);
  margin-inline: auto;
}
</style>
