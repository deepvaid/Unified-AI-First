<script setup lang="ts">
// A global suppression list's page — live /account-&-billing/global-unsubscribes
// (docs/current-app/specs/settings-global-suppression-lists.md › Manage). The trail as the eyebrow with
// live's Back as the back link, the list's title with its count, import and export icon buttons,
// Encrypted Export, Post URL and Add New (the Unsubscriber dialog), then the emails in a table card with
// a row menu (Edit, Delete). Nothing is stored.
import { computed, ref } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { ago, liveDateTime } from '../../../kit/seed'
import { CURRENT_ACCOUNT_ID, cur } from '../../../paths'
import { LIST_NAME, initialUnsubscribers, type Unsubscriber } from './data'

const rows = ref<Unsubscriber[]>([...initialUnsubscribers])
const headers = [
  { title: 'Email', key: 'email', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const dialogOpen = ref(false)
const editing = ref<Unsubscriber | null>(null)
const email = ref('')
const valid = computed(() => /^\S+@\S+\.\S+$/.test(email.value.trim()))

function openAdd() {
  editing.value = null
  email.value = ''
  dialogOpen.value = true
}
function openEdit(row: Unsubscriber) {
  editing.value = row
  email.value = row.email
  dialogOpen.value = true
}
function save() {
  if (!valid.value) return
  if (editing.value) editing.value.email = email.value.trim()
  else rows.value = [{ id: Date.now(), email: email.value.trim(), createdAt: liveDateTime(ago(0)) }, ...rows.value]
  dialogOpen.value = false
}
function remove(row: Unsubscriber) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage
    :title="`${LIST_NAME} (${rows.length})`"
    eyebrow="Settings · Manage Global Suppression Lists"
    :back-to="cur(`/accounts/${CURRENT_ACCOUNT_ID}/settings/global-suppression-lists`)"
  >
    <template #actions>
      <v-btn icon="file-input" variant="text" size="small" aria-label="Import" />
      <v-btn icon="file-output" variant="text" size="small" aria-label="Export" />
      <v-btn variant="outlined">Encrypted Export</v-btn>
      <v-btn variant="outlined">Post URL</v-btn>
      <v-btn color="primary" variant="flat" @click="openAdd">Add New</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows">
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Unsubscriber actions" :itemLabel="item.email">
            <MpMenuItem title="Edit" icon="pencil" @click="openEdit(item)" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpDialog v-model="dialogOpen" title="Unsubscriber" size="sm">
      <v-text-field v-model="email" label="Add User Email *" />
      <template #footer>
        <v-btn variant="outlined" @click="dialogOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
      </template>
    </MpDialog>
  </CurPage>
</template>
