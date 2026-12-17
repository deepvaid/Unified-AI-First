<script setup lang="ts">
// Journeys — live /accounts/:accountId/journeys (docs/current-app/specs/journeys.md), in the target
// app's table card and folders (the product owner's ask, 16 Dec 2026): "My Journeys" as the eyebrow,
// New Journey on the right, the DNS notice above one table card whose toolbar holds the folder menu
// (kit/CurFolders.vue) and the status select; a status toggle per row, and a row menu that can move
// the journey to another folder.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import CurFolders from '../../../kit/CurFolders.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { useCurFolders } from '../../../kit/folders'
import { cur } from '../../../paths'
import { STATUS_OPTIONS, journeyRows, matches, type JourneyRow, type StatusOption } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const status = ref<StatusOption>('All')
const rows = ref<JourneyRow[]>(journeyRows.map((row) => ({ ...row })))
const byStatus = computed(() => rows.value.filter((row) => matches(row, status.value)))
const folders = useCurFolders('journeys', () => byStatus.value)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Journey Status', key: 'enabled', sortable: false },
  { title: 'Contacts', key: 'contacts', sortable: false, align: 'end' as const },
  { title: 'Active Contacts', key: 'activeContacts', sortable: false, align: 'end' as const },
  { title: 'Items', key: 'items', sortable: false, align: 'end' as const },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: JourneyRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
function duplicate(row: JourneyRow) {
  rows.value = [...rows.value, { ...row, id: Math.max(...rows.value.map((r) => r.id)) + 1, name: `${row.name} (copy)` }]
}
</script>

<template>
  <CurPage title="Journeys" breadcrumb="My Journeys">
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" :to="cur(`/accounts/${accountId}/journeys/new`)">New Journey</v-btn>
    </template>

    <MpAlert tone="warning">
      Journeys containing Send Email action will be disabled until DNS setup is verified.
      <router-link class="mp-link font-weight-bold" :to="cur(`/accounts/${accountId}/settings`)">Verify DNS</router-link>
    </MpAlert>

    <CurTable :headers="headers" :items="[...folders.visible.value]" title="All journeys">
      <template #actions>
        <CurFolders :folders="folders" />
        <!-- Live's status filter: no label, no message line. -->
        <v-select v-model="status" :items="STATUS_OPTIONS" aria-label="Journey status" hide-details class="cur-status-select" />
      </template>
      <template #item.name="{ item }">
        <div>
          <div class="font-weight-medium">{{ item.name }}</div>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.enabled="{ item }">
        <v-switch v-model="item.enabled" :aria-label="`Journey status: ${item.name}`" hide-details />
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex align-center justify-end ga-1">
          <MpRowActionsMenu ariaLabel="Journey actions" :itemLabel="item.name">
            <MpMenuItem title="Edit Journey Builder" icon="workflow" :to="cur(`/accounts/${accountId}/journeys/${item.id}/builder`)" />
            <MpMenuItem title="Edit Journey Settings" value="settings" icon="settings" :to="cur(`/accounts/${accountId}/journeys/${item.id}/edit`)" />
            <MpMenuItem title="Duplicate Journey" icon="copy" @click="duplicate(item)" />
            <MpMenuItem title="View Contacts" icon="users" />
            <MpMenuItem title="Export Journey" icon="download" />
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
            <MpMenuItem title="Delete Journey" icon="trash-2" danger @click="remove(item)" />
            <MpMenuItem title="Reset Spam Count" icon="rotate-ccw" />
          </MpRowActionsMenu>
          <v-btn icon="refresh-cw" variant="text" size="small" :aria-label="`Refresh ${item.name}`" />
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>

<style scoped>
.cur-status-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
