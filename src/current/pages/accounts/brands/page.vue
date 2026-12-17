<script setup lang="ts">
// Brands — live /accounts/:accountId/brands (docs/current-app/specs/settings-brand-management.md).
// The account has no brands: an empty table card. New Brand opens its dialog.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import NewBrandDialog from './NewBrandDialog.vue'

const accountId = String(useRoute().params.accountId)
const newOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Number of Lists', key: 'lists', sortable: false, align: 'end' as const },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Action', key: 'action', sortable: false, align: 'end' as const },
]
const rows: { id: number }[] = []
</script>

<template>
  <CurPage title="Brands" eyebrow="Settings · Brands" :back-to="cur(`/accounts/${accountId}/settings`)">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="newOpen = true">New Brand</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="Brands" meta="0 records" empty-text="No brands found" />

    <NewBrandDialog v-model="newOpen" />
  </CurPage>
</template>
