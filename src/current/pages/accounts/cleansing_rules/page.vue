<script setup lang="ts">
// Cleansing Rules — live /accounts/:accountId/cleansing_rules (docs/current-app/specs/settings-cleansing-rules.md).
// The account has no rules: the card shows live's empty sentence and "0-0 of 0". New Rule opens the form.
import { useRoute } from 'vue-router'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const crumbs = [{ title: 'Settings', to: cur(`/accounts/${accountId}/settings`) }, { title: 'Cleansing Rules' }]

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Cleansing Rule Status', key: 'status', sortable: false },
  { title: 'Cleansed Contacts', key: 'cleansed', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const rows: { id: number }[] = []
</script>

<template>
  <CurPage title="Cleansing Rules" :breadcrumb="crumbs">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/cleansing_rules/new`)">New Rule</v-btn>
    </template>
    <CurTable :headers="headers" :items="rows" title="Cleansing Rules" meta="0 records" emptyText="No cleansing rules found." />
  </CurPage>
</template>
