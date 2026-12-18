<script setup lang="ts">
// Coupon Banks — live /accounts/:accountId/coupon_banks (docs/current-app/specs/coupon-banks.md).
// The live account has no coupon banks, so the table shows live's empty state.
import { ref } from 'vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import NewCouponDialog from './NewCouponDialog.vue'

const newOpen = ref(false)
const rows: Record<string, unknown>[] = []

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Tag', key: 'tag', sortable: false },
  { title: 'Unused', key: 'unused', sortable: false, align: 'end' as const },
  { title: 'Redeemed', key: 'redeemed', sortable: false, align: 'end' as const },
  { title: 'Assigned', key: 'assigned', sortable: false, align: 'end' as const },
  { title: 'Created At', key: 'createdAt', sortable: false, align: 'end' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false, align: 'end' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Coupon Banks" breadcrumb="My Coupon Banks">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="newOpen = true">New Coupon</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" empty-text="No data available">
      <template #header.redeemed="{ column }">
        <span class="d-inline-flex align-center ga-1">
          {{ column.title }}
          <v-icon icon="info" size="small" aria-label="Redeemed info" />
        </span>
      </template>
    </CurTable>

    <NewCouponDialog v-model="newOpen" />
  </CurPage>
</template>
