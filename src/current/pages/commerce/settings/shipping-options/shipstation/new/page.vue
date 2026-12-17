<script setup lang="ts">
// Shipstation › Connect New Account, step 1 of 3 — opened by the Shipstation tab's Connect Account
// (docs/current-app/specs/settings-shipping-settings.md › Connect Account). The capture saw only this
// step: the stepper, the line, "Getting Started", the name, API key (left empty) and sales channel.
// Next keeps its look and goes nowhere; Cancel asks first and Yes returns to the Shipstation tab.
// Nothing connects. One card (stepper, then the step) under a back link to the Shipstation tab.
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import { cur } from '../../../../../../paths'
import { SALES_CHANNELS } from '../../data'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)

const STEPS = ['Connection Details', 'Configure Services', 'Map Shipping Methods']
const name = ref('')
const apiKey = ref('')
const channel = ref<string | null>(null)
const confirmOpen = ref(false)

const shipstationPath = cur(`/commerce/${accountId}/settings/shipping-options/shipstation`)
function leave() {
  confirmOpen.value = false
  router.push(shipstationPath)
}
</script>

<template>
  <CurPage title="Connect New Account" eyebrow="Settings · Shipstation · New" :back-to="shipstationPath">
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-6">
      <MpWizardSteps :steps="STEPS" :current="1" />
      <v-divider />

      <div class="d-flex flex-column ga-4">
        <p>
          Easily link your store or marketplace to ShipStation to manage shipping in one place. Once connected, orders
          will import automatically, and tracking details will update back to your store.
        </p>
        <MpAlert tone="info" live="off">
          <strong>Getting Started:</strong> You'll need your ShipStation V2 API key to connect your account. If you don't
          have one yet, you can generate it in your ShipStation account settings or follow our
          <a class="mp-link" href="#" @click.prevent>step-by-step integration guide.</a>
        </MpAlert>
        <!-- Live sets the three fields side by side; the design system's form grid has two columns at most. -->
        <v-row>
          <v-col cols="12" md="4"><v-text-field v-model="name" label="Integration Name *" /></v-col>
          <v-col cols="12" md="4"><v-text-field v-model="apiKey" label="Shipstation V2 API key *" type="password" autocomplete="off" /></v-col>
          <v-col cols="12" md="4">
            <v-select
              v-model="channel"
              :items="SALES_CHANNELS"
              label="Sales Channel"
              hint="Each sales channel can only be assigned to one ShipStation integration. Sales channels already connected to other ShipStation accounts will be disabled."
              persistent-hint
            />
          </v-col>
        </v-row>
        <div class="d-flex ga-2">
          <v-btn variant="outlined" @click="confirmOpen = true">Cancel</v-btn>
          <v-btn color="primary" variant="flat">Next</v-btn>
        </div>
      </div>
    </v-card>

    <MpDialog v-model="confirmOpen" title="Cancel Shipstation Connection" size="sm">
      <p>Are you sure you want to cancel connecting this account?</p>
      <p>Warning: This action cannot be undone.</p>
      <template #footer>
        <v-btn variant="outlined" @click="confirmOpen = false">Cancel</v-btn>
        <v-btn color="error" variant="flat" @click="leave">Yes</v-btn>
      </template>
    </MpDialog>
  </CurPage>
</template>
