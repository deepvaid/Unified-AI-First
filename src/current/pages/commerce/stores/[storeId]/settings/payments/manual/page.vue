<script setup lang="ts">
// Payments, Manual Payments — live …/settings/payments/manual (docs/current-app/specs/store-admin.md): live's
// store had none. Add Manual Payment's form was not opened.
import CurTable from '../../../../../../../kit/CurTable.vue'
import PaymentTabs from '../../../PaymentTabs.vue'

const headers = [
  { title: 'Payment Method Display Name', key: 'name', sortable: false },
  { title: 'Payment Type', key: 'type', sortable: false },
  { title: 'Contact Lists', key: 'lists', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <PaymentTabs tab="manual">
    <CurTable :headers="headers" :items="[]" title="Manual Payment Methods" meta="Orders paid manually must be approved before being fulfilled" empty-icon="credit-card" empty-text="No Manual Payments created yet!" empty-description="There are no payment methods created yet. Once you add a payment method, it will appear here." hide-default-footer>
      <template #actions><v-btn color="primary" variant="flat" prepend-icon="plus">Add Manual Payment</v-btn></template>
    </CurTable>
  </PaymentTabs>
</template>
