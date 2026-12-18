<script setup lang="ts">
// Secure Lists — live /accounts/:accountId/secure_lists (docs/current-app/specs/secure-lists.md).
// The newer layout: eyebrow, New Secure List, one table card with its record count. The live account
// has no secure lists, so the table shows live's empty state; a list saved in the dialog is added to it.
import { computed, ref } from 'vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { SAMPLE_TODAY, liveDateTime } from '../../../kit/seed'
import NewSecureListDialog from './NewSecureListDialog.vue'

interface ListRow {
  id: number
  name: string
  contacts: number
  createdAt: string
  updatedAt: string
}

const rows = ref<ListRow[]>([])
const newOpen = ref(false)
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Contacts', key: 'contacts', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function add(name: string) {
  if (!name) return
  const now = liveDateTime(SAMPLE_TODAY)
  rows.value = [{ id: rows.value.length + 1, name, contacts: 0, createdAt: now, updatedAt: now }, ...rows.value]
}
</script>

<template>
  <CurPage title="Secure Lists" eyebrow="My Secure Lists">
    <template #actions>
      <v-btn color="primary" variant="flat" @click="newOpen = true">New Secure List</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="Secure Lists" :meta="recordsLabel" empty-text="No records found" />

    <NewSecureListDialog v-model="newOpen" @save="add" />
  </CurPage>
</template>
