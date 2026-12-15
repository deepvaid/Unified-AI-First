<script setup lang="ts">
// Stripe payments for POS — live /commerce/:accountId/retail/payments/stripe
// (docs/current-app/specs/retail-payments.md › Edit). Reached from the Stripe card's Edit on Retail ›
// Payments. Eyebrow, title and sub with "Back" at the top right; the provider row; then three cards:
// Stripe configuration, Disconnect Stripe, Terminal offline payments. Both Backs return to Payments;
// nothing is stored, and Disconnect, Go to Stripe and Save offline settings keep their look.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import { SALES_CHANNEL_QUERY, paymentLocations } from '../data'

const route = useRoute()
const paymentsPath = cur(`/commerce/${String(route.params.accountId)}/retail/payments?${SALES_CHANNEL_QUERY}`)

const LOCATIONS: string[] = paymentLocations.map((location) => location.name)
const testMode = ref(true)
const location = ref(LOCATIONS[0]!)
const offlineCollection = ref(false)
const maxOffline = ref('1000')
</script>

<template>
  <CurPage
    title="Stripe payments for POS"
    eyebrow="Retail · Payments · Stripe"
    subtitle="Connect and manage the Stripe account used for in-store terminal payments."
  >
    <template #actions>
      <v-btn variant="text" prepend-icon="chevron-left" :to="paymentsPath">Back</v-btn>
    </template>

    <div class="d-flex align-center flex-wrap ga-2">
      <span class="cur-stripe__provider">Stripe</span>
      <div class="d-flex align-center flex-wrap ga-2 ms-auto">
        <MpStatusChip status="Connected" type="connection" size="sm" variant="outlined" />
        <v-btn variant="outlined" :to="paymentsPath">Back</v-btn>
        <!-- Live opens Stripe's own dashboard: here it keeps its look and opens nothing. -->
        <v-btn variant="outlined">Go to Stripe</v-btn>
      </div>
    </div>
    <p class="text-body-2">This POS sales channel is configured to accept in-store card payments with Stripe Terminal.</p>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Stripe configuration" :heading-level="2" />
      <v-switch v-model="testMode" label="Stripe test mode" />
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Disconnect Stripe" icon="triangle-alert" :heading-level="2" />
      <div class="d-flex flex-column align-start ga-4">
        <MpAlert tone="warning" live="off" :icon="false" class="align-self-stretch">
          Disconnecting removes Stripe from this POS sales channel and prevents its terminals from processing future payments. Past transactions are not affected.
        </MpAlert>
        <!-- Live's Disconnect was not pressed: it keeps its look and opens nothing. -->
        <v-btn variant="outlined" color="error" prepend-icon="triangle-alert">Disconnect</v-btn>
      </div>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader
        title="Terminal offline payments"
        icon="cloud-off"
        description="Configure Stripe’s Terminal Configuration for each Location. Supported readers store encrypted payments on disk and forward them automatically after reconnecting."
        :heading-level="2"
      />
      <MpFormGrid>
        <MpAlert tone="info" live="off">
          Supported: Stripe Reader M2, WisePad 3, S700 and S710. Tap to Pay always requires an internet connection. Configuration changes can take several minutes and readers must reconnect before the change takes effect.
        </MpAlert>
        <v-select v-model="location" :items="LOCATIONS" label="Location" />
        <v-switch v-model="offlineCollection" label="Enable offline card collection" />
        <v-text-field
          v-model="maxOffline"
          label="Maximum offline transaction value"
          prefix="AUD"
          type="number"
          hint="A single offline card payment above this amount is blocked before card collection."
          persistent-hint
        />
        <div class="d-flex justify-end">
          <v-btn color="primary" variant="flat">Save offline settings</v-btn>
        </div>
      </MpFormGrid>
    </v-card>
  </CurPage>
</template>

<style scoped>
/* The provider's name where live shows its wordmark. */
.cur-stripe__provider {
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-bold);
  color: var(--text-primary);
}
</style>
