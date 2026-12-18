<script setup lang="ts">
// Data Journeys — live /accounts/:accountId/data_journeys (docs/current-app/specs/data-journeys.md), in
// the target app's table card and folders (the product owner's ask, 16 Dec 2026): "My Data Journeys" as
// the eyebrow, New Data Journey on the right, the DNS notice above one table card with a select column
// whose toolbar holds the folder menu (kit/CurFolders.vue) and the status select; each row's menu can
// move it to another folder.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurFolders from '../../../kit/CurFolders.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { useCurFolders } from '../../../kit/folders'
import { cur } from '../../../paths'
import DataJourneyDialog from './DataJourneyDialog.vue'
import { STATUS_OPTIONS, journeyRows, matches, type JourneyRow, type StatusOption } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const status = ref<StatusOption>('All')
const rows = ref<JourneyRow[]>([...journeyRows])
const selected = ref<number[]>([])
const byStatus = computed(() => rows.value.filter((row) => matches(row, status.value)))
const folders = useCurFolders('data_journeys', () => byStatus.value)
const newOpen = ref(false)
const editOpen = ref(false)
const editName = ref('')

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Journey Status', key: 'enabled', sortable: false, width: 120 },
  { title: 'Instances', key: 'instances', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function edit(row: JourneyRow) {
  editName.value = row.name
  editOpen.value = true
}

function duplicate(row: JourneyRow) {
  const id = Math.max(...rows.value.map((r) => r.id)) + 1
  rows.value = [{ ...row, id, name: `${row.name} copy`, enabled: false, instances: 0 }, ...rows.value]
}

function remove(row: JourneyRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Data Journeys" breadcrumb="My Data Journeys">
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="plus" @click="newOpen = true">New Data Journey</v-btn>
    </template>

    <MpAlert tone="warning">
      Journeys containing Send Email action will be disabled until DNS setup is verified.
      <router-link class="mp-link font-weight-bold" :to="cur(`/accounts/${accountId}/settings`)">Verify DNS</router-link>
    </MpAlert>

    <CurTable v-model="selected" :headers="headers" :items="[...folders.visible.value]" show-select title="All data journeys" empty-text="No data available">
      <template #actions>
        <CurFolders :folders="folders" />
        <!-- Live's status filter: no label, no message line. -->
        <v-select v-model="status" :items="[...STATUS_OPTIONS]" aria-label="Journey status" hide-details class="cur-status-select" />
      </template>
      <template #item.name="{ item }">
        <div>
          <div class="font-weight-medium">{{ item.name }}</div>
          <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
        </div>
      </template>
      <template #item.enabled="{ item }">
        <v-switch v-model="item.enabled" :aria-label="`Journey status of ${item.name}`" hide-details />
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Data journey actions" :itemLabel="item.name">
            <MpMenuItem title="Edit Data Journey" icon="pencil" @click="edit(item)" />
            <MpMenuItem title="Duplicate Data Journey" icon="copy" @click="duplicate(item)" />
            <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
            <MpMenuItem title="Delete Data Journey" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <DataJourneyDialog v-model="newOpen" title="New Data Journey" action-label="Create" />
    <DataJourneyDialog v-model="editOpen" title="Edit Data Journey" action-label="Save" :initial-name="editName" />
  </CurPage>
</template>

<style scoped>
.cur-status-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
