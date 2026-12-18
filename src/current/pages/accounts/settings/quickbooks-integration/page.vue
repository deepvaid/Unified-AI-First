<script setup lang="ts">
// QuickBooks Integration — live /accounts/:accountId/settings/quickbooks-integration
// (docs/current-app/specs/settings-quickbooks.md). A notice, Add Connection in the title row (live starts an external sign-in; here it does nothing) and the empty Integrations table card.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'

interface Row { id: number; company: string }

const accountId = String(useRoute().params.accountId)

const rows = ref<Row[]>([])
const headers = [
  { title: 'Company Name', key: 'company', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage
    title="QuickBooks Integration"
    eyebrow="Settings · QuickBooks Integration"
    :back-to="cur(`/accounts/${accountId}/settings`)"
    subtitle="Integration with QuickBooks Online"
  >
    <template #actions>
      <v-btn color="primary" variant="flat">Add Connection</v-btn>
    </template>
    <MpAlert tone="info" live="off" title="Maropost will be able to:">
      Sync customers, products, invoices, payments, and refunds from this store to your QuickBooks Online company when orders are paid. Tax amounts from Maropost are sent to the tax codes you map—QuickBooks won't recalculate them.
      <a class="mp-link" href="#" @click.prevent>Learn More</a>
    </MpAlert>
    <CurTable
      :headers="headers"
      :items="rows"
      title="Integrations"
      empty-text="No QuickBooks companies yet. Connect QuickBooks to send paid orders to your books."
      hide-default-footer
    />
  </CurPage>
</template>
