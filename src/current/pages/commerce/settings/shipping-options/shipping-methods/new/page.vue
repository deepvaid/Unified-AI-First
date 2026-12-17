<script setup lang="ts">
// Shipping Methods › Add Shipping Method — opened by the Shipping Methods tab's Add Shipping Method
// (docs/current-app/specs/settings-shipping-settings.md › Add Shipping Method). Cancel and Add
// Shipping Method, the method's fields, and the Checkout Preview card under them. Add stores nothing:
// both return to the Shipping Methods tab.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpListRow from '@/components/MpListRow.vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import { cur } from '../../../../../../paths'
import { RATE_STRATEGIES, STATUSES } from '../../data'

const route = useRoute()
const methodsTo = cur(`/commerce/${String(route.params.accountId)}/settings/shipping-options/shipping-methods`)

const displayName = ref('')
const status = ref('Active')
const minDays = ref('')
const maxDays = ref('')
const strategy = ref('Cheapest Rate')
const notes = ref('')
</script>

<template>
  <CurPage title="Add Shipping Method" eyebrow="Settings · Shipping Methods · New" :back-to="methodsTo" subtitle="Configure how this shipping method appears to shoppers at checkout.">
    <template #actions>
      <v-btn variant="outlined" :to="methodsTo">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :to="methodsTo">Add Shipping Method</v-btn>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpFormGrid :cols="2">
        <v-text-field v-model="displayName" label="Display Name*" />
        <v-select v-model="status" :items="STATUSES" label="Status*" />
        <v-text-field v-model="minDays" label="Min days*" type="number" />
        <v-text-field v-model="maxDays" label="Max days" type="number" />
        <v-select
          v-model="strategy"
          :items="RATE_STRATEGIES"
          label="Rate Selection Strategy*"
          hint="If multiple eligible rates map to this cart, only one rate is selected using this strategy"
          persistent-hint
          class="mp-form-grid__full"
        />
        <v-textarea
          v-model="notes"
          label="Notes"
          rows="3"
          hint="Internal note for merchants only. Not shown to shoppers."
          persistent-hint
          class="mp-form-grid__full"
        />
      </MpFormGrid>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-3">
      <h2 class="mp-meta-label text-medium-emphasis">Checkout Preview</h2>
      <MpListRow variant="boxed" title="Shipping method name">
        <template #lead><v-icon icon="circle-dot" color="primary" aria-hidden="true" /></template>
        <template #subtitle><v-chip size="small" variant="tonal" color="primary">Cheapest</v-chip></template>
        <template #trailing><span class="font-weight-medium">$12.00</span></template>
      </MpListRow>
      <p class="text-body-2 text-medium-emphasis">Delivery charges and primary ETA are supplied by the selected rate or service.</p>
    </v-card>
  </CurPage>
</template>
