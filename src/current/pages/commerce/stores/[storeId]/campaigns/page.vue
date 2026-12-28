<script setup lang="ts">
// Storefront Campaigns — live /commerce/:accountId/stores/:storeId/campaigns (docs/current-app/specs/store-admin.md):
// page templates swapped in between two dates. The rows are the store's own campaigns. Filters opened
// nothing on live's empty list, so its choices are not known.
import CurPage from '../../../../../kit/CurPage.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useStorePage } from '../../../../../kit/useStorePage'

const { admin, at } = useStorePage()
const headers = [
  { title: 'Campaign Name', key: 'name', sortable: false },
  { title: 'Contact Lists', key: 'lists', sortable: false },
  { title: 'Assigned Template', key: 'template', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'From', key: 'from', sortable: false },
  { title: 'To', key: 'to', sortable: false },
]
</script>

<template>
  <CurPage title="Storefront Campaigns">
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="at('campaigns/new')">New Campaign</v-btn>
    </template>
    <CurTable :headers="headers" :items="admin.campaigns" title="All campaigns" empty-icon="megaphone" empty-text="No campaigns yet" empty-description="Create your first storefront campaign to get started.">
      <template #actions><MpFilterButton label="Filters" /></template>
      <template #item.name="{ item }"><span class="font-weight-medium">{{ item.name }}</span></template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="campaign" size="sm" /></template>
    </CurTable>
  </CurPage>
</template>
