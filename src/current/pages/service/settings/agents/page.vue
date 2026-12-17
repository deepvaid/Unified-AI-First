<script setup lang="ts">
// Agent Management — live /service/:accountId/settings/agents (docs/current-app/specs/settings-agent-settings.md). Read-only.
import { useRoute } from 'vue-router'
import { people } from '../../../../kit/seed'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = people(13).map((p, i) => ({ id: i + 1, name: p.name, email: p.email, nickname: '', jobTitle: '', phone: '' }))

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Email', key: 'email', sortable: false },
  { title: 'Nickname', key: 'nickname', sortable: false },
  { title: 'Job Title', key: 'jobTitle', sortable: false },
  { title: 'Phone', key: 'phone', sortable: false },
]
</script>

<template>
  <CurPage
    title="Agent Management"
    :breadcrumb="[{ title: 'Settings', to: cur(`/accounts/${accountId}/settings`) }, { title: 'Agent Management' }]"
  >
    <CurTable :headers="headers" :items="rows" title="All agents" empty-text="No records found">
      <template #item.nickname="{ item }">{{ item.nickname || '—' }}</template>
      <template #item.jobTitle="{ item }">{{ item.jobTitle || '—' }}</template>
      <template #item.phone="{ item }">{{ item.phone || '—' }}</template>
    </CurTable>
  </CurPage>
</template>
