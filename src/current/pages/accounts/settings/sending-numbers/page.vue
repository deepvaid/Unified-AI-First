<script setup lang="ts">
// Sending Numbers — live /accounts/:accountId/settings/sending-numbers
// (docs/current-app/specs/settings-sending-numbers.md). A plain table card, one number.
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'

const headers = [
  { title: 'Phone Number', key: 'phone', sortable: false },
  { title: 'Opt-out Rates', key: 'rate', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false },
]
const items = [{ id: 1, phone: '+1 555 0142', rate: '0.0%', status: 'Active', actions: '-' }]
</script>

<template>
  <CurPage title="Sending Numbers" eyebrow="Settings">
    <CurTable :headers="headers" :items="items" title="All sending numbers">
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
    </CurTable>
  </CurPage>
</template>
