<script setup lang="ts">
// Custom Domains — live /commerce/:accountId/settings/custom-domains (docs/current-app/specs/settings-custom-domains.md).
// A table card, empty on this account; New Custom Domain opens its own page.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'

interface Row { id: number; domain: string; store: string; status: string; updatedAt: string }

const route = useRoute()
const accountId = String(route.params.accountId)
const rows = ref<Row[]>([])
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Custom Domain', key: 'domain', sortable: false },
  { title: 'Store', key: 'store', sortable: false, align: 'center' as const },
  { title: 'Status', key: 'status', sortable: false, align: 'center' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false, align: 'center' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Custom Domains" eyebrow="Settings · Custom Domains" :back-to="cur(`/accounts/${accountId}/settings`)">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/commerce/${accountId}/settings/custom-domains/new`)">New Custom Domain</v-btn>
    </template>
    <CurTable :headers="headers" :items="rows" title="All custom domains" :meta="recordsLabel" empty-text="No records found" />
  </CurPage>
</template>
