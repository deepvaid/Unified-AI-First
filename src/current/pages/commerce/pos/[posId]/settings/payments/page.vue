<script setup lang="ts">
// POS channel editor › Payments — live /commerce/:accountId/pos/:id/settings/payments (docs/current-app/specs/sales-channel-edit.md).
// Eyebrow and back link to Sales Channels, then Manual Payment Methods, its sub line and Add Manual payment
// over the (empty) table card.
import { useRoute } from 'vue-router'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../../../kit/CurPage.vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import { cur } from '../../../../../../paths'
import PosEditorShell from '../../PosEditorShell.vue'

const route = useRoute()
const posBase = `${String(route.params.accountId)}/pos/${String(route.params.posId)}`
const newPath = cur(`/commerce/${posBase}/settings/payments/manual-payment-method/new`)
const listPath = cur(`/commerce/${String(route.params.accountId)}/sales-channel`)

const headers = [
  { title: 'Payment Method Display Name', key: 'name', sortable: false },
  { title: 'Payment Type', key: 'type', sortable: false },
  { title: 'Contact Lists', key: 'contactList', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const NONE: { id: number; name: string }[] = []
</script>

<template>
  <PosEditorShell>
    <CurPage title="Payments" eyebrow="Sales Channels · POS · Payments" :back-to="listPath">
      <MpSectionHeader
        title="Manual Payment Methods"
        description="Payments made outside your online store. Orders paid manually must be approved before being fulfilled."
        :heading-level="2"
      >
        <template #actions>
          <v-btn color="primary" variant="flat" prepend-icon="plus" :to="newPath">Add Manual payment</v-btn>
        </template>
      </MpSectionHeader>
      <CurTable
        :headers="headers"
        :items="NONE"
        empty-text="No Manual Payments created yet!"
        empty-description="There are no payment methods created yet. Once you add a payment method, it will appear here."
        empty-icon="credit-card"
        hide-default-footer
      />
    </CurPage>
  </PosEditorShell>
</template>
