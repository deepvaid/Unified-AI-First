<script setup lang="ts">
// Payments, Payment Gateway — live …/settings/payments/gateway (docs/current-app/specs/store-admin.md):
// Stripe and PayPal, each with its type, status and payment methods. Connect does nothing here.
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurTable from '../../../../../../../kit/CurTable.vue'
import PaymentTabs from '../../../PaymentTabs.vue'

const method = (name: string, types = name) => ({ id: name, name, types })
const GATEWAYS = [
  { name: 'Stripe', methods: [method('Card', 'Mastercard, Visa, American Express'), method('Apple Pay'), method('Google Pay'), method('Klarna'), method('Afterpay'), method('Zip')] },
  { name: 'PayPal', methods: [method('Card', 'Mastercard, Visa, American Express'), method('PayPal Checkout', 'PayPal'), method('Apple Pay'), method('Google Pay')] },
]
const headers = [
  { title: 'Payment Method', key: 'name', sortable: false },
  { title: 'Payment Type', key: 'types', sortable: false },
  { title: 'Status', key: 'status', sortable: false, align: 'end' as const },
]
</script>

<template>
  <PaymentTabs tab="gateway">
    <div>
      <h2 class="mp-section-title">Connect to a Payment Gateway</h2>
      <p class="text-body-2 text-medium-emphasis">Activate your account by connecting to Stripe or PayPal—or both! This allows you to start accepting payments seamlessly. Choose the option that best fits your business needs.</p>
    </div>
    <CurTable v-for="gateway in GATEWAYS" :key="gateway.name" :headers="headers" :items="gateway.methods" :title="gateway.name" :meta="`Payment Methods In ${gateway.name}`" hide-default-footer>
      <template #actions>
        <MpStatusChip status="Sandbox" type="general" size="sm" variant="outlined" />
        <MpStatusChip status="Disconnected" type="connection" size="sm" />
        <v-btn color="primary" variant="flat" class="ms-2">Connect</v-btn>
      </template>
      <template #item.name="{ item }"><span class="font-weight-medium">{{ item.name }}</span></template>
      <template #item.status><MpStatusChip status="Inactive" type="general" size="sm" /></template>
    </CurTable>
  </PaymentTabs>
</template>
