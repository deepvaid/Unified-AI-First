<script setup lang="ts">
// Data Journeys — live /accounts/:accountId/data_journeys (docs/current-app/specs/data-journeys.md).
// The older layout: the folder button left of the title, the folder name above it, the DNS notice
// in the title row, the status select and New Data Journey, one table with a select column.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import DataJourneyDialog from './DataJourneyDialog.vue'
import { STATUS_OPTIONS, journeyRows, matches, type JourneyRow, type StatusOption } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const status = ref<StatusOption>('All')
const rows = ref<JourneyRow[]>([...journeyRows])
const selected = ref<number[]>([])
const visible = computed(() => rows.value.filter((row) => matches(row, status.value)))
const foldersOpen = ref(false)
const alwaysOpen = ref(false)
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
    <template #lead>
      <v-btn icon="folder" variant="tonal" aria-label="Folders" @click="foldersOpen = true" />
    </template>
    <template #actions>
      <MpAlert tone="warning" class="cur-dns-notice">
        Journeys containing Send Email action will be disabled until DNS setup is verified.
        <router-link class="mp-link font-weight-bold" :to="cur(`/accounts/${accountId}/settings`)">Verify DNS</router-link>
      </MpAlert>
      <!-- A filter in the title row: no label, no message line, as live. -->
      <v-select v-model="status" :items="[...STATUS_OPTIONS]" aria-label="Journey status" hide-details class="cur-status-select" />
      <v-btn color="primary" variant="flat" @click="newOpen = true">New Data Journey</v-btn>
    </template>

    <CurTable v-model="selected" :headers="headers" :items="visible" show-select empty-text="No data available">
      <template #item.enabled="{ item }">
        <v-switch v-model="item.enabled" :aria-label="`Journey status of ${item.name}`" hide-details />
      </template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Data journey actions" :itemLabel="item.name">
          <MpMenuItem title="Edit Data Journey" icon="pencil" @click="edit(item)" />
          <MpMenuItem title="Duplicate Data Journey" icon="copy" @click="duplicate(item)" />
          <MpMenuItem title="Delete Data Journey" icon="trash-2" danger @click="remove(item)" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="foldersOpen" title="Folders" size="sm">
      <v-switch v-model="alwaysOpen" label="Always Open" hide-details />
      <div>
        <v-btn variant="outlined" prepend-icon="plus">New Folder</v-btn>
      </div>
      <v-list density="compact" aria-label="Folders">
        <v-list-item prepend-icon="folder" title="My Data Journeys" active rounded="lg" />
      </v-list>
    </MpDrawerWrapper>

    <DataJourneyDialog v-model="newOpen" title="New Data Journey" action-label="Create" />
    <DataJourneyDialog v-model="editOpen" title="Edit Data Journey" action-label="Save" :initial-name="editName" />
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
