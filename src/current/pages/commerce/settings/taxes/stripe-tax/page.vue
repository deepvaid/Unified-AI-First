<script setup lang="ts">
// Taxes › Stripe Tax — live /commerce/:accountId/settings/taxes/stripe-tax
// (docs/current-app/specs/settings-taxes.md). The eyebrow and tabs, "Stripe Tax Integration" with its
// line, the "Maropost will be able to:" box and Connect Stripe Account, a hairline, then the accounts
// table (none connected). Nothing connects.
import { ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import ConnectStripeDrawer from '../ConnectStripeDrawer.vue'
import TaxesFrame from '../TaxesFrame.vue'
import { stripeAccountRows, type StripeAccountRow } from '../data'

const rows: StripeAccountRow[] = [...stripeAccountRows]
const recordsLabel = `${rows.length} ${rows.length === 1 ? 'record' : 'records'}`

const headers = [
  { title: 'Account Name', key: 'name', sortable: false },
  { title: 'Sales Channel', key: 'channel', sortable: false },
  { title: 'Account ID', key: 'accountId', sortable: false },
  { title: 'Mode', key: 'mode', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const connectOpen = ref(false)
</script>

<template>
  <TaxesFrame current="stripe-tax">
    <CurPage title="Stripe Tax Integration" subtitle="Connect your Stripe accounts to automatically calculate and collect taxes across your storefronts.">
      <div class="d-flex flex-column align-start ga-4">
        <MpAlert tone="info" live="off" :icon="false" title="Maropost will be able to:">
          Connect your Stripe account to start automatically calculating and collecting taxes on your orders.
        </MpAlert>
        <v-btn color="primary" variant="flat" @click="connectOpen = true">Connect Stripe Account</v-btn>
      </div>

      <v-divider />

      <!-- No account is connected on this store, so live's rows (and their menu) were not seen. -->
      <CurTable :headers="headers" :items="rows" title="Stripe Tax Integration" :meta="recordsLabel" empty-text="No Stripe Account connected" />
    </CurPage>

    <ConnectStripeDrawer v-model="connectOpen" />
  </TaxesFrame>
</template>
