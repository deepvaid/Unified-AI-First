<script setup lang="ts">
// Journeys — live /accounts/:accountId/journeys (docs/current-app/specs/journeys.md).
// The older layout: the folder button left of the title, "My Journeys" above it, the DNS notice in the
// title row, the status select and New Journey, one table with a status toggle and a row menu.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { STATUS_OPTIONS, journeyRows, matches, type JourneyRow, type StatusOption } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const status = ref<StatusOption>('All')
const rows = ref<JourneyRow[]>(journeyRows.map((row) => ({ ...row })))
const visible = computed(() => rows.value.filter((row) => matches(row, status.value)))
const foldersOpen = ref(false)
const alwaysOpen = ref(false)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Journey Status', key: 'enabled', sortable: false },
  { title: 'Contacts', key: 'contacts', sortable: false, align: 'end' as const },
  { title: 'Active Contacts', key: 'activeContacts', sortable: false, align: 'end' as const },
  { title: 'Items', key: 'items', sortable: false, align: 'end' as const },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false },
]

const builderPath = (row: JourneyRow) => cur(`/accounts/${accountId}/journeys/${row.id}/journey-builder`)
function remove(row: JourneyRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
function duplicate(row: JourneyRow) {
  rows.value = [...rows.value, { ...row, id: Math.max(...rows.value.map((r) => r.id)) + 1, name: `${row.name} (copy)` }]
}
</script>

<template>
  <CurPage title="Journeys" breadcrumb="My Journeys">
    <template #lead>
      <v-btn icon="folder" variant="tonal" aria-label="Folders" @click="foldersOpen = true" />
    </template>
    <template #actions>
      <MpAlert tone="warning" class="cur-dns-notice">
        Journeys containing Send Email action will be disabled until DNS setup is verified.
        <router-link class="mp-link font-weight-bold" :to="cur(`/accounts/${accountId}/settings`)">Verify DNS</router-link>
      </MpAlert>
      <!-- A filter in the title row: no label, no message line, as live. -->
      <v-select v-model="status" :items="STATUS_OPTIONS" aria-label="Journey status" hide-details class="cur-status-select" />
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/journeys/new`)">New Journey</v-btn>
    </template>

    <CurTable :headers="headers" :items="visible">
      <template #item.enabled="{ item }">
        <v-switch v-model="item.enabled" :aria-label="`Journey status: ${item.name}`" hide-details />
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex align-center ga-1">
          <MpRowActionsMenu ariaLabel="Journey actions" :itemLabel="item.name">
            <MpMenuItem title="Edit Journey Builder" icon="workflow" :to="cur(`/accounts/${accountId}/journeys/${item.id}/builder`)" />
            <MpMenuItem title="Edit Journey Settings" value="settings" icon="settings" :to="builderPath(item)" />
            <MpMenuItem title="Duplicate Journey" icon="copy" @click="duplicate(item)" />
            <MpMenuItem title="View Contacts" icon="users" />
            <MpMenuItem title="Export Journey" icon="download" />
            <MpMenuItem title="Delete Journey" icon="trash-2" danger @click="remove(item)" />
            <MpMenuItem title="Reset Spam Count" icon="rotate-ccw" />
          </MpRowActionsMenu>
          <v-btn icon="refresh-cw" variant="text" size="small" :aria-label="`Refresh ${item.name}`" />
        </div>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="foldersOpen" title="Folders" size="sm">
      <v-switch v-model="alwaysOpen" label="Always Open" hide-details />
      <div>
        <v-btn variant="outlined" prepend-icon="plus">New Folder</v-btn>
      </div>
      <v-list density="compact" aria-label="Folders">
        <v-list-item prepend-icon="folder" title="My Journeys" active rounded="lg" />
      </v-list>
    </MpDrawerWrapper>
  </CurPage>
</template>

<style scoped>
.cur-dns-notice {
  flex: 1 1 auto;
  max-width: var(--mp-component-dialog-width-sm);
}

.cur-status-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
