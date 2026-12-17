<script setup lang="ts">
// Inboxes — live /service/:accountId/settings/inboxes (docs/current-app/specs/settings-inboxes.md). Empty on the account.
// The table card's head carries live's count, its Columns menu and its search.
import { reactive } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)

const cols = reactive<Record<string, boolean>>({ emails: true, status: true, workflows: true, open: true })
const COLUMN_LABELS: [string, string][] = [
  ['emails', 'Support emails'],
  ['status', 'Status'],
  ['workflows', 'Workflows'],
  ['open', 'Open tickets'],
]
const ALL = [
  { title: 'Inbox', key: 'name', sortable: false },
  { title: 'Support emails', key: 'emails', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Workflows', key: 'workflows', sortable: false },
  { title: 'Open tickets', key: 'open', sortable: false },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
const rows: { id: number }[] = []
</script>

<template>
  <CurPage
    title="Inboxes"
    subtitle="Each inbox collects tickets from its support email addresses and has its own assignment, SLA, acknowledgement and signature."
    :breadcrumb="[{ title: 'Settings', to: cur(`/accounts/${accountId}/settings`) }, { title: 'Inboxes' }]"
  >
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="cur(`/service/${accountId}/settings/inboxes/create`)">Create inbox</v-btn>
    </template>

    <CurTable
      :headers="ALL.filter((h) => cols[h.key] !== false)"
      :items="rows"
      searchable
      search-placeholder="Search inboxes or addresses"
      empty-text="No records found"
    >
      <template #actions>
        <v-menu :close-on-content-click="false">
          <template #activator="{ props }">
            <v-btn v-bind="props" icon="columns-3" variant="outlined" size="small" aria-label="Columns" />
          </template>
          <v-card flat border rounded="lg" class="mp-card-inset--compact">
            <div class="text-caption text-medium-emphasis">Columns</div>
            <v-checkbox
              v-for="[key, label] in COLUMN_LABELS"
              :key="key"
              v-model="cols[key]"
              :label="label"
              density="compact"
              hide-details
            />
          </v-card>
        </v-menu>
      </template>
    </CurTable>
  </CurPage>
</template>
