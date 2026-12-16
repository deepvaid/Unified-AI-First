<script setup lang="ts">
// QuickBooks Integration — live /accounts/:accountId/settings/quickbooks-integration
// (docs/current-app/specs/settings-quickbooks.md). A notice, Add Connection (live starts an external sign-in; here it does nothing) and an empty table.
import { ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'

interface Row { id: number; company: string }

const rows = ref<Row[]>([])
const headers = [
  { title: 'Company Name', key: 'company', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

</script>

<template>
  <CurPage title="QuickBooks Integration" eyebrow="Settings · QuickBooks Integration" subtitle="Integration with QuickBooks Online">
    <MpAlert tone="info" live="off" title="Maropost will be able to:">
      Sync customers, products, invoices, payments, and refunds from this store to your QuickBooks Online company when orders are paid. Tax amounts from Maropost are sent to the tax codes you map—QuickBooks won't recalculate them.
      <a class="mp-link" href="#" @click.prevent>Learn More</a>
    </MpAlert>
    <div><v-btn color="secondary" variant="flat">Add Connection</v-btn></div>
    <MpSectionHeader title="Integrations" />
    <CurTable :headers="headers" :items="rows" empty-text="No QuickBooks companies yet. Connect QuickBooks to send paid orders to your books." hide-default-footer />

  </CurPage>
</template>
